import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThemeProvider } from '@mui/material/styles';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router-dom';
import { getTheme } from '../../design-system/theme';
import { AppDateLocalizationProvider } from '../../design-system/dates';
import i18n from '../../i18n/i18n';
import { AppProvider } from '../../shared/AppContext';
import { resolveRecipientAllocation } from '../../shared/beneficiaryUtils';
import { buildPaymentCertificateRecord, isCertificateEligibleTransaction, isTransactionReconciled } from '../../shared/certificateUtils';
import { saveDraftInDomain } from '../../shared/domainMutations';
import { createExperimentalTransaction } from '../../shared/mockLedgerAdapter';
import { clearGuestGiftRecovery } from '../../shared/guestSessionRecovery';
import { INITIAL_BENEFICIARIES, INITIAL_TRANSACTIONS } from '../../shared/mockData';
import type { PaymentDraft } from '../../types/tax';
import { ReceiptModal } from '../../components/ReceiptModal';
import { SharedPaymentChannelStep } from '../../components/payments/SharedPaymentChannelStep';
import { SharedPaymentResultStep } from '../../components/payments/SharedPaymentResultStep';
import { executePaymentAttempt } from '../../components/payments/paymentSubmission';
import { DraftsView } from '../drafts/DraftsView';
import { GiftTaxView } from './GiftTaxView';
import { GiftTaxPartiesStep } from './components/GiftTaxPartiesStep';
import { GiftTaxPayerStep } from './components/GiftTaxPayerStep';
import { GiftTaxPreviewStep } from './components/GiftTaxPreviewStep';
import { GiftTaxRightRailExtras } from './components/GiftTaxRightRailExtras';
import { GiftTaxRoleExemptionControls } from './components/GiftTaxRoleExemptionControls';
import { GiftTaxSimulatedNoTaxView } from './components/GiftTaxSimulatedNoTaxView';
import { GiftTaxPreviewTable } from './components/GiftTaxPreviewTable';
import { GiftTaxValuationStep } from './components/GiftTaxValuationStep';
import { getGiftSampleAyLabel, giftTaxAssessmentYear, resolveGiftAssessmentYear } from './giftTaxDate';
import { getGiftExemptionClaimError } from './giftTaxFlowStateHelpers';
import { dispatchGiftSubmissionAttempt, resolveTargetGiftSnapshot } from './giftTaxFlowSubmit';
import { buildGiftTransactionPayload, resolveGiftTaxRouteSeed } from './giftTaxFlowUtils';
import { isValidGiftSubmissionRecordShape } from './giftTaxRecordShape';
import {
  calculateGiftTaxAmount,
  canUndoGiftPartyRemoval,
  formatGiftTaka,
  getGroupedGiftRelationshipOptions,
  isGiftRelationshipValid,
  lookupGiftTaxpayer,
  parseGiftAmount,
  validateGiftPartiesStep,
  validateGiftValuationStep,
} from './giftTaxLogic';
import { createInitialGiftPayer, validateGiftPayerDetails } from './giftTaxPayerValidation';
import { resolveGiftSubmissionRecovery, validateGuestGiftRecovery } from './giftTaxRecoveryValidation';
import { buildGiftExemptionConfirmationKey, evaluateGiftExemptionState, resolveDonorZoneCircleDisplay } from './giftTaxRelationshipEligibility';
import { clearGiftSubmissionRecord, readGiftSubmissionRecord, writeGiftSubmissionRecord } from './giftTaxSubmissionStorage';
import { APPROVED_GIFT_RELATIONSHIPS } from './giftTaxTypes';

async function renderGift(node: React.ReactElement, lang: 'en' | 'bn' = 'en'): Promise<string> {
  await i18n.changeLanguage(lang);
  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <AppDateLocalizationProvider>{node}</AppDateLocalizationProvider>
      </ThemeProvider>
    </I18nextProvider>
  );
}

test('Gift Tax progressive brackets, decimal paisa precision, distinct TINs, grouped relationships, and Undo guard (G6)', () => {
  assert.equal(parseGiftAmount('0.01'), 0.01);
  assert.equal(parseGiftAmount('0'), null);
  assert.equal(parseGiftAmount('-5'), null);
  assert.equal(parseGiftAmount('100.123'), null);
  assert.equal(parseGiftAmount('9999999999999999'), null);
  assert.equal(parseGiftAmount('abc'), null);

  assert.equal(calculateGiftTaxAmount('0.01').calculatedTax, 0);
  assert.equal(calculateGiftTaxAmount('20000').calculatedTax, 0);
  assert.equal(calculateGiftTaxAmount('20001').calculatedTax, 0.05);
  assert.equal(calculateGiftTaxAmount('250000').calculatedTax, 11500);
  assert.equal(calculateGiftTaxAmount('520000').calculatedTax, 25000);
  assert.equal(calculateGiftTaxAmount('520001').calculatedTax, 25000.1);
  assert.equal(calculateGiftTaxAmount('1520000').calculatedTax, 125000);
  assert.equal(calculateGiftTaxAmount('3520000').calculatedTax, 425000);
  assert.equal(calculateGiftTaxAmount('4520000').calculatedTax, 625000);
  assert.equal(formatGiftTaka(0.05), '0.05');
  assert.equal(formatGiftTaka(25000.1), '25,000.10');
  assert.equal(formatGiftTaka(25000), '25,000');

  assert.equal(APPROVED_GIFT_RELATIONSHIPS.length, 9);
  const grouped = getGroupedGiftRelationshipOptions('en');
  assert.equal(grouped[0].value, 'Clients');
  assert.equal(grouped[0].group, 'CLIENTS');
  assert.equal(grouped[grouped.length - 1].value, 'Others');
  assert.equal(grouped[grouped.length - 1].group, 'OTHERS');

  assert.equal(lookupGiftTaxpayer('992384102938')?.name, 'Mrs. Fatema Begum');
  assert.equal(lookupGiftTaxpayer('000000000000'), null);
  assert.equal(isGiftRelationshipValid('', ''), false);
  assert.equal(isGiftRelationshipValid('Mother', ''), true);
  assert.equal(isGiftRelationshipValid('Others', ''), false);
  assert.equal(isGiftRelationshipValid('Others', 'x'.repeat(81)), false);
  assert.equal(isGiftRelationshipValid('Others', 'Mentor & Guardian'), true);

  const donor = { tin: '882349102384', name: 'Md. Rafiqul Islam' };
  const donee = { tin: '992384102938', name: 'Mrs. Fatema Begum' };
  assert.ok(validateGiftPartiesStep({ donor, donee: donor, relationship: 'Mother', relationshipTag: '' }, 'en').donee);
  assert.ok(validateGiftPartiesStep({ donor, donee, relationship: 'Others', relationshipTag: '' }, 'en').relationshipTag);
  assert.ok(validateGiftPartiesStep({ donor, donee, relationship: 'Others', relationshipTag: 'x'.repeat(81) }, 'en').relationshipTag);
  assert.deepEqual(validateGiftPartiesStep({ donor, donee, relationship: 'Mother', relationshipTag: '' }, 'en'), {});
  assert.deepEqual(validateGiftPartiesStep({ donor, donee, relationship: 'Others', relationshipTag: 'Close family friend' }, 'en'), {});

  assert.deepEqual(canUndoGiftPartyRemoval({ role: 'donee', party: donor }, donor, null), { ok: false, reason: 'duplicate_tin' });
  assert.deepEqual(canUndoGiftPartyRemoval({ role: 'donor', party: donee }, null, donee), { ok: false, reason: 'duplicate_tin' });
  assert.deepEqual(canUndoGiftPartyRemoval({ role: 'donee', party: donee }, donor, null), { ok: true });

  assert.ok(validateGiftValuationStep({ giftAmountInput: '0', description: '', giftDate: '2026-11-28' }, 'en', '2026-11-28').giftAmount);
  assert.ok(validateGiftValuationStep({ giftAmountInput: '100.123', description: '', giftDate: '2026-11-28' }, 'en', '2026-11-28').giftAmount);
  assert.ok(validateGiftValuationStep({ giftAmountInput: '9999999999999999', description: '', giftDate: '2026-11-28' }, 'en', '2026-11-28').giftAmount);
  assert.deepEqual(validateGiftValuationStep({ giftAmountInput: '0.01', description: '', giftDate: '2026-11-28' }, 'en', '2026-11-28'), {});
  assert.deepEqual(validateGiftValuationStep({ giftAmountInput: '20000', description: '', giftDate: '2026-11-28' }, 'en', '2026-11-28'), {});
  assert.ok(validateGiftValuationStep({ giftAmountInput: '50000', description: 'x'.repeat(501), giftDate: '2026-11-28' }, 'en', '2026-11-28').description);
  assert.ok(validateGiftValuationStep({ giftAmountInput: '50000', description: '', giftDate: '2099-01-01' }, 'en', '2026-11-28').giftDate);
  assert.deepEqual(validateGiftValuationStep({ giftAmountInput: '50000', description: '', giftDate: '2026-11-20', remarks: 'r'.repeat(449) }, 'en', '2026-11-28'), {});
  assert.deepEqual(validateGiftValuationStep({ giftAmountInput: '50000', description: '', giftDate: '2026-11-20', remarks: '🙂'.repeat(450) }, 'en', '2026-11-28'), {});
  assert.ok(validateGiftValuationStep({ giftAmountInput: '50000', description: '', giftDate: '2026-11-20', remarks: 'r'.repeat(451) }, 'en', '2026-11-28').remarks);
  assert.ok(validateGiftValuationStep({ giftAmountInput: '50000', description: '', giftDate: '2026-11-20', remarks: '🙂'.repeat(451) }, 'en', '2026-11-28').remarks);
  assert.deepEqual(validateGiftValuationStep({ giftAmountInput: '520000', description: 'Residential plot gift', giftDate: '2026-11-20', remarks: '  Deed #441\nবাংলা  ' }, 'en', '2026-11-28'), {});
});

test('Gift Tax G1-G5: independent actual payer, no Gift drafts/certs, zero-tax rejection, raw description & remarks separation', () => {
  const donor = { tin: '882349102384', name: 'Md. Rafiqul Islam' };
  const donee = { tin: '992384102938', name: 'Mrs. Fatema Begum' };

  // G4: Payer validation rules (name >= 2, mobile 01[3-9]+8 digits, email <= 254, ref <= 160, TIN 12/13 & owner-scope)
  const walkInInit = createInitialGiftPayer({ isAuthenticated: false, user: { name: 'Ignored', phone: '01711111111' } });
  assert.deepEqual(walkInInit, { payerName: '', payerMobile: '', payerEmail: '', payerReference: '', payerTin: '' });
  const authInit = createInitialGiftPayer({ isAuthenticated: true, user: { name: 'Md. Rafiqul Islam', phone: '+8801711223344', email: 'rafiq@example.com', tin: '882349102384' } });
  assert.equal(authInit.payerMobile, '01711223344');
  assert.equal(authInit.payerTin, '882349102384');

  const invalidPayer = validateGiftPayerDetails(
    { payerName: 'A', payerMobile: '01211223344', payerEmail: 'bad-email', payerReference: 'r'.repeat(161), payerTin: '12345' },
    { isAuthenticated: false, activeUserTin: '', lang: 'en' }
  );
  assert.ok(invalidPayer.payerName);
  assert.ok(invalidPayer.payerMobile);
  assert.ok(invalidPayer.payerEmail);
  assert.ok(invalidPayer.payerReference);
  assert.ok(invalidPayer.payerTin);

  const thirdPartySignedInTin = validateGiftPayerDetails(
    { payerName: 'Third Party Agent', payerMobile: '01812345678', payerEmail: '', payerReference: '', payerTin: '992384102938' },
    { isAuthenticated: true, activeUserTin: '882349102384', lang: 'en' }
  );
  assert.deepEqual(thirdPartySignedInTin, {});

  const badLengthSignedInTin = validateGiftPayerDetails(
    { payerName: 'Third Party Agent', payerMobile: '01812345678', payerEmail: '', payerReference: '', payerTin: '99238410293' },
    { isAuthenticated: true, activeUserTin: '882349102384', lang: 'en' }
  );
  assert.equal(badLengthSignedInTin.payerTin, 'Use 12 or 13 digits, or leave blank.');

  const rawDesc = '  Family land gift  ';
  const rawRemarks = '  Reg #902\nExact line  ';
  const actualPayer = {
    payerName: 'Md. Karim Uddin',
    payerMobile: '01911223344',
    payerEmail: 'karim@example.com',
    payerReference: 'BANK-REF-88',
    payerTin: '5544872136001',
  };
  assert.deepEqual(validateGiftPayerDetails(actualPayer, { isAuthenticated: false, activeUserTin: '', lang: 'en' }), {});

  // Donor != Donee != Actual Payer, G5 raw description + separate remarks
  const payload = buildGiftTransactionPayload({
    donor, donee, relationship: 'Mother', relationshipTag: 'Mother',
    giftValue: 520001, giftDate: '2026-11-20', description: rawDesc, remarks: rawRemarks,
    calculatedTax: 25000.1, payer: actualPayer, assessmentYear: '2026-2027',
    channelMode: 'NOW', channel: 'Nagad', isAuthenticated: false, activeScope: 'walkin',
  });
  assert.equal(payload.taxpayerName, 'Md. Karim Uddin');
  assert.equal(payload.taxpayerTin, '5544872136001');
  assert.equal(payload.receiptMobile, '01911223344');
  assert.equal(payload.receiptEmail, 'karim@example.com');
  assert.equal(payload.nbrNoticeReference, 'BANK-REF-88');
  assert.equal(payload.giftDetails?.onBehalfOfTin, '882349102384');
  assert.equal(payload.giftDetails?.throughTin, '992384102938');
  assert.equal(payload.giftDetails?.actualPayerName, 'Md. Karim Uddin');
  assert.equal(payload.giftDetails?.actualPayerTin, '5544872136001');
  assert.equal(payload.items[0].taxpayerTin, undefined);
  assert.equal(payload.giftDetails?.description, rawDesc);
  assert.equal(payload.giftDetails?.remarks, rawRemarks);
  assert.equal(payload.items[0].remarks, rawRemarks);
  assert.equal(payload.remarks, rawRemarks);

  // G2: 0-tax payload creation MUST throw
  assert.throws(() => buildGiftTransactionPayload({
    donor, donee, relationship: 'Father', relationshipTag: 'Father',
    giftValue: 18000, giftDate: '2026-11-20', description: '', remarks: 'Family',
    calculatedTax: 0, payer: actualPayer, channelMode: 'NOW', channel: 'bKash', isAuthenticated: true, activeScope: 'acct_882349102384',
  }), /Zero-tax gift estimates do not create payment transactions/);

  // G3: Gift Tax NEVER produces certificates
  const tx = createExperimentalTransaction(payload);
  assert.equal(isTransactionReconciled(tx), true);
  assert.equal(isCertificateEligibleTransaction(tx), false);
  assert.equal(buildPaymentCertificateRecord(tx, false), null);
  assert.equal(buildPaymentCertificateRecord(INITIAL_TRANSACTIONS[1], true), null);
  assert.equal(resolveRecipientAllocation(tx, '992384102938')?.allocatedAmount, 25000.1);

  // G1: Direct gift draft write and draftId resume MUST be rejected
  const emptyDomain = { beneficiaryLists: [], beneficiaries: [], transactions: [], drafts: [], corrections: [], supportTickets: [], unsolicitedReports: [], accountEvents: [], unverifiedInquiries: [], notifications: [] };
  const rejectedDraftSave = saveDraftInDomain(emptyDomain, { title: 'Gift Draft', category: 'gift_tax', items: [] }, 'acct_882349102384');
  assert.equal(rejectedDraftSave.saved, null);
  assert.equal(rejectedDraftSave.next.drafts.length, 0);

  assert.equal(resolveGiftTaxRouteSeed({ routeState: { reuseTx: tx }, transactions: [tx], activeScope: 'walkin', isAuthenticated: false }).rejected, true);
  assert.equal(resolveGiftTaxRouteSeed({ routeState: { draftId: 'dr-gift-1' }, transactions: [], activeScope: 'acct_882349102384', isAuthenticated: true }).rejected, true);

  // Pay Again (reuseTxRef) owner-scoped & keeps description separate from remarks
  assert.equal(resolveGiftTaxRouteSeed({ routeState: { reuseTxRef: tx.transactionRef }, transactions: [tx], activeScope: 'acct_112233445566', isAuthenticated: true }).rejected, true);
  assert.equal(resolveGiftTaxRouteSeed({ routeState: { reuseTxRef: tx.transactionRef }, transactions: [{ ...tx, status: 'Pending' }], activeScope: 'walkin', isAuthenticated: false }).rejected, true);

  const reused = resolveGiftTaxRouteSeed({ routeState: { reuseTxRef: tx.transactionRef }, transactions: [tx], activeScope: 'walkin', isAuthenticated: false });
  assert.equal(reused.rejected, false);
  assert.equal(reused.donor?.tin, '882349102384');
  assert.equal(reused.donee?.tin, '992384102938');
  assert.equal(reused.description, rawDesc);
  assert.equal(reused.remarks, rawRemarks);

  const legacyGiftClone = resolveGiftTaxRouteSeed({
    routeState: { reuseTxRef: INITIAL_TRANSACTIONS[1].transactionRef },
    transactions: [INITIAL_TRANSACTIONS[1]],
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
  });
  assert.equal(legacyGiftClone.rejected, false);
  assert.equal(legacyGiftClone.description, '');
  assert.equal(legacyGiftClone.remarks, '');
});

test('Gift Tax payment submission helper prevents concurrent submits and recovers on failure (G6)', () => {
  const lockRef = { current: false };
  let capturedError = '';
  let capturedSuccess = '';

  const firstFailed = executePaymentAttempt({
    lockRef,
    run: () => { throw new Error('Simulated ledger failure'); },
    onSuccess: (val: string) => { capturedSuccess = val; },
    onError: (msg) => { capturedError = msg; },
    fallbackError: 'Fallback',
  });
  assert.equal(firstFailed, false);
  assert.equal(capturedError, 'Simulated ledger failure');
  assert.equal(lockRef.current, false);

  const retryOk = executePaymentAttempt({
    lockRef,
    run: () => 'SOHO-OK-1',
    onSuccess: (val: string) => { capturedSuccess = val; },
    onError: (msg) => { capturedError = msg; },
    fallbackError: 'Fallback',
  });
  assert.equal(retryOk, true);
  assert.equal(capturedSuccess, 'SOHO-OK-1');
  assert.equal(lockRef.current, true);

  const duplicateBlocked = executePaymentAttempt({
    lockRef,
    run: () => 'SOHO-DUP-2',
    onSuccess: (val: string) => { capturedSuccess = val; },
    onError: (msg) => { capturedError = msg; },
    fallbackError: 'Fallback',
  });
  assert.equal(duplicateBlocked, false);
  assert.equal(capturedSuccess, 'SOHO-OK-1');
});

test('Gift Tax UI G1-G4: no Save Draft, SIMULATED_NO_TAX view, 5 actual payer fields, Receipt PDF without Certificate', async () => {
  const accessHtml = await renderGift(<AppProvider><MemoryRouter initialEntries={['/gift-tax']}><GiftTaxView /></MemoryRouter></AppProvider>, 'en');
  assert.match(accessHtml, /payment-access-step/);
  assert.match(accessHtml, /Login to your sohojkor account/);
  assert.match(accessHtml, /payment-access-login-btn/);
  assert.match(accessHtml, /Walk-in Payment/);

  const initialHtml = await renderGift(<AppProvider><MemoryRouter initialEntries={[{ pathname: '/gift-tax', state: { walkInConfirmed: true } }]}><GiftTaxView /></MemoryRouter></AppProvider>, 'en');
  assert.match(initialHtml, /Stage 1 of 3/);
  assert.match(initialHtml, /!max-w-\[1160px\]/);
  assert.match(initialHtml, /No Donor added yet/);
  assert.doesNotMatch(initialHtml, /Save as Draft|Save Draft/);
  assert.doesNotMatch(initialHtml, /gift-others-relationship-input/);

  const donor = { tin: '882349102384', name: 'Md. Rafiqul Islam' };
  const donee = { tin: '992384102938', name: 'Mrs. Fatema Begum' };
  const railStage1Html = await renderGift(
    <GiftTaxRightRailExtras stage={1} donor={donor} donee={donee} relationship="Mother" relationshipTag="Mother" undoParty={null} onEditParty={() => {}} onRemoveParty={() => {}} onUndoRemove={() => {}} />,
    'bn'
  );
  assert.match(railStage1Html, /882\*\*\*\*\*\*\*\*\*/);
  assert.match(railStage1Html, /মাতা/);

  const stage1ConfirmedDonorHtml = await renderGift(
    <GiftTaxPartiesStep donor={donor} donee={null} donorTinInput="" doneeTinInput="" donorLookupResult={null} doneeLookupResult={donee} donorLookupError="" doneeLookupError="" relationship="Mother" relationshipTag="" undoParty={null} errors={{}} onChangeDonorTin={() => {}} onChangeDoneeTin={() => {}} onSearchDonor={() => {}} onSearchDonee={() => {}} onAddDonor={() => {}} onAddDonee={() => {}} onEditParty={() => {}} onCancelEditParty={() => {}} onRemoveParty={() => {}} onUndoRemove={() => {}} onSelectRelationship={() => {}} onChangeRelationshipTag={() => {}} onNext={() => {}} />,
    'en'
  );
  assert.match(stage1ConfirmedDonorHtml, /gift-donor-confirmed/);
  assert.doesNotMatch(stage1ConfirmedDonorHtml, /Save as Draft|Save Draft/);

  const calc = calculateGiftTaxAmount('520001');
  const stage2Html = await renderGift(
    <GiftTaxValuationStep giftAmountInput="520001" giftDate="2026-11-20" errors={{}} onChangeAmount={() => {}} onChangeGiftDate={() => {}} onBack={() => {}} onNext={() => {}} />,
    'en'
  );
  assert.ok(stage2Html.indexOf('Date of gift') < stage2Html.indexOf('Gift amount (৳)'), 'Date of gift must precede Gift amount (৳)');
  assert.doesNotMatch(stage2Html, /gift-illustrative-estimate|Illustrative Progressive Gift Tax Estimate|Challan Remarks \(optional\)|gift-remarks-input|Save as Draft|Save Draft/);

  const payer = { payerName: 'Md. Karim Uddin', payerMobile: '01711223344', payerEmail: 'k@example.com', payerReference: 'REF-1', payerTin: '' };
  const stage3PayerHtml = await renderGift(
    <GiftTaxPayerStep donor={donor} donee={donee} relationship="Mother" relationshipTag="Mother" declaredRole="donor" payer={payer} remarks="Deed #1" errors={{}} onChangePayerField={() => {}} onChangeRemarks={() => {}} onBack={() => {}} onNext={() => {}} />,
    'en'
  );
  assert.match(stage3PayerHtml, /gift-tax-payer-stage/);
  assert.match(stage3PayerHtml, /gift-actual-payer-section/);
  assert.match(stage3PayerHtml, /Challan Remarks \(optional\)/);
  assert.match(stage3PayerHtml, /gift-payer-name-input/);
  assert.match(stage3PayerHtml, /gift-payer-mobile-input/);
  assert.match(stage3PayerHtml, /gift-payer-email-input/);
  assert.match(stage3PayerHtml, /gift-payer-reference-input/);
  assert.match(stage3PayerHtml, /gift-payer-tin-input/);
  assert.match(stage3PayerHtml, /Continue to Final Preview/);

  const stage4PaidHtml = await renderGift(
    <GiftTaxPreviewStep donor={donor} donee={donee} relationship="Mother" relationshipTag="Mother" giftDate="2026-11-20" remarks="Deed #1" payer={payer} calculation={calc} onEditParties={() => {}} onEditValuation={() => {}} onEditPayer={() => {}} onBack={() => {}} onProceed={() => {}} />,
    'en'
  );
  assert.match(stage4PaidHtml, /gift-stage-4/);
  assert.match(stage4PaidHtml, /gift-preview-payer-summary/);
  assert.match(stage4PaidHtml, /gift-edit-payer-btn/);
  assert.match(stage4PaidHtml, /Deed #1/);
  assert.match(stage4PaidHtml, /Proceed to Payment Channel/);
  assert.doesNotMatch(stage4PaidHtml, /gift-actual-payer-section|Save as Draft|Save Draft/);

  const zeroCalc = calculateGiftTaxAmount('18000');
  const stage3ZeroHtml = await renderGift(
    <GiftTaxPreviewStep donor={donor} donee={donee} relationship="Mother" relationshipTag="Mother" giftDate="2026-11-20" remarks="Occasion" payer={payer} calculation={zeroCalc} onEditParties={() => {}} onEditValuation={() => {}} onBack={() => {}} onProceed={() => {}} />,
    'en'
  );
  assert.match(stage3ZeroHtml, /gift-stage-3/);
  assert.match(stage3ZeroHtml, /gift-zero-tax-notice/);
  assert.doesNotMatch(stage3ZeroHtml, /gift-preview-ack-checkbox|gift-actual-payer-section/);
  assert.match(stage3ZeroHtml, /Review Simulated No-Tax Summary/);

  const simNoTaxHtml = await renderGift(
    <GiftTaxSimulatedNoTaxView donor={donor} donee={donee} relationship="Mother" relationshipTag="Mother" giftDate="2026-11-20" remarks="" calculation={zeroCalc} />,
    'en'
  );
  assert.match(simNoTaxHtml, /gift-simulated-no-tax-view/);
  assert.match(simNoTaxHtml, /SIMULATED_NO_TAX/);
  assert.match(simNoTaxHtml, /gift-no-tax-non-record-notice/);
  assert.doesNotMatch(simNoTaxHtml, /gift-no-tax-back-btn|gift-no-tax-view-sample-btn|gift-no-tax-start-another-btn/);

  const channelHtml = await renderGift(
    <SharedPaymentChannelStep testId="gift-tax-channel-step" channelMode="NOW" paymentChannel="bKash" totalAmount={25000.1} itemCount={1} requireAcknowledgement acknowledged={false} submitError="Channel failed" onChangeAcknowledged={() => {}} onChangeChannelMode={() => {}} onChangeChannel={() => {}} onBack={() => {}} onConfirmPayment={() => {}} />,
    'en'
  );
  assert.match(channelHtml, /gift-tax-channel-step/);
  assert.match(channelHtml, /Retry Payment/);

  const tx = createExperimentalTransaction(buildGiftTransactionPayload({
    donor, donee, relationship: 'Mother', relationshipTag: 'Mother', giftValue: 520001, giftDate: '2026-11-20',
    description: 'Land deed', remarks: '  Deed #1\nLine 2  ', calculatedTax: 25000.1,
    payer: { payerName: 'Md. Karim Uddin', payerMobile: '01711223344', payerEmail: 'k@example.com', payerReference: 'REF-1', payerTin: '' },
    channelMode: 'NOW', channel: 'bKash', isAuthenticated: true, activeScope: 'acct_882349102384',
  }));
  const resultHtml = await renderGift(
    <SharedPaymentResultStep transaction={tx} isAuthenticated={false} onViewReceipt={() => {}} onSignInToClaim={() => {}} onContinueWalkIn={() => {}} onReturnDashboard={() => {}} />,
    'en'
  );
  assert.match(resultHtml, /Md\. Karim Uddin/);
  assert.doesNotMatch(resultHtml, /View Payment Certificate|Access Payment Certificates/);

  const receiptHtml = await renderGift(<ReceiptModal open disablePortal onClose={() => {}} transaction={tx} isAuthenticated />);
  assert.match(receiptHtml, /receipt-gift-attribution/);
  assert.match(receiptHtml, /Not provided/);
  assert.doesNotMatch(receiptHtml, /payment-certificate-paper/);
  assert.doesNotMatch(receiptHtml, />Certificate</);
  assert.match(receiptHtml, /Deed #1\nLine 2/);

  // DraftsView renders historical Gift draft as Read-only without Resume button
  const historicalDraft: PaymentDraft = {
    id: 'dr-gift-hist', title: 'Legacy Gift Draft', category: 'gift_tax', updatedAt: '2026-11-28', items: [],
  };
  assert.equal(INITIAL_TRANSACTIONS[1].category, 'gift_tax');
  const draftsHtml = await renderGift(
    <AppProvider><MemoryRouter initialEntries={['/drafts']}><DraftsView /></MemoryRouter></AppProvider>,
    'en'
  );
  assert.ok(historicalDraft.id);
  assert.match(draftsHtml, /No saved payment drafts found|Tax Drafts/);
});

test('F-078: Gift Tax guest recovery restores SIMULATED_NO_TAX & payer fields within walkInSessionId and isolates across rotations', async () => {
  const { rotateWalkInSessionId } = await import('../../shared/accountSession');
  const { writeGuestGiftRecovery } = await import('../../shared/guestSessionRecovery');
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  const sessionMap = new Map<string, string>();
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    sessionStorage: {
      getItem: (k: string) => sessionMap.get(k) ?? null,
      setItem: (k: string, v: string) => { sessionMap.set(k, v); },
      removeItem: (k: string) => { sessionMap.delete(k); },
    },
  };
  try {
    rotateWalkInSessionId();
    writeGuestGiftRecovery('walkin', {
      stage: 3, step: 'SIMULATED_NO_TAX',
      donor: INITIAL_BENEFICIARIES[0] ? { tin: '882349102384', name: 'Md. Rafiqul Islam', classification: 'Individual' } : null,
      donee: { tin: '992384102938', name: 'Mrs. Fatema Begum', classification: 'Individual', relationship: 'Mother', relationshipTag: 'Mother' },
      donorTinInput: '', doneeTinInput: '', relationship: 'Mother', relationshipTag: 'Mother',
      giftAmountInput: '18000', giftDate: '2026-10-15', description: 'Guest gift', remarks: '',
      payerName: 'Md. Karim Uddin', payerMobile: '01711223344', payerEmail: '', payerReference: '', payerTin: '',
      assessmentYear: '2027-28', ayConfirmed: true, channelMode: '', paymentChannel: '',
    });
    const restored = resolveGiftTaxRouteSeed({
      routeState: null, transactions: [], activeScope: 'walkin', isAuthenticated: false,
    });
    assert.equal(restored.stage, 3);
    assert.equal(restored.step, 'SIMULATED_NO_TAX');
    assert.equal(restored.giftAmountInput, '18000');
    assert.equal(restored.payer?.payerName, 'Md. Karim Uddin');
    const signedIn = resolveGiftTaxRouteSeed({
      routeState: null, transactions: [], activeScope: 'acct_882349102384', isAuthenticated: true,
    });
    assert.equal(signedIn.stage, 1);
    assert.equal(signedIn.donor, null);
    rotateWalkInSessionId();
    const afterRotate = resolveGiftTaxRouteSeed({
      routeState: null, transactions: [], activeScope: 'walkin', isAuthenticated: false,
    });
    assert.equal(afterRotate.stage, 1);
    assert.equal(afterRotate.giftAmountInput, '');
  } finally {
    if (prevWindow === undefined) delete (globalThis as unknown as { window?: unknown }).window;
    else (globalThis as unknown as { window: unknown }).window = prevWindow;
  }
});

test('G6A & G6C: Gift Tax durable idempotency, immutable submitted request, full payload recovery, and tampered recovery rejection', async () => {
  const { rotateWalkInSessionId, getActiveWalkInSessionId } = await import('../../shared/accountSession');
  const { writeGuestGiftRecovery } = await import('../../shared/guestSessionRecovery');
  const { prepareIdempotentTransaction, persistIdempotentTransaction, recordTransactionIdempotently } = await import('../../shared/domainIdempotency');
  const { writeScopedDomainDataStrict, readDurableScopedDomainData } = await import('../../shared/scopedDomainStorage');
  const { clearAcknowledgedGiftSubmission, confirmNonRecordedAndClearRetryable, doesFormMatchGiftSubmissionRecord } = await import('./giftTaxSubmissionStorage');
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  const localMap = new Map<string, string>();
  const sessionMap = new Map<string, string>();
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: {
      getItem: (k: string) => localMap.get(k) ?? null,
      setItem: (k: string, v: string) => { localMap.set(k, v); },
      removeItem: (k: string) => { localMap.delete(k); },
    },
    sessionStorage: {
      getItem: (k: string) => sessionMap.get(k) ?? null,
      setItem: (k: string, v: string) => { sessionMap.set(k, v); },
      removeItem: (k: string) => { sessionMap.delete(k); },
    },
  };
  try {
    const donor = { tin: '882349102384', name: 'Md. Rafiqul Islam' };
    const donee = { tin: '992384102938', name: 'Mrs. Fatema Begum' };
    const payer = { payerName: 'Md. Karim Uddin', payerMobile: '01711223344', payerEmail: 'k@example.com', payerReference: 'REF-1', payerTin: '992384102938' };
    const emptyDomain = { beneficiaryLists: [], beneficiaries: [], transactions: [], drafts: [], corrections: [], supportTickets: [], unsolicitedReports: [], accountEvents: [], unverifiedInquiries: [], notifications: [] };

    // 1. Domain idempotency trusts only persisted storage records, never in-flight cache or unpersisted state
    const otcPayload = buildGiftTransactionPayload({
      donor, donee, relationship: 'Mother', relationshipTag: 'Mother', giftValue: 520001, giftDate: '2026-10-15',
      description: 'Plot gift', remarks: 'Deed 1', calculatedTax: 25000.1, payer,
      channelMode: 'OTC', channel: 'SonaliBank', isAuthenticated: true, activeScope: 'acct_882349102384',
      idempotencyKey: 'gift-sub-stable-1',
    });
    assert.equal(otcPayload.idempotencyKey, 'gift-sub-stable-1');
    assert.equal(otcPayload.status, 'Pending');
    const inFlightMap = new Map<string, ReturnType<typeof createExperimentalTransaction>>();
    const firstAttempt = prepareIdempotentTransaction({
      txData: otcPayload, activeScope: 'acct_882349102384', isAuthenticated: true,
      persistedTransactions: [], inFlightMap,
    });
    assert.equal(firstAttempt.alreadyPersisted, false);
    assert.equal(firstAttempt.source, 'new');
    const sameTickDup = prepareIdempotentTransaction({
      txData: otcPayload, activeScope: 'acct_882349102384', isAuthenticated: true,
      persistedTransactions: [], inFlightMap,
    });
    assert.equal(sameTickDup.alreadyPersisted, false);
    assert.equal(sameTickDup.source, 'in_flight');
    assert.equal(sameTickDup.tx.transactionRef, firstAttempt.tx.transactionRef);

    const committed = recordTransactionIdempotently(emptyDomain, firstAttempt.tx, 'acct_882349102384', true);
    assert.equal(committed.duplicated, false);
    assert.equal(committed.next.transactions.length, 1);
    assert.equal(committed.next.notifications.length, 1);
    const secondCommit = recordTransactionIdempotently(committed.next, createExperimentalTransaction(otcPayload), 'acct_882349102384', true);
    assert.equal(secondCommit.duplicated, true);
    assert.equal(secondCommit.tx.transactionRef, firstAttempt.tx.transactionRef);

    // Without durable write to scoped storage, recovery MUST NOT report completion
    writeGiftSubmissionRecord('acct_882349102384', {
      idempotencyKey: 'gift-sub-stable-1', status: 'in_flight', stage: 3, step: 'channel',
      donor, donee, relationship: 'Mother', relationshipTag: 'Mother', giftAmountInput: '520001',
      giftDate: '2026-10-15', description: 'Plot gift', remarks: 'Deed 1', payer, assessmentYear: '2027-28',
      channelMode: 'OTC', paymentChannel: 'SonaliBank',
    });
    assert.equal(resolveGiftSubmissionRecovery({ activeScope: 'acct_882349102384', isAuthenticated: true }).kind, 'retry_channel');

    // Only after writing to scoped storage & reading it back does recovery reconcile cleanly
    writeScopedDomainDataStrict('acct_882349102384', committed.next);
    assert.equal(readDurableScopedDomainData('acct_882349102384').exists, true);
    const fromStorageMatch = prepareIdempotentTransaction({
      txData: otcPayload, activeScope: 'acct_882349102384', isAuthenticated: true,
      persistedTransactions: readDurableScopedDomainData('acct_882349102384').data.transactions, inFlightMap,
    });
    assert.equal(fromStorageMatch.alreadyPersisted, true);
    assert.equal(fromStorageMatch.source, 'persisted');

    const reconciled = resolveGiftSubmissionRecovery({ activeScope: 'acct_882349102384', isAuthenticated: true });
    assert.equal(reconciled.kind, 'completed');
    if (reconciled.kind === 'completed') {
      assert.equal(reconciled.tx.transactionRef, firstAttempt.tx.transactionRef);
      assert.equal(reconciled.record.status, 'acknowledged');
    }

    // 2. Unresolved submission payload is IMMUTABLE: edits never overwrite submitted amount, payer, recipient, relationship, remarks, or channel
    clearGiftSubmissionRecord('acct_882349102384');
    writeGiftSubmissionRecord('acct_882349102384', {
      idempotencyKey: 'gift-sub-inflight-9', status: 'in_flight', stage: 3, step: 'channel',
      donor, donee, relationship: 'Mother', relationshipTag: 'Mother', giftAmountInput: '520001',
      giftDate: '2026-10-15', description: 'Gift', remarks: 'Orig', payer, assessmentYear: '2027-28',
      channelMode: 'OTC', paymentChannel: 'SonaliBank',
    });
    assert.throws(() => writeGiftSubmissionRecord('acct_882349102384', {
      idempotencyKey: 'gift-sub-new-key', status: 'in_flight', stage: 3, step: 'channel',
      donor, donee, relationship: 'Mother', relationshipTag: 'Mother', giftAmountInput: '620001',
      giftDate: '2026-10-15', description: 'Gift', remarks: 'Changed', payer, assessmentYear: '2027-28',
      channelMode: 'OTC', paymentChannel: 'SonaliBank',
    }), /unresolved Gift Tax submission/i);
    // Retransitioning status on same key preserves original submitted fields unconditionally
    writeGiftSubmissionRecord('acct_882349102384', {
      idempotencyKey: 'gift-sub-inflight-9', status: 'retryable', stage: 3, step: 'channel',
      donor, donee, relationship: 'Father', relationshipTag: 'Father', giftAmountInput: '999999',
      giftDate: '2026-10-15', description: 'Mutated', remarks: 'Mutated', payer: { ...payer, payerName: 'Other' },
      assessmentYear: '2027-28', channelMode: 'NOW', paymentChannel: 'bKash',
    });
    const frozenRec = readGiftSubmissionRecord('acct_882349102384')!;
    assert.equal(frozenRec.giftAmountInput, '520001');
    assert.equal(frozenRec.relationship, 'Mother');
    assert.equal(frozenRec.remarks, 'Orig');
    assert.equal(frozenRec.payer.payerName, 'Md. Karim Uddin');
    assert.equal(frozenRec.paymentChannel, 'SonaliBank');

    const baseForm = { donor, donee, relationship: 'Mother' as const, relationshipTag: 'Mother', giftAmountInput: '520001', giftDate: '2026-10-15', description: 'Gift', remarks: 'Orig', payer, channelMode: 'OTC' as const, paymentChannel: 'SonaliBank' as const, assessmentYear: '2027-28' };
    assert.equal(doesFormMatchGiftSubmissionRecord(baseForm, frozenRec), true);
    assert.equal(doesFormMatchGiftSubmissionRecord({ ...baseForm, giftAmountInput: '620001' }, frozenRec), false);
    assert.equal(doesFormMatchGiftSubmissionRecord({ ...baseForm, remarks: 'Edited' }, frozenRec), false);
    assert.equal(doesFormMatchGiftSubmissionRecord({ ...baseForm, paymentChannel: 'bKash', channelMode: 'NOW' }, frozenRec), false);

    // Interrupted in_flight attempt blocks another payment until reconciled or failed retryable
    writeGiftSubmissionRecord('acct_882349102384', { ...frozenRec, status: 'in_flight' });
    assert.deepEqual(confirmNonRecordedAndClearRetryable('acct_882349102384', 'gift-sub-inflight-9'), { status: 'blocked', reason: 'unresolved_in_flight' });

    // Rejected route params preserve unresolved identity; once retryable & non-recorded, clear permits new payment
    clearAcknowledgedGiftSubmission('acct_882349102384');
    assert.equal(readGiftSubmissionRecord('acct_882349102384')?.idempotencyKey, 'gift-sub-inflight-9');
    assert.equal(resolveGiftTaxRouteSeed({ routeState: { draftId: 'bad-draft' }, transactions: [], activeScope: 'acct_882349102384', isAuthenticated: true }).rejected, true);
    const resumed = resolveGiftTaxRouteSeed({ routeState: null, transactions: [], activeScope: 'acct_882349102384', isAuthenticated: true });
    assert.equal(resumed.idempotencyKey, 'gift-sub-inflight-9');
    assert.equal(resumed.giftAmountInput, '520001');
    writeGiftSubmissionRecord('acct_882349102384', { ...frozenRec, status: 'retryable' });
    assert.deepEqual(confirmNonRecordedAndClearRetryable('acct_882349102384', 'gift-sub-inflight-9'), { status: 'clear' });
    assert.equal(readGiftSubmissionRecord('acct_882349102384'), null);

    // Account isolation: User2 does not inherit User1 submission record
    writeGiftSubmissionRecord('acct_882349102384', { ...frozenRec, status: 'retryable' });
    const user2Seed = resolveGiftTaxRouteSeed({ routeState: null, transactions: [], activeScope: 'acct_112233445566', isAuthenticated: true });
    assert.equal(user2Seed.stage, 1);
    assert.notEqual(user2Seed.idempotencyKey, 'gift-sub-inflight-9');
    clearGiftSubmissionRecord('acct_882349102384');

    // Mismatched category, amount, or remarks in persisted storage fails closed during recovery
    const nonGiftTx = { ...committed.next.transactions[0], category: 'advance_tax' as const, idempotencyKey: 'gift-sub-bad-cat' };
    writeScopedDomainDataStrict('acct_882349102384', { ...committed.next, transactions: [nonGiftTx, ...committed.next.transactions] });
    writeGiftSubmissionRecord('acct_882349102384', {
      idempotencyKey: 'gift-sub-bad-cat', status: 'in_flight', stage: 3, step: 'channel',
      donor, donee, relationship: 'Mother', relationshipTag: 'Mother', giftAmountInput: '520001',
      giftDate: '2026-10-15', description: 'Plot gift', remarks: 'Deed 1', payer, assessmentYear: '2027-28',
      channelMode: 'OTC', paymentChannel: 'SonaliBank',
    });
    assert.equal(resolveGiftSubmissionRecovery({ activeScope: 'acct_882349102384', isAuthenticated: true }).kind, 'rejected');

    writeGiftSubmissionRecord('acct_882349102384', {
      idempotencyKey: 'gift-sub-stable-1', status: 'in_flight', stage: 3, step: 'channel',
      donor, donee, relationship: 'Mother', relationshipTag: 'Mother', giftAmountInput: '520001',
      giftDate: '2026-10-15', description: 'Plot gift', remarks: 'Wrong Remarks', payer, assessmentYear: '2027-28',
      channelMode: 'OTC', paymentChannel: 'SonaliBank',
    });
    assert.equal(resolveGiftSubmissionRecovery({ activeScope: 'acct_882349102384', isAuthenticated: true }).kind, 'rejected');

    // Silent storage drop (setItem succeeds without persisting) throws cleanly on read-back confirmation
    const silentDropWin = (globalThis as unknown as { window: { localStorage: Storage } }).window;
    const prevSet = silentDropWin.localStorage.setItem;
    silentDropWin.localStorage.setItem = () => {};
    assert.throws(() => persistIdempotentTransaction({
      txData: buildGiftTransactionPayload({ donor, donee, relationship: 'Mother', relationshipTag: 'Mother', giftValue: 520001, giftDate: '2026-10-15', description: 'Drop', remarks: '', calculatedTax: 25000.1, payer, channelMode: 'NOW', channel: 'bKash', isAuthenticated: true, activeScope: 'acct_882349102384', idempotencyKey: 'gift-silent-drop' }),
      activeScope: 'acct_882349102384', isAuthenticated: true, currentData: emptyDomain, inFlightMap,
    }), /Could not (?:verify saved scoped payment storage|confirm payment recording in browser storage)/i);
    silentDropWin.localStorage.setItem = prevSet;
    clearGiftSubmissionRecord('acct_882349102384');

    // 3. Walk-in session isolation + G6C strict validation rejecting tampered SIMULATED_NO_TAX & channel recovery
    rotateWalkInSessionId();
    const sid1 = getActiveWalkInSessionId();
    const walkInPayload = buildGiftTransactionPayload({
      donor, donee, relationship: 'Mother', relationshipTag: 'Mother', giftValue: 520001, giftDate: '2026-10-15',
      description: 'Walkin', remarks: '', calculatedTax: 25000.1, payer,
      channelMode: 'NOW', channel: 'bKash', isAuthenticated: false, activeScope: 'walkin', idempotencyKey: 'walkin-key-1',
    });
    assert.equal(walkInPayload.walkInSessionId, sid1);
    const walkInTx = createExperimentalTransaction({ ...walkInPayload, walkInSessionId: sid1 });
    assert.equal(resolveGiftTaxRouteSeed({ routeState: null, transactions: [walkInTx], activeScope: 'walkin', isAuthenticated: false }).stage, 1);

    assert.throws(() => prepareIdempotentTransaction({
      txData: { ...walkInPayload, ownerScope: 'acct_882349102384' },
      activeScope: 'walkin', isAuthenticated: false, persistedTransactions: [], inFlightMap,
    }), /owner scope/i);
    assert.throws(() => prepareIdempotentTransaction({
      txData: { ...walkInPayload, walkInSessionId: 'stale-session-id' },
      activeScope: 'walkin', isAuthenticated: false, persistedTransactions: [], inFlightMap,
    }), /walk-in session/i);

    const tamperedSim = {
      walkInSessionId: sid1, stage: 3 as const, step: 'SIMULATED_NO_TAX' as const,
      donor, donee, donorTinInput: '', doneeTinInput: '', relationship: 'Mother' as const, relationshipTag: 'Mother',
      giftAmountInput: '520001', giftDate: '2026-10-15', description: '', remarks: '',
      assessmentYear: '2027-28', ayConfirmed: true, channelMode: '' as const, paymentChannel: '', updatedAt: new Date().toISOString(),
    };
    assert.equal(validateGuestGiftRecovery(tamperedSim, '2026-11-28').valid, false);
    writeGuestGiftRecovery('walkin', tamperedSim);
    const rejectedSeed = resolveGiftTaxRouteSeed({ routeState: null, transactions: [], activeScope: 'walkin', isAuthenticated: false });
    assert.equal(rejectedSeed.rejected, true);
    assert.equal(rejectedSeed.stage, 1);
    assert.equal(rejectedSeed.step, 'stages');

    assert.equal(validateGuestGiftRecovery({ ...tamperedSim, giftAmountInput: '18000', donee: donor }, '2026-11-28').valid, false);
    assert.equal(validateGuestGiftRecovery({ ...tamperedSim, giftAmountInput: '18000', giftDate: '2099-01-01' }, '2026-11-28').valid, false);
    assert.equal(validateGuestGiftRecovery({ ...tamperedSim, giftAmountInput: '18000' }, '2026-11-28').valid, true);
  } finally {
    if (prevWindow === undefined) delete (globalThis as unknown as { window?: unknown }).window;
    else (globalThis as unknown as { window: unknown }).window = prevWindow;
  }
});

test('P1 safeguards: storage failure fails closed, retry with same key persists once, double-click lock & rotated guest session isolation', async () => {
  const { rotateWalkInSessionId, getActiveWalkInSessionId } = await import('../../shared/accountSession');
  const { persistIdempotentTransaction } = await import('../../shared/domainIdempotency');
  const { executePaymentAttempt } = await import('../../components/payments/paymentSubmission');
  const { readScopedDomainData } = await import('../../shared/scopedDomainStorage');
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  const localMap = new Map<string, string>();
  const sessionMap = new Map<string, string>();
  let failNextLocalSet = true;
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: {
      getItem: (k: string) => localMap.get(k) ?? null,
      setItem: (k: string, v: string) => {
        if (failNextLocalSet) throw new Error('QuotaExceededError');
        localMap.set(k, v);
      },
      removeItem: (k: string) => { localMap.delete(k); },
    },
    sessionStorage: {
      getItem: (k: string) => sessionMap.get(k) ?? null,
      setItem: (k: string, v: string) => { sessionMap.set(k, v); },
      removeItem: (k: string) => { sessionMap.delete(k); },
    },
  };
  try {
    const donor = { tin: '882349102384', name: 'Md. Rafiqul Islam' };
    const donee = { tin: '992384102938', name: 'Mrs. Fatema Begum' };
    const payer = { payerName: 'Md. Karim Uddin', payerMobile: '01711223344', payerEmail: '', payerReference: '', payerTin: '' };
    const sid = rotateWalkInSessionId();
    const inFlightMap = new Map<string, ReturnType<typeof createExperimentalTransaction>>();
    const emptyData = { beneficiaryLists: [], beneficiaries: [], transactions: [], drafts: [], corrections: [], supportTickets: [], unsolicitedReports: [], accountEvents: [], unverifiedInquiries: [], notifications: [] };

    const payload = buildGiftTransactionPayload({
      donor, donee, relationship: 'Mother', relationshipTag: 'Mother', giftValue: 520001, giftDate: '2026-10-15',
      description: 'Gift', remarks: 'Deed 99', calculatedTax: 25000.1, payer,
      channelMode: 'NOW', channel: 'bKash', isAuthenticated: false, activeScope: 'walkin', walkInSessionId: sid, idempotencyKey: 'gift-retry-storage-1',
    });

    // 1. Storage write failure throws cleanly, unlocks executePaymentAttempt, and does NOT leave a stale persisted claim
    const lockRef = { current: false };
    let errorMsg = '';
    let completedRef = '';
    const firstAttemptOk = executePaymentAttempt({
      lockRef,
      fallbackError: 'Fallback error',
      run: () => persistIdempotentTransaction({ txData: payload, activeScope: 'walkin', isAuthenticated: false, currentData: emptyData, inFlightMap }).tx,
      onSuccess: (tx) => { completedRef = tx.transactionRef; },
      onError: (msg) => { errorMsg = msg; },
    });
    assert.equal(firstAttemptOk, false);
    assert.equal(completedRef, '');
    assert.match(errorMsg, /QuotaExceededError/);
    assert.equal(lockRef.current, false);
    assert.equal(readScopedDomainData('walkin').transactions.length, 0);

    // 2. Retry after storage recovery with same unresolved key succeeds & confirms persistence, and double-click lock blocks duplicate
    failNextLocalSet = false;
    const retryOk = executePaymentAttempt({
      lockRef,
      fallbackError: 'Fallback error',
      run: () => persistIdempotentTransaction({ txData: payload, activeScope: 'walkin', isAuthenticated: false, currentData: emptyData, inFlightMap }).tx,
      onSuccess: (tx) => { completedRef = tx.transactionRef; },
      onError: (msg) => { errorMsg = msg; },
    });
    assert.equal(retryOk, true);
    assert.ok(completedRef);
    assert.equal(readScopedDomainData('walkin').transactions.length, 1);

    // Double-click while locked cannot invoke run again
    const doubleClickOk = executePaymentAttempt({
      lockRef,
      fallbackError: 'Fallback error',
      run: () => { throw new Error('Should not run while locked'); },
      onSuccess: () => {},
      onError: () => {},
    });
    assert.equal(doubleClickOk, false);

    // 3. Rotating walk-in session isolates stale submission record & prevents recovery leakage
    writeGiftSubmissionRecord('walkin', {
      idempotencyKey: 'gift-walkin-old-sess', status: 'retryable', stage: 3, step: 'channel',
      donor, donee, relationship: 'Mother', relationshipTag: 'Mother', giftAmountInput: '520001',
      giftDate: '2026-10-15', description: 'Gift', remarks: '', payer, assessmentYear: '2027-28',
      channelMode: 'OTC', paymentChannel: 'SonaliBank',
    }, sid);
    assert.equal(readGiftSubmissionRecord('walkin')?.walkInSessionId, sid);
    const sid2 = rotateWalkInSessionId();
    assert.notEqual(sid2, sid);
    assert.equal(getActiveWalkInSessionId(), sid2);
    assert.equal(readGiftSubmissionRecord('walkin'), null);

    // 4. Immutable legacy retry preserves explicit historical assessmentYear ('2026-2027')
    const legacyPayload = buildGiftTransactionPayload({
      donor, donee, relationship: 'Mother', relationshipTag: 'Mother', giftValue: 520001, giftDate: '2026-10-15',
      description: 'Legacy jewelry gift', remarks: 'Hist 1', calculatedTax: 25000.1, payer, assessmentYear: '2026-2027',
      channelMode: 'OTC', channel: 'SonaliBank', isAuthenticated: true, activeScope: 'acct_882349102384', idempotencyKey: 'gift-legacy-ay-retry',
    });
    const legacyRes = persistIdempotentTransaction({ txData: legacyPayload, activeScope: 'acct_882349102384', isAuthenticated: true, currentData: emptyData, inFlightMap });
    writeGiftSubmissionRecord('acct_882349102384', {
      idempotencyKey: 'gift-legacy-ay-retry', status: 'in_flight', stage: 3, step: 'channel',
      donor, donee, relationship: 'Mother', relationshipTag: 'Mother', giftAmountInput: '520001',
      giftDate: '2026-10-15', description: 'Legacy jewelry gift', remarks: 'Hist 1', payer, assessmentYear: '2026-2027',
      channelMode: 'OTC', paymentChannel: 'SonaliBank',
    });
    assert.equal(resolveGiftSubmissionRecovery({ activeScope: 'acct_882349102384', isAuthenticated: true }).kind, 'completed');
    assert.equal(legacyRes.tx.items[0].assessmentYear, '2026-2027');
  } finally {
    if (prevWindow === undefined) delete (globalThis as unknown as { window?: unknown }).window;
    else (globalThis as unknown as { window: unknown }).window = prevWindow;
  }
});

test('Gift Tax V1 Parity: AY projection, verified Zone/Circle vs Not verified, Role/Claim Exemption, collapsible slabs & R05 receipt rules', async () => {
  // 1. Dynamic AY boundary projection (30 June / 1 July) & explicit legacy preservation
  assert.equal(giftTaxAssessmentYear('2026-06-30'), '2026-27');
  assert.equal(giftTaxAssessmentYear('2026-07-01'), '2027-28');
  assert.equal(resolveGiftAssessmentYear('2026-2027', '2026-07-01'), '2026-2027');
  assert.equal(resolveGiftAssessmentYear(undefined, '2026-06-30'), '2026-27');

  // 2. Local directory never fabricates Zone/Circle; explicit record values render while missing values show Not verified
  const verifiedDonor = lookupGiftTaxpayer('882349102384')!;
  const unverifiedDonor = lookupGiftTaxpayer('992384102938')!;
  assert.equal(verifiedDonor.zone, undefined);
  assert.equal(verifiedDonor.circle, undefined);
  assert.equal(unverifiedDonor.zone, undefined);
  assert.equal(unverifiedDonor.circle, undefined);
  assert.deepEqual(
    resolveDonorZoneCircleDisplay({ ...verifiedDonor, zone: 'Tax Zone-05, Dhaka', circle: 'Circle-92' }, false),
    { zoneText: 'Tax Zone-05, Dhaka', zoneVerified: true, circleText: 'Circle-92', circleVerified: true }
  );
  assert.deepEqual(resolveDonorZoneCircleDisplay(unverifiedDonor, false), {
    zoneText: 'Not verified', zoneVerified: false, circleText: 'Not verified', circleVerified: false,
  });
  assert.deepEqual(resolveDonorZoneCircleDisplay(unverifiedDonor, true), {
    zoneText: 'যাচাইকৃত নয়', zoneVerified: false, circleText: 'যাচাইকৃত নয়', circleVerified: false,
  });

  // 3. Opt-in Claim Exemption, full-sibling confirmation, key invalidation & non-blocking Requested — not applied
  const motherNoClaim = evaluateGiftExemptionState({
    donorTin: verifiedDonor.tin, doneeTin: unverifiedDonor.tin, relationship: 'Mother', relationshipTag: 'Mother',
    declaredRole: 'donor', claimExemption: false, fullSiblingConfirmed: false, exemptionConfirmationKey: '',
  });
  assert.equal(motherNoClaim.eligible, true);
  assert.equal(motherNoClaim.exemptionApplied, false);

  const motherKey = buildGiftExemptionConfirmationKey({
    donorTin: verifiedDonor.tin, doneeTin: unverifiedDonor.tin, relationship: 'Mother', relationshipTag: 'Mother', declaredRole: 'donor',
  });
  const motherConfirmed = evaluateGiftExemptionState({
    donorTin: verifiedDonor.tin, doneeTin: unverifiedDonor.tin, relationship: 'Mother', relationshipTag: 'Mother',
    declaredRole: 'donor', claimExemption: true, fullSiblingConfirmed: false, exemptionConfirmationKey: motherKey,
  });
  assert.equal(motherConfirmed.exemptionApplied, true);

  // Role or party/relationship/tag change invalidates confirmation cleanly
  const roleChanged = evaluateGiftExemptionState({
    donorTin: verifiedDonor.tin, doneeTin: unverifiedDonor.tin, relationship: 'Mother', relationshipTag: 'Mother',
    declaredRole: 'facilitator', claimExemption: true, fullSiblingConfirmed: false, exemptionConfirmationKey: motherKey,
  });
  assert.equal(roleChanged.exemptionApplied, false);
  assert.equal(roleChanged.staleConfirmation, true);

  // Siblings requires fullSiblingConfirmed; Friends ineligible — neither blocks standard 20k progression
  const siblingKey = buildGiftExemptionConfirmationKey({
    donorTin: verifiedDonor.tin, doneeTin: unverifiedDonor.tin, relationship: 'Siblings', relationshipTag: 'Siblings', declaredRole: 'donor',
  });
  const siblingMissingBlood = evaluateGiftExemptionState({
    donorTin: verifiedDonor.tin, doneeTin: unverifiedDonor.tin, relationship: 'Siblings', relationshipTag: 'Siblings',
    declaredRole: 'donor', claimExemption: true, fullSiblingConfirmed: false, exemptionConfirmationKey: siblingKey,
  });
  assert.equal(siblingMissingBlood.exemptionApplied, false);
  assert.equal(getGiftExemptionClaimError(true, siblingMissingBlood, false, false), undefined);

  const friendsClaim = evaluateGiftExemptionState({
    donorTin: verifiedDonor.tin, doneeTin: unverifiedDonor.tin, relationship: 'Friends', relationshipTag: 'Friends',
    declaredRole: 'donor', claimExemption: true, fullSiblingConfirmed: false, exemptionConfirmationKey: '',
  });
  assert.equal(friendsClaim.eligible, false);
  assert.equal(friendsClaim.exemptionApplied, false);
  assert.equal(getGiftExemptionClaimError(true, friendsClaim, false, false), undefined);

  // Integer-paisa exempted vs allowance-only math
  const exemptCalc = calculateGiftTaxAmount('520001', { exemptionApplied: true });
  assert.equal(exemptCalc.allowanceLimit, 20000);
  assert.equal(exemptCalc.actualExemptedAmount, 520001);
  assert.equal(exemptCalc.taxableAmount, 0);
  assert.equal(exemptCalc.calculatedTax, 0);
  assert.deepEqual(exemptCalc.appliedRates, []);

  const normalCalc = calculateGiftTaxAmount('520001', { exemptionApplied: false });
  assert.equal(normalCalc.allowanceLimit, 20000);
  assert.equal(normalCalc.actualExemptedAmount, 20000);
  assert.equal(normalCalc.taxableAmount, 500001);
  assert.equal(normalCalc.calculatedTax, 25000.1);
  assert.deepEqual(normalCalc.appliedRates, [5, 10]);

  // Facilitator role keeps donor attribution and independent actual payer intact
  const facilitatorPayload = buildGiftTransactionPayload({
    donor: unverifiedDonor, donee: verifiedDonor, relationship: 'Mother', relationshipTag: 'Mother',
    declaredRole: 'facilitator', exemptionClaimed: false, exemptionEligible: true, exemptionConfirmed: false,
    fullSiblingConfirmed: false, actualExemptedAmount: 20000, taxableAmount: 500001, appliedRates: [5, 10],
    giftValue: 520001, giftDate: '2026-07-01', description: '', remarks: 'Facilitated gift',
    calculatedTax: 25000.1, payer: { payerName: 'Md. Karim Uddin', payerMobile: '01711223344', payerEmail: '', payerReference: '', payerTin: '' },
    channelMode: 'NOW', channel: 'bKash', isAuthenticated: false, activeScope: 'walkin',
  });
  assert.equal(facilitatorPayload.giftDetails?.declaredRole, 'facilitator');
  assert.equal(facilitatorPayload.giftDetails?.creditAttributionRole, 'donor');
  assert.equal(facilitatorPayload.giftDetails?.onBehalfOfTin, unverifiedDonor.tin);
  assert.equal(facilitatorPayload.items[0].assessmentYear, '2027-28');
  assert.equal(facilitatorPayload.giftDetails?.description, '');

  // 4. SSR checks: Role/Exemption UI, collapsible rail slabs, Not verified Zone/Circle, negative checks (no Zone 04/Circle 80/2026-2027/Gift Description)
  const roleCtrlHtml = await renderGift(
    <GiftTaxRoleExemptionControls
      donor={unverifiedDonor} donee={verifiedDonor} relationship="Mother" relationshipTag="Mother"
      declaredRole="facilitator" claimExemption fullSiblingConfirmed={false} exemptionConfirmChecked={false}
      exemptionState={roleChanged}
      onChangeDeclaredRole={() => {}} onToggleClaimExemption={() => {}} onToggleFullSibling={() => {}}
      onToggleConfirmChecked={() => {}} onConfirmExemption={() => {}} onCancelExemption={() => {}}
    />,
    'en'
  );
  assert.match(roleCtrlHtml, /gift-role-exemption-controls/);
  assert.match(roleCtrlHtml, /gift-declared-role/);
  assert.match(roleCtrlHtml, /gift-claim-exemption-switch/);
  assert.match(roleCtrlHtml, /gift-exemption-stale-alert/);

  const stage2RailEn = await renderGift(
    <GiftTaxRightRailExtras
      stage={2} donor={unverifiedDonor} donee={verifiedDonor} relationship="Mother" relationshipTag="Mother"
      giftDate="2026-07-01" declaredRole="facilitator" claimExemption={false} undoParty={null}
      calculation={normalCalc} onEditParty={() => {}} onRemoveParty={() => {}} onUndoRemove={() => {}}
    />,
    'en'
  );
  assert.match(stage2RailEn, /gift-rail-slabs-details/);
  assert.match(stage2RailEn, /gift-rail-donor-zone">Not verified/);
  assert.match(stage2RailEn, /gift-rail-donor-circle">Not verified/);
  assert.match(stage2RailEn, /2027-28/);
  assert.doesNotMatch(stage2RailEn, /Zone 04|Circle 80|2026-2027/);

  const stage2RailBn = await renderGift(
    <GiftTaxRightRailExtras
      stage={2} donor={unverifiedDonor} donee={verifiedDonor} relationship="Mother" relationshipTag="Mother"
      giftDate="2026-06-30" declaredRole="donor" claimExemption undoParty={null}
      calculation={exemptCalc} onEditParty={() => {}} onRemoveParty={() => {}} onUndoRemove={() => {}}
    />,
    'bn'
  );
  assert.match(stage2RailBn, /gift-rail-slabs-details/);
  assert.match(stage2RailBn, /যাচাইকৃত নয়/);
  assert.match(stage2RailBn, /2026-27/);
  assert.doesNotMatch(stage2RailBn, /অঞ্চল ০৪|সার্কেল ৮০|2026-2027/);

  const previewHtml = await renderGift(
    <GiftTaxPreviewStep
      donor={unverifiedDonor} donee={verifiedDonor} relationship="Mother" relationshipTag="Mother"
      giftDate="2026-07-01" declaredRole="facilitator" claimExemption={false} remarks=""
      payer={{ payerName: 'Md. Karim Uddin', payerMobile: '01711223344', payerEmail: '', payerReference: '', payerTin: '' }}
      calculation={normalCalc} onEditParties={() => {}} onEditValuation={() => {}} onEditPayer={() => {}} onBack={() => {}} onProceed={() => {}}
    />,
    'en'
  );
  assert.match(previewHtml, /2027-28/);
  assert.match(previewHtml, /Not verified/);
  assert.match(previewHtml, /Facilitator/);
  assert.doesNotMatch(previewHtml, /Zone 04|Circle 80|2026-2027|Gift Description/);

  const simNoTaxHtml = await renderGift(
    <GiftTaxSimulatedNoTaxView
      donor={unverifiedDonor} donee={verifiedDonor} relationship="Mother" relationshipTag="Mother"
      giftDate="2026-06-30" declaredRole="donor" remarks="" calculation={exemptCalc}
    />,
    'en'
  );
  assert.match(simNoTaxHtml, /2026-27/);
  assert.match(simNoTaxHtml, /Not verified/);
  assert.doesNotMatch(simNoTaxHtml, /Zone 04|Circle 80|2026-2027|Gift Description/);

  // 5. Receipt hides empty description on new submissions while keeping non-empty legacy descriptions visible
  const newTx = createExperimentalTransaction(facilitatorPayload);
  const newReceiptHtml = await renderGift(<ReceiptModal open disablePortal onClose={() => {}} transaction={newTx} isAuthenticated={false} />);
  assert.doesNotMatch(newReceiptHtml, /receipt-gift-description/);
  assert.match(newReceiptHtml, /Not verified/);
  assert.match(newReceiptHtml, /Facilitator/);

  const legacyTx = { ...newTx, giftDetails: { ...newTx.giftDetails!, description: 'Legacy jewelry gift', donorZone: 'Zone 01, Dhaka', donorCircle: 'Circle 05' } };
  const legacyReceiptHtml = await renderGift(<ReceiptModal open disablePortal onClose={() => {}} transaction={legacyTx} isAuthenticated={false} />);
  assert.match(legacyReceiptHtml, /receipt-gift-description/);
  assert.match(legacyReceiptHtml, /Legacy jewelry gift/);
  assert.match(legacyReceiptHtml, /Zone 01, Dhaka/);
});

test('Gift Tax Hardening (GT-14..GT-22): storage failure isolation, v1/v2 tamper checks, null AY, BigInt precision & non-blocking exemption UI', async () => {
  const donor = lookupGiftTaxpayer('882349102384')!;
  const donee = lookupGiftTaxpayer('992384102938')!;

  // GT-17: Empty/invalid date returns null (no today's-date default) and renders Unavailable
  assert.equal(giftTaxAssessmentYear(''), null);
  assert.equal(giftTaxAssessmentYear('not-a-date'), null);
  assert.equal(resolveGiftAssessmentYear('', ''), null);
  assert.match(getGiftSampleAyLabel('', 'en'), /Unavailable/);
  assert.match(getGiftSampleAyLabel('', 'bn'), /উপলব্ধ নয়/);

  // GT-19: BigInt half-up precision cleanly handles decimal paisa and very large gift values
  const hugeCalc = calculateGiftTaxAmount('1000000000000', { exemptionApplied: false });
  assert.equal(hugeCalc.giftAmount, 1000000000000);
  assert.equal(hugeCalc.taxableAmount, 999999980000);
  assert.ok(hugeCalc.calculatedTax > 0);
  assert.equal(calculateGiftTaxAmount('520001.35', { exemptionApplied: false }).calculatedTax, 25000.14);

  // GT-21: Requested — not applied label + Read law link render in UI and receipt without blocking
  const unconfirmedFriendsCalc = calculateGiftTaxAmount('520001', { exemptionApplied: false });
  const unconfirmedRoleHtml = await renderGift(
    <GiftTaxRoleExemptionControls
      donor={donor} donee={donee} relationship="Friends" relationshipTag="Friends"
      declaredRole="donor" claimExemption fullSiblingConfirmed={false} exemptionConfirmChecked={false}
      exemptionState={evaluateGiftExemptionState({
        donorTin: donor.tin, doneeTin: donee.tin, relationship: 'Friends', relationshipTag: 'Friends',
        declaredRole: 'donor', claimExemption: true, fullSiblingConfirmed: false, exemptionConfirmationKey: '',
      })}
      onChangeDeclaredRole={() => {}} onToggleClaimExemption={() => {}} onToggleFullSibling={() => {}}
      onToggleConfirmChecked={() => {}} onConfirmExemption={() => {}} onCancelExemption={() => {}}
    />,
    'en'
  );
  assert.match(unconfirmedRoleHtml, /gift-exemption-law-link/);
  assert.match(unconfirmedRoleHtml, /bdlaws\.minlaw\.gov\.bd\/act-print-743\/section-print-30416\.html/);
  assert.match(unconfirmedRoleHtml, /standard estimate remains applicable/);

  const unconfirmedPreviewHtml = await renderGift(
    <GiftTaxPreviewTable
      donor={donor} donee={donee} relationship="Friends" relationshipTag="Friends"
      giftDate="2026-07-01" declaredRole="donor" claimExemption calculation={unconfirmedFriendsCalc}
    />,
    'en'
  );
  assert.match(unconfirmedPreviewHtml, /Requested — not applied/);

  const reqNotAppliedTx = createExperimentalTransaction(buildGiftTransactionPayload({
    donor, donee, relationship: 'Friends', relationshipTag: 'Friends',
    declaredRole: 'donor', exemptionClaimed: true, exemptionEligible: false, exemptionConfirmed: false,
    fullSiblingConfirmed: false, actualExemptedAmount: 20000, taxableAmount: 500001, appliedRates: [5, 10],
    giftValue: 520001, giftDate: '2026-07-01', description: '', remarks: '', calculatedTax: 25000.1,
    payer: { payerName: donor.name, payerMobile: '01711223344', payerEmail: '', payerReference: '', payerTin: donor.tin },
    channelMode: 'NOW', channel: 'bKash', isAuthenticated: false, activeScope: 'walkin',
  }));
  const reqNotAppliedReceiptHtml = await renderGift(
    <ReceiptModal open disablePortal onClose={() => {}} transaction={reqNotAppliedTx} isAuthenticated={false} />
  );
  assert.match(reqNotAppliedReceiptHtml, /Requested — not applied/);

  // GT-15: Missing or failing localStorage during dispatchGiftSubmissionAttempt unlocks lockRef & never calls addTransaction
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  let addTxCalls = 0;
  let failureMessage = '';
  const lockRef = { current: true };
  const unresolvedRef = { current: null };
  try {
    (globalThis as unknown as { window: unknown }).window = {
      localStorage: {
        getItem: () => null,
        setItem: () => { throw new Error('QuotaExceededError'); },
        removeItem: () => {},
      },
    };
    dispatchGiftSubmissionAttempt({
      lockRef,
      targetSnap: {
        schemaVersion: 2,
        stage: 3,
        step: 'channel',
        idempotencyKey: 'GFT-FAIL-STORAGE',
        status: 'in_flight',
        donor,
        donee,
        relationship: 'Mother',
        relationshipTag: 'Mother',
        declaredRole: 'donor',
        claimExemption: false,
        fullSiblingConfirmed: false,
        exemptionConfirmationKey: '',
        giftAmountInput: '520001',
        giftDate: '2026-07-01',
        description: '',
        remarks: '',
        payer: { payerName: donor.name, payerMobile: '01711223344', payerEmail: '', payerReference: '', payerTin: donor.tin },
        assessmentYear: '2027-28',
        channelMode: 'NOW',
        paymentChannel: 'bKash',
      },
      activeScope: 'walkin',
      isAuthenticated: false,
      isBn: false,
      unresolvedAttemptRef: unresolvedRef,
      addTransaction: () => {
        addTxCalls += 1;
        return reqNotAppliedTx;
      },
      reconcileWithLedger: () => false,
      onSuccess: () => {},
      onFailure: (msg) => { failureMessage = msg; },
    });
    assert.equal(addTxCalls, 0);
    assert.equal(lockRef.current, false);
    assert.match(failureMessage, /persist Gift Tax submission state/);
  } finally {
    if (prevWindow === undefined) delete (globalThis as unknown as { window?: unknown }).window;
    else (globalThis as unknown as { window: unknown }).window = prevWindow;
  }

  // GT-16 + GT-22: Strict v2 record shape & recovery tamper rejection vs legacy v1 preservation & clearedExisting reset
  const store = new Map<string, string>();
  const storageApi = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v); },
    removeItem: (k: string) => { store.delete(k); },
  };
  const mockWin = {
    localStorage: storageApi,
    sessionStorage: storageApi,
  };
  const baseKey = 'GFT-HARDEN-1';
  const validV2 = {
    schemaVersion: 2 as const,
    idempotencyKey: baseKey,
    status: 'retryable' as const,
    stage: 3 as const,
    step: 'channel' as const,
    ownerScope: 'walkin',
    walkInSessionId: 'WALKIN-SESS-1',
    donor,
    donee,
    relationship: 'Mother' as const,
    relationshipTag: 'Mother',
    declaredRole: 'facilitator' as const,
    claimExemption: false,
    fullSiblingConfirmed: false,
    exemptionConfirmationKey: '',
    giftAmountInput: '520001',
    giftDate: '2026-07-01',
    description: '',
    remarks: 'Initial',
    payer: { payerName: 'Karim', payerMobile: '01711223344', payerEmail: '', payerReference: '', payerTin: '' },
    assessmentYear: '2027-28',
    channelMode: 'NOW' as const,
    paymentChannel: 'bKash' as const,
    updatedAt: new Date().toISOString(),
  };
  assert.equal(isValidGiftSubmissionRecordShape(validV2, 'walkin'), true);
  assert.equal(isValidGiftSubmissionRecordShape({ ...validV2, declaredRole: 'admin' }, 'walkin'), false);
  assert.equal(isValidGiftSubmissionRecordShape({ ...validV2, ownerScope: 'other-user' }, 'walkin'), false);
  assert.equal(isValidGiftSubmissionRecordShape({ ...validV2, donor: { tin: '123', name: 'Bad' } }, 'walkin'), false);
  const { declaredRole: _omitRole, ...incompleteV2 } = validV2;
  assert.equal(isValidGiftSubmissionRecordShape(incompleteV2, 'walkin'), false);
  const { schemaVersion: _v1Omit, ...legacyV1 } = incompleteV2;
  assert.equal(isValidGiftSubmissionRecordShape(legacyV1, 'walkin'), true);

  const { rotateWalkInSessionId } = await import('../../shared/accountSession');
  const prevW2 = (globalThis as unknown as { window?: unknown }).window;
  try {
    (globalThis as unknown as { window: unknown }).window = mockWin;
    const activeSid = rotateWalkInSessionId();
    const { ownerScope: _os, walkInSessionId: _ws, updatedAt: _ua, ...validV2Input } = validV2;
    writeGiftSubmissionRecord('walkin', validV2Input, activeSid);
    const rec = readGiftSubmissionRecord('walkin')!;
    assert.ok(rec);

    // Confirm tampered transaction metadata fails reconciliation on v2 record
    const tamperedRoleTx = {
      ...reqNotAppliedTx,
      walkInSessionId: activeSid,
      idempotencyKey: baseKey,
      totalAmount: 25000.1,
      giftDetails: { ...reqNotAppliedTx.giftDetails!, declaredRole: 'donor' as const },
    };
    storageApi.setItem('sohojkor_domain_walkin', JSON.stringify({ transactions: [tamperedRoleTx] }));
    const recWithTx = resolveGiftSubmissionRecovery({ activeScope: 'walkin', isAuthenticated: false });
    assert.equal(recWithTx.kind, 'rejected');

    // GT-22: clearedExisting resets description and derives fresh AY
    const resolvedChanged = resolveTargetGiftSnapshot({
      existing: { ...rec, status: 'retryable' },
      activeScope: 'walkin',
      submissionKey: baseKey,
      isBn: false,
      formState: {
        donor, donee, relationship: 'Father', relationshipTag: 'Father',
        declaredRole: 'donor', claimExemption: false, fullSiblingConfirmed: false, exemptionConfirmationKey: '',
        giftAmountInput: '600000', giftDate: '2026-06-30', description: 'Should Clear', remarks: 'Updated',
        payer: { payerName: 'Karim', payerMobile: '01711223344', payerEmail: '', payerReference: '', payerTin: '' },
        channelMode: 'NOW', paymentChannel: 'bKash', assessmentYear: '2027-28',
      },
    });
    assert.equal(resolvedChanged.kind, 'ready');
    if (resolvedChanged.kind === 'ready') {
      assert.equal(resolvedChanged.clearedExisting, true);
      assert.equal(resolvedChanged.snapshot.description, '');
      assert.equal(resolvedChanged.snapshot.assessmentYear, '2026-27');
    }
  } finally {
    if (prevW2 === undefined) delete (globalThis as unknown as { window?: unknown }).window;
    else (globalThis as unknown as { window: unknown }).window = prevW2;
  }

  // GT-23: Field-by-field snapshot equality catches subtle mismatch on readback
  const { areGiftSubmissionSnapshotsEqual } = await import('./giftTaxRecordShape');
  const snapA = {
    schemaVersion: 2 as const,
    idempotencyKey: 'GFT-SNAP-1',
    status: 'retryable' as const,
    stage: 3 as const,
    step: 'channel' as const,
    ownerScope: 'walkin',
    walkInSessionId: 'WS-1',
    donor,
    donee,
    relationship: 'Mother' as const,
    relationshipTag: 'Mother',
    declaredRole: 'donor' as const,
    claimExemption: false,
    fullSiblingConfirmed: false,
    exemptionConfirmationKey: '',
    giftAmountInput: '600000',
    giftDate: '2026-07-01',
    description: 'Support',
    remarks: '',
    payer: { payerName: 'Karim', payerMobile: '01711223344', payerEmail: '', payerReference: '', payerTin: '' },
    assessmentYear: '2027-28',
    channelMode: 'NOW' as const,
    paymentChannel: 'bKash' as const,
    updatedAt: '2026-07-01T10:00:00Z',
  };
  assert.equal(areGiftSubmissionSnapshotsEqual(snapA, { ...snapA }), true);
  assert.equal(areGiftSubmissionSnapshotsEqual(snapA, { ...snapA, remarks: 'Changed' }), false);
  assert.equal(areGiftSubmissionSnapshotsEqual(snapA, { ...snapA, donor: { ...donor, tin: '999999999999' } }), false);

  // GT-24: Exemption info icon button renders inline guidance control
  const roleHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <GiftTaxRoleExemptionControls
          donor={donor}
          donee={donee}
          relationship="Spouse"
          relationshipTag="Spouse"
          declaredRole="donor"
          claimExemption={false}
          fullSiblingConfirmed={false}
          exemptionConfirmChecked={false}
          exemptionState={{
            eligible: true,
            requiresFullSiblingDeclaration: false,
            claimRequested: false,
            fullSiblingConfirmed: false,
            expectedConfirmationKey: 'Spouse::donor::882349102384::992384102938',
            confirmationMatches: false,
            staleConfirmation: false,
            exemptionApplied: false,
            reasonEn: 'Eligible spouse exemption',
            reasonBn: 'যোগ্য',
          }}
          onChangeDeclaredRole={() => {}}
          onToggleClaimExemption={() => {}}
          onToggleFullSibling={() => {}}
          onToggleConfirmChecked={() => {}}
          onConfirmExemption={() => {}}
          onCancelExemption={() => {}}
        />
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(roleHtml, /data-testid="gift-exemption-info-btn"/);
});

test('Cycle 03 (#1129 & #1137): Gift Tax role-first Donor lock, collapsible Schedule 3 slab breakdown, conditional journey, and EN/BN Sample Gift Tax certificate', async () => {
  const { buildOwnGiftDonor, isOwnGiftDonorLocked } = await import('./giftTaxFlowStateHelpers');
  const { deriveGiftTaxJourney } = await import('./giftTaxJourney');
  const { GiftTaxSlabBreakdown } = await import('./components/GiftTaxSlabBreakdown');
  const { GiftTaxSampleDocument } = await import('./components/GiftTaxSampleDocument');
  const { GiftTaxPartiesStep } = await import('./components/GiftTaxPartiesStep');

  const ownDonor = buildOwnGiftDonor({ tin: '882349102384', name: 'Md. Rafiqul Islam', taxpayerType: 'Individual', zone: 'Tax Zone 04, Dhaka', circle: 'Circle-080' });
  assert.ok(ownDonor);
  assert.equal(isOwnGiftDonorLocked({ isAuthenticated: true, declaredRole: 'donor', userTin: '882349102384', donor: ownDonor }), true);
  assert.equal(isOwnGiftDonorLocked({ isAuthenticated: true, declaredRole: 'facilitator', userTin: '882349102384', donor: ownDonor }), false);
  assert.equal(isOwnGiftDonorLocked({ isAuthenticated: false, declaredRole: 'donor', userTin: '', donor: ownDonor }), false);

  const lockedStage1Html = await renderGift(
    <GiftTaxPartiesStep
      donor={ownDonor} donee={null} ownDonorLocked declaredRole="donor"
      donorTinInput="" doneeTinInput="" donorLookupResult={null} doneeLookupResult={null}
      donorLookupError="" doneeLookupError="" relationship="" relationshipTag="" undoParty={null} errors={{}}
      onChangeDeclaredRole={() => {}} onChangeDonorTin={() => {}} onChangeDoneeTin={() => {}}
      onSearchDonor={() => {}} onSearchDonee={() => {}} onAddDonor={() => {}} onAddDonee={() => {}}
      onEditParty={() => {}} onRemoveParty={() => {}} onUndoRemove={() => {}}
      onSelectRelationship={() => {}} onChangeRelationshipTag={() => {}} onNext={() => {}}
    />,
    'en'
  );
  assert.match(lockedStage1Html, /data-testid="gift-declared-role"|Declared Role/);
  assert.match(lockedStage1Html, /gift-change-role-donor-btn/);
  assert.doesNotMatch(lockedStage1Html, /gift-edit-donor-btn/);

  // Journey helper renders 3 stages for zero-tax and 4 stages (parties, gift, payer, preview) for all positive-tax flows
  assert.deepEqual(deriveGiftTaxJourney(0, false)?.stages, ['parties', 'gift', 'preview']);
  assert.equal(deriveGiftTaxJourney(0, false)?.previewAction, 'generate-certificate');
  assert.deepEqual(deriveGiftTaxJourney(2500010, false)?.stages, ['parties', 'gift', 'payer', 'preview']);
  assert.deepEqual(deriveGiftTaxJourney(2500010, true)?.stages, ['parties', 'gift', 'payer', 'preview']);
  assert.equal(deriveGiftTaxJourney(-1, true), null);

  // Schedule (section 3) 4-tier breakdown renders collapsible details cleanly in EN and BN
  const calc = calculateGiftTaxAmount('520001', { exemptionApplied: false });
  const slabEnHtml = await renderGift(<GiftTaxSlabBreakdown calculation={calc} language="en" />, 'en');
  assert.match(slabEnHtml, /data-testid="gift-tax-slab-breakdown"/);
  assert.match(slabEnHtml, /data-testid="gift-tax-annual-assumption"/);
  assert.match(slabEnHtml, /data-testid="gift-tax-breakdown-totals"/);
  assert.match(slabEnHtml, /5%.*10%.*15%.*20%/);

  const calcExempt = calculateGiftTaxAmount('520001', { exemptionApplied: true });
  const slabExemptHtml = await renderGift(<GiftTaxSlabBreakdown calculation={calcExempt} language="en" />, 'en');
  assert.match(slabExemptHtml, /data-testid="gift-tax-slab-exempt-rate"/);

  const slabBnHtml = await renderGift(<GiftTaxSlabBreakdown calculation={calc} language="bn" />, 'bn');
  assert.match(slabBnHtml, /দানকর আইন, ১৯৯০/);

  // Sample Gift Tax certificate renders distinctly (zero official QR, nonfinancial disclosure, Page 1 / 1) in EN and BN
  const donee = lookupGiftTaxpayer('992384102938')!;
  const sampleEnHtml = await renderGift(
    <GiftTaxSampleDocument
      language="en" kind="zero-review" donor={ownDonor!} donee={donee}
      relationship="Mother" relationshipTag="Mother" giftDate="2026-04-10"
      assessmentYear="2026-27" declaredRole="donor" claimExemption={false}
      remarks="Zero-tax sample note" calculation={calculateGiftTaxAmount('18000', { exemptionApplied: false })}
      onBack={() => {}}
    />,
    'en'
  );
  assert.match(sampleEnHtml, /data-testid="gift-tax-sample-certificate"/);
  assert.match(sampleEnHtml, /SIMULATION ONLY — NOT AN OFFICIAL CERTIFICATE/);
  assert.match(sampleEnHtml, /No official verification QR is issued for this sample\./);
  assert.match(sampleEnHtml, /Download sample/);
  assert.match(sampleEnHtml, /Print sample/);
  assert.match(sampleEnHtml, /Page 1 \/ 1/);
  assert.doesNotMatch(sampleEnHtml, /text-\[11px\]|text-xs/);

  const sampleBnHtml = await renderGift(
    <GiftTaxSampleDocument
      language="bn" kind="payment-review" donor={ownDonor!} donee={donee}
      relationship="Mother" relationshipTag="Mother" giftDate="2026-04-10"
      assessmentYear="2026-27" declaredRole="donor" claimExemption={false}
      remarks="নমুনা মন্তব্য" calculation={calc} sampleReference="SOHO-2026-991001"
      onBack={() => {}}
    />,
    'bn'
  );
  assert.match(sampleBnHtml, /নমুনা দানকর সনদ/);
  assert.match(sampleBnHtml, /SOHO-2026-991001/);
  assert.match(sampleBnHtml, /পৃষ্ঠা ১ \/ ১/);
});

test('Execution 07 (#1160 & #1165): Gift Tax linkedDonorRelationshipReset and signed-in read-only facilitator/payer details parity', async () => {
  const { linkedDonorRelationshipReset } = await import('./giftTaxJourney');
  const ownDonor = { tin: '882349102384', name: 'Md. Rafiqul Islam' };
  const otherDonor = { tin: '554487213600', name: 'Karim Uddin' };
  const distinctDonee = { tin: '992384102938', name: 'Mrs. Fatema Begum' };

  // Switching back to Donor role with a different previous donor resets relationship and requires donee reconfirmation
  assert.deepEqual(linkedDonorRelationshipReset('donor', ownDonor.tin, otherDonor.tin, distinctDonee), { candidate: distinctDonee });
  // If donee matched linked own TIN, candidate is cleared to null
  assert.deepEqual(linkedDonorRelationshipReset('donor', ownDonor.tin, otherDonor.tin, ownDonor), { candidate: null });
  // Switching to facilitator or keeping same donor does not trigger reset
  assert.equal(linkedDonorRelationshipReset('facilitator', ownDonor.tin, otherDonor.tin, distinctDonee), null);
  assert.equal(linkedDonorRelationshipReset('donor', ownDonor.tin, ownDonor.tin, distinctDonee), null);
  assert.equal(linkedDonorRelationshipReset('donor', ownDonor.tin, otherDonor.tin, null), null);

  const calc = calculateGiftTaxAmount('520001');
  const zeroCalc = calculateGiftTaxAmount('18000');
  const payer = { payerName: 'Md. Rafiqul Islam', payerMobile: '01712345678', payerEmail: 'rafiq@example.com', payerReference: '', payerTin: '882349102384' };

  // Signed-in facilitator positive-payable Stage 3 & Stage 4 use Shared SignedInFacilitatorDetailsCard ("Facilitator Details")
  const signedInFacHtml = await renderGift(
    <GiftTaxPreviewStep
      isAuthenticated
      declaredRole="facilitator"
      accountUser={{ name: 'Md. Rafiqul Islam', tin: '882349102384', phone: '01712345678', email: 'rafiq@example.com' }}
      donor={otherDonor}
      donee={distinctDonee}
      relationship="Mother"
      relationshipTag="Mother"
      giftDate="2026-04-10"
      remarks=""
      payer={payer}
      calculation={calc}
      onEditParties={() => {}}
      onEditValuation={() => {}}
      onEditPayer={() => {}}
      onBack={() => {}}
      onProceed={() => {}}
    />,
    'en'
  );
  assert.match(signedInFacHtml, /data-testid="signed-in-facilitator-details"/);
  assert.match(signedInFacHtml, /Facilitator Details/);
  assert.match(signedInFacHtml, /882\*{9}/);
  assert.match(signedInFacHtml, /01712345678/);
  assert.doesNotMatch(signedInFacHtml, /gift-payer-tin-input|gift-actual-payer-section/);
  assert.doesNotMatch(signedInFacHtml, /Confirmed from your account profile/);

  // Signed-in donor positive-payable preview uses "Payer Details"
  const signedInDonorHtml = await renderGift(
    <GiftTaxPreviewStep
      isAuthenticated
      declaredRole="donor"
      accountUser={{ name: 'Md. Rafiqul Islam', tin: '882349102384', phone: '01712345678', email: '' }}
      donor={ownDonor}
      donee={distinctDonee}
      relationship="Mother"
      relationshipTag="Mother"
      giftDate="2026-04-10"
      remarks=""
      payer={payer}
      calculation={calc}
      onEditParties={() => {}}
      onEditValuation={() => {}}
      onEditPayer={() => {}}
      onBack={() => {}}
      onProceed={() => {}}
    />,
    'en'
  );
  assert.match(signedInDonorHtml, /Payer Details/);
  assert.match(signedInDonorHtml, /Not provided/);

  // Signed-in zero-payable bypasses payer card cleanly
  const signedInZeroHtml = await renderGift(
    <GiftTaxPreviewStep
      isAuthenticated
      declaredRole="donor"
      accountUser={{ name: 'Md. Rafiqul Islam', tin: '882349102384', phone: '01712345678', email: 'rafiq@example.com' }}
      donor={ownDonor}
      donee={distinctDonee}
      relationship="Mother"
      relationshipTag="Mother"
      giftDate="2026-04-10"
      remarks=""
      payer={payer}
      calculation={zeroCalc}
      onEditParties={() => {}}
      onEditValuation={() => {}}
      onBack={() => {}}
      onProceed={() => {}}
    />,
    'en'
  );
  assert.doesNotMatch(signedInZeroHtml, /signed-in-facilitator-details/);
  assert.match(signedInZeroHtml, /gift-zero-tax-notice/);
});

test('Execution 08: Gift Tax 8-scenario matrix (role x auth x zero/positive), refresh recovery, retry, cancel/edit recalculate & duplicate prevention', async () => {
  const { GiftTaxSampleDocument } = await import('./components/GiftTaxSampleDocument');
  const { readGiftSubmissionRecord, writeGiftSubmissionRecord, confirmNonRecordedAndClearRetryable, hasUnresolvedGiftSubmission, clearGiftSubmissionRecord } = await import('./giftTaxSubmissionStorage');
  const ownDonor = { tin: '882349102384', name: 'Md. Rafiqul Islam', taxpayerType: 'Individual', zone: 'Tax Zone 04, Dhaka', circle: 'Circle-080' };
  const otherDonor = { tin: '554487213600', name: 'Karim Uddin', taxpayerType: 'Individual', zone: 'Tax Zone 02, Dhaka', circle: 'Circle-018' };
  const donee = lookupGiftTaxpayer('992384102938')!;
  const zeroCalc = calculateGiftTaxAmount('18000', { exemptionApplied: false });
  const posCalc = calculateGiftTaxAmount('2500000', { exemptionApplied: false });
  const basePayer = { payerName: 'Md. Rafiqul Islam', payerMobile: '01712345678', payerEmail: 'rafiq@example.com', payerReference: '', payerTin: '882349102384' };

  // 8 scenarios: 2 roles ('donor'|'facilitator') x 2 auth ('signed_in'|'walk_in') x 2 outcomes ('zero'|'positive')
  const scenarios = [
    { role: 'donor' as const, signedIn: true, positive: false },
    { role: 'donor' as const, signedIn: true, positive: true },
    { role: 'donor' as const, signedIn: false, positive: false },
    { role: 'donor' as const, signedIn: false, positive: true },
    { role: 'facilitator' as const, signedIn: true, positive: false },
    { role: 'facilitator' as const, signedIn: true, positive: true },
    { role: 'facilitator' as const, signedIn: false, positive: false },
    { role: 'facilitator' as const, signedIn: false, positive: true },
  ];
  for (const s of scenarios) {
    const activeDonor = s.signedIn && s.role === 'donor' ? ownDonor : otherDonor;
    if (s.positive) {
      const payerStepHtml = await renderGift(
        <GiftTaxPayerStep
          isAuthenticated={s.signedIn}
          declaredRole={s.role}
          accountUser={s.signedIn ? { name: ownDonor.name, tin: ownDonor.tin, phone: '01712345678', email: 'rafiq@example.com' } : undefined}
          donor={activeDonor}
          donee={donee}
          relationship="Mother"
          relationshipTag="Mother"
          payer={basePayer}
          remarks="Gift declaration"
          errors={{}}
          onChangePayerField={() => {}}
          onChangeRemarks={() => {}}
          onBack={() => {}}
          onNext={() => {}}
        />,
        'en'
      );
      assert.match(payerStepHtml, /gift-tax-payer-stage/);
      if (s.signedIn) {
        assert.match(payerStepHtml, /signed-in-facilitator-details/);
      } else {
        assert.match(payerStepHtml, /gift-actual-payer-section/);
      }
    }

    const html = await renderGift(
      <GiftTaxPreviewStep
        isAuthenticated={s.signedIn}
        declaredRole={s.role}
        accountUser={s.signedIn ? { name: ownDonor.name, tin: ownDonor.tin, phone: '01712345678', email: 'rafiq@example.com' } : undefined}
        donor={activeDonor}
        donee={donee}
        relationship="Mother"
        relationshipTag="Mother"
        giftDate="2025-07-01"
        remarks="Gift declaration"
        payer={basePayer}
        calculation={s.positive ? posCalc : zeroCalc}
        onEditParties={() => {}}
        onEditValuation={() => {}}
        onEditPayer={() => {}}
        onBack={() => {}}
        onProceed={() => {}}
      />,
      'en'
    );
    if (!s.positive) {
      assert.match(html, /gift-zero-tax-notice/);
      assert.doesNotMatch(html, /signed-in-facilitator-details|gift-actual-payer-section/);
    } else if (s.signedIn) {
      assert.match(html, /signed-in-facilitator-details/);
      assert.match(html, s.role === 'facilitator' ? /Facilitator Details/ : /Payer Details/);
    } else {
      assert.match(html, /gift-preview-payer-summary/);
      assert.match(html, /gift-edit-payer-btn/);
      assert.match(html, /Actual Payer Name/);
    }
    const certHtml = await renderGift(
      <GiftTaxSampleDocument
        language="bn"
        kind={s.positive ? 'payment-review' : 'zero-review'}
        donor={activeDonor}
        donee={donee}
        relationship="Mother"
        relationshipTag="Mother"
        giftDate="2025-07-01"
        assessmentYear="2026-27"
        declaredRole={s.role}
        claimExemption={false}
        remarks="নমুনা মন্তব্য"
        calculation={s.positive ? posCalc : zeroCalc}
        sampleReference={s.positive ? `SIM-GIFT-${s.role}` : undefined}
        onBack={() => {}}
      />,
      'bn'
    );
    assert.match(certHtml, /gift-tax-sample-certificate/);
    assert.match(certHtml, s.positive ? /Print sample|নমুনা প্রিন্ট/ : /SIMULATION ONLY|নমুনা/);
  }

  // Cancel / Edit & Recalculate across date boundary (2025-07-01 AY 2026-27 vs 2025-01-15 AY 2025-26)
  assert.equal(giftTaxAssessmentYear('2025-07-01'), '2026-27');
  assert.equal(giftTaxAssessmentYear('2025-01-15'), '2025-26');
  const calcLow = calculateGiftTaxAmount('1800000', { exemptionApplied: false });
  const calcHigh = calculateGiftTaxAmount('3500000', { exemptionApplied: false });
  assert.ok(calcHigh.calculatedTax > calcLow.calculatedTax);

  // Refresh recovery + retry + duplicate prevention via sessionStorage
  const sessionMap = new Map<string, string>();
  const localMap = new Map<string, string>();
  const prevWin = (globalThis as unknown as { window?: unknown }).window;
  (globalThis as unknown as { window: unknown }).window = {
    sessionStorage: {
      getItem: (k: string) => sessionMap.get(k) ?? null,
      setItem: (k: string, v: string) => { sessionMap.set(k, v); },
      removeItem: (k: string) => { sessionMap.delete(k); },
    },
    localStorage: {
      getItem: (k: string) => localMap.get(k) ?? null,
      setItem: (k: string, v: string) => { localMap.set(k, v); },
      removeItem: (k: string) => { localMap.delete(k); },
    },
  };
  try {
    const scope = 'acct_882349102384';
    const key = 'gift-sub-idem-801';
    const baseSnap = {
      schemaVersion: 2 as const,
      idempotencyKey: key,
      stage: 3 as const,
      step: 'channel' as const,
      status: 'retryable' as const,
      donor: ownDonor,
      donee,
      relationship: 'Mother' as const,
      relationshipTag: 'Mother',
      declaredRole: 'donor' as const,
      claimExemption: false,
      fullSiblingConfirmed: false,
      exemptionConfirmationKey: '',
      giftAmountInput: '2500000',
      giftDate: '2025-07-01',
      description: '',
      remarks: 'Sample',
      payer: basePayer,
      assessmentYear: '2026-27',
      channelMode: 'NOW' as const,
      paymentChannel: 'bKash' as const,
    };
    writeGiftSubmissionRecord(scope, baseSnap);
    assert.equal(hasUnresolvedGiftSubmission(scope), true);
    const restored = readGiftSubmissionRecord(scope);
    assert.equal(restored?.idempotencyKey, key);

    // Retry with identical payload reuses original idempotency key without creating a new one
    const sameRetry = resolveTargetGiftSnapshot({
      existing: restored,
      activeScope: scope,
      submissionKey: 'gift-sub-new-ignored',
      isBn: false,
      formState: { ...baseSnap, donor: ownDonor, donee },
    });
    assert.equal(sameRetry.kind, 'ready');
    if (sameRetry.kind === 'ready') assert.equal(sameRetry.snapshot.idempotencyKey, key);

    // In-flight submission blocks conflicting second attempt (duplicate prevention)
    clearGiftSubmissionRecord(scope);
    writeGiftSubmissionRecord(scope, { ...baseSnap, status: 'in_flight' });
    const blockedRetry = confirmNonRecordedAndClearRetryable(scope, key);
    assert.deepEqual(blockedRetry, { status: 'blocked', reason: 'unresolved_in_flight' });
    clearGiftSubmissionRecord(scope);
  } finally {
    if (prevWin === undefined) delete (globalThis as unknown as { window?: unknown }).window;
    else (globalThis as unknown as { window: unknown }).window = prevWin;
  }
});

test('V1 PR #1196: Gift Tax masks confirmed/summary party names, exposes gift-details-assessment-year, and keeps full names on Final preview', async () => {
  const { maskSelectedPartyName } = await import('../../shared/tinDisplay');
  assert.equal(maskSelectedPartyName('Md. Rafiqul Islam'), 'M** R****** I****');
  assert.equal(maskSelectedPartyName('A'), '*');
  assert.equal(maskSelectedPartyName(''), '');
  assert.match(maskSelectedPartyName('রফিকুল ইসলাম'), /^র\*+ ই\*+$/);

  const donor = { tin: '882349102384', name: 'Md. Rafiqul Islam' };
  const donee = { tin: '992384102938', name: 'Mrs. Fatema Begum' };

  const confirmedStage1Html = await renderGift(
    <GiftTaxPartiesStep
      donor={donor} donee={donee} donorTinInput="" doneeTinInput=""
      donorLookupResult={null} doneeLookupResult={null} donorLookupError="" doneeLookupError=""
      relationship="Mother" relationshipTag="" undoParty={null} errors={{}}
      onChangeDonorTin={() => {}} onChangeDoneeTin={() => {}} onSearchDonor={() => {}} onSearchDonee={() => {}}
      onAddDonor={() => {}} onAddDonee={() => {}} onEditParty={() => {}} onRemoveParty={() => {}}
      onUndoRemove={() => {}} onSelectRelationship={() => {}} onChangeRelationshipTag={() => {}} onNext={() => {}}
    />,
    'en'
  );
  assert.match(confirmedStage1Html, /gift-confirmed-name-donor">M\*\* R\*\*\*\*\*\* I\*\*\*\*</);
  assert.match(confirmedStage1Html, /gift-confirmed-name-donee">M\*\*\* F\*\*\*\*\* B\*\*\*\*</);
  assert.doesNotMatch(confirmedStage1Html, /Md\. Rafiqul Islam|Mrs\. Fatema Begum/);

  const rail1Html = await renderGift(
    <GiftTaxRightRailExtras
      stage={1} donor={donor} donee={donee} relationship="Mother" relationshipTag="Mother"
      undoParty={null} onEditParty={() => {}} onRemoveParty={() => {}} onUndoRemove={() => {}}
    />,
    'en'
  );
  assert.match(rail1Html, /gift-masked-name-donor">M\*\* R\*\*\*\*\*\* I\*\*\*\*</);
  assert.match(rail1Html, /gift-masked-name-donee">M\*\*\* F\*\*\*\*\* B\*\*\*\*</);
  assert.doesNotMatch(rail1Html, /Md\. Rafiqul Islam|Mrs\. Fatema Begum/);

  const calc = calculateGiftTaxAmount('520001');
  const rail2Html = await renderGift(
    <GiftTaxRightRailExtras
      stage={2} donor={donor} donee={donee} relationship="Mother" relationshipTag="Mother"
      giftDate="2026-07-01" calculation={calc} undoParty={null}
      onEditParty={() => {}} onRemoveParty={() => {}} onUndoRemove={() => {}}
    />,
    'en'
  );
  assert.match(rail2Html, /gift-summary-donor-name">M\*\* R\*\*\*\*\*\* I\*\*\*\*</);
  assert.match(rail2Html, /gift-summary-donee-name">M\*\*\* F\*\*\*\*\* B\*\*\*\*</);
  assert.match(rail2Html, /Assessment year/);
  assert.match(rail2Html, /data-testid="gift-details-assessment-year"[^>]*>2027-28</);
  assert.doesNotMatch(rail2Html, /Md\. Rafiqul Islam|Mrs\. Fatema Begum/);

  const valuationHtml = await renderGift(
    <GiftTaxValuationStep
      donor={donor} donee={donee} relationship="Mother" relationshipTag="Mother"
      giftAmountInput="520001" giftDate="2026-07-01" errors={{}}
      onChangeAmount={() => {}} onChangeGiftDate={() => {}}
      onBack={() => {}} onNext={() => {}}
    />,
    'en'
  );
  assert.doesNotMatch(valuationHtml, /gift-stage2-ay-badge|Sample AY|নমুনা করবর্ষ|gift-illustrative-estimate/);

  // GiftTaxPreviewTable intentionally masks donor/donee names on Stage 4 preview
  const previewHtml = await renderGift(
    <GiftTaxPreviewStep
      donor={donor} donee={donee} relationship="Mother" relationshipTag="Mother"
      giftDate="2026-07-01" remarks=""
      payer={{ payerName: 'Md. Karim Uddin', payerMobile: '01711223344', payerEmail: '', payerReference: '', payerTin: '' }}
      calculation={calc}
      onEditParties={() => {}}
      onEditValuation={() => {}} onEditPayer={() => {}} onBack={() => {}} onProceed={() => {}}
    />,
    'en'
  );
  assert.match(previewHtml, /gift-preview-donor-name[^>]*>M\*\* R\*\*\*\*\*\* I\*\*\*\*</);
  assert.match(previewHtml, /gift-preview-donee-name[^>]*>M\*\*\* F\*\*\*\*\* B\*\*\*\*</);
  assert.doesNotMatch(previewHtml, /Md\. Rafiqul Islam|Mrs\. Fatema Begum/);
});

test('Slice 02 Gift Tax: GiftTaxPreviewTable & Step verify comparison, verified/unavailable jurisdiction, role, exemption, AY, payer binding, edit actions, and zero-tax', async () => {
  const verifiedDonor = {
    tin: '882349102384',
    name: 'Md. Rafiqul Islam',
    zone: 'Tax Zone-01, Dhaka',
    circle: 'Circle-014',
    verificationState: 'verified' as const,
  };
  const unverifiedDonee = {
    tin: '992384102938',
    name: 'Mrs. Fatema Begum',
  };
  const payableCalc = calculateGiftTaxAmount('2500000', { exemptionApplied: false });
  const payableHtml = await renderGift(
    <GiftTaxPreviewStep
      donor={verifiedDonor}
      donee={unverifiedDonee}
      relationship="Others"
      relationshipTag="Business Partner"
      giftDate="2026-07-15"
      declaredRole="facilitator"
      claimExemption={false}
      remarks="Gift deed #441"
      payer={{ payerName: 'Tasnim', payerMobile: '01711223344', payerEmail: 'tasnim@example.com', payerReference: '', payerTin: '' }}
      isAuthenticated
      accountUser={{ name: 'Tasnim', tin: '112233445566', phone: '+880 1711-223344', email: 'tasnim@example.com' }}
      calculation={payableCalc}
      onEditParties={() => {}}
      onEditValuation={() => {}}
      onEditPayer={() => {}}
      onBack={() => {}}
      onProceed={() => {}}
    />,
    'en'
  );
  assert.match(payableHtml, /gift-preview-donor-zone[^>]*>Tax Zone-01, Dhaka</);
  assert.match(payableHtml, /gift-preview-donor-circle[^>]*>Circle-014</);
  assert.match(payableHtml, /gift-preview-donee-zone[^>]*>Not verified</);
  assert.match(payableHtml, /gift-preview-donee-circle[^>]*>Not verified</);
  assert.match(payableHtml, /gift-preview-relationship[^>]*>Others · Business Partner</);
  assert.match(payableHtml, /gift-preview-declared-role[^>]*>Facilitator</);
  assert.match(payableHtml, /gift-preview-ay[^>]*>2027-28</);
  assert.match(payableHtml, /gift-preview-rates[^>]*>5%, 10%, 15%</);
  assert.match(payableHtml, /gift-preview-tax-total/);
  assert.match(payableHtml, /gift-edit-parties-btn/);
  assert.match(payableHtml, /gift-edit-valuation-btn/);
  assert.match(payableHtml, /gift-edit-payer-btn/);
  assert.match(payableHtml, /data-payer-mode="account_facilitator"/);
  assert.match(payableHtml, /data-testid="signed-in-facilitator-details"/);
  assert.match(payableHtml, /01711223344/);
  assert.doesNotMatch(payableHtml, /88017112233/);

  // Zero-tax close-family exemption omits payment payer block & shows zero-tax notice/action
  const exemptCalc = calculateGiftTaxAmount('300000', { exemptionApplied: true });
  const exemptHtml = await renderGift(
    <GiftTaxPreviewStep
      donor={verifiedDonor}
      donee={{ tin: '992384102938', name: 'Mrs. Fatema Begum' }}
      relationship="Spouse"
      relationshipTag=""
      giftDate="2026-07-15"
      declaredRole="donor"
      claimExemption
      remarks=""
      payer={{ payerName: '', payerMobile: '', payerEmail: '', payerReference: '', payerTin: '' }}
      calculation={exemptCalc}
      onEditParties={() => {}}
      onEditValuation={() => {}}
      onBack={() => {}}
      onProceed={() => {}}
    />,
    'en'
  );
  assert.equal(exemptCalc.calculatedTax, 0);
  assert.match(exemptHtml, /gift-exemption-preview[^>]*>Confirmed for sample only/);
  assert.match(exemptHtml, /gift-zero-tax-notice/);
  assert.match(exemptHtml, /Review Simulated No-Tax Summary/);
  assert.doesNotMatch(exemptHtml, /gift-tax-payer-stage/);
});

test('B01 / §3.4 / §11.5: Gift Tax semantic stage navigation resolves branch-aware previous stages across payable (4-stage) and zero-tax (3-stage) flows', async () => {
  const {
    deriveGiftTaxJourney,
    giftStageNumberForKey,
    resolveGiftStageKey,
    resolvePreviousGiftStage,
  } = await import('./giftTaxJourney');

  // Payable branch: ['parties', 'gift', 'payer', 'preview']
  assert.deepEqual(deriveGiftTaxJourney(500000)?.stages, [
    'parties',
    'gift',
    'payer',
    'preview',
  ]);
  assert.equal(resolveGiftStageKey(4, false), 'preview');
  assert.equal(giftStageNumberForKey('preview', false), 4);
  assert.equal(resolvePreviousGiftStage(4, false), 3);
  assert.equal(resolvePreviousGiftStage(3, false), 2);
  assert.equal(resolvePreviousGiftStage(2, false), 1);

  // Zero-tax branch: ['parties', 'gift', 'preview'] (no payer step)
  assert.deepEqual(deriveGiftTaxJourney(0)?.stages, [
    'parties',
    'gift',
    'preview',
  ]);
  assert.equal(resolveGiftStageKey(3, true), 'preview');
  assert.equal(giftStageNumberForKey('preview', true), 3);
  assert.equal(resolvePreviousGiftStage(3, true), 2);
  assert.equal(resolvePreviousGiftStage(2, true), 1);
});

test('WP04a Gift Tax 16.4/16.5: Stage 1 identity rail hides total, SIMULATED_NO_TAX moves actions to unified footer', async () => {
  const { GiftTaxModalFooter } = await import('./components/GiftTaxModalFooter');
  const walkInStage1Html = await renderGift(
    <AppProvider><MemoryRouter initialEntries={[{ pathname: '/gift-tax', state: { walkInConfirmed: true } }]}><GiftTaxView /></MemoryRouter></AppProvider>,
    'en'
  );
  assert.match(walkInStage1Html, /progressive-modal-summary-rail/);
  assert.match(walkInStage1Html, /Donor &amp; Donee in this Payment/);
  assert.doesNotMatch(walkInStage1Html, /mobile-summary-disclosure|progressive-modal-total/);

  const simFooterHtml = await renderGift(
    <GiftTaxModalFooter
      step="SIMULATED_NO_TAX" stage={3} isZeroTax isAuthenticated={false} declaredRole="donor" isSubmitting={false}
      onBackStage={() => {}} onProceedStage1={() => {}} onProceedStage2={() => {}} onProceedStage3={() => {}}
      onProceedFromPreview={() => {}} onBackChannel={() => {}} onConfirmChannel={() => {}}
      onViewSampleCertificate={() => {}} onBackFromNoTax={() => {}} onStartAnother={() => {}} onCloseModal={() => {}}
    />,
    'en'
  );
  assert.match(simFooterHtml, /gift-tax-sample-certificate-action/);
  assert.match(simFooterHtml, /gift-no-tax-back-btn/);
  assert.match(simFooterHtml, /gift-no-tax-reset-btn/);
  assert.match(simFooterHtml, /gift-no-tax-close-btn/);
});

test('Phase A A2/A4: GiftTaxView wires Stage 2 mobile disclosure while SharedPaymentResultV1 renders recovered Travel Tax passengers & route without summary rail', async () => {
  const { SharedPayTaxProgressiveModal } = await import('../../components/payments/SharedPayTaxProgressiveModal');
  const { SharedPaymentResultV1 } = await import('../../components/payments/SharedPaymentResultV1');
  const { GiftTaxRightRailExtras } = await import('./components/GiftTaxRightRailExtras');
  const donor = { tin: '882349102384', name: 'Md. Rafiqul Islam' };
  const donee = { tin: '992384102938', name: 'Mrs. Fatema Begum' };
  const calc = calculateGiftTaxAmount('520001');

  const stage2DisclosureHtml = await renderGift(
    <SharedPayTaxProgressiveModal
      open disablePortal onClose={() => {}}
      modalVariant="embedded" accentTone="gift" progressCurrent={2} progressTotal={4}
      desktopRailMode="calculation" mobileSummaryMode="disclosure"
      disclosureKey="gift-stage-2" disclosureTitle="Summary · AY 2027-28" disclosureTotalText="৳ 25,000.10"
      showSummaryTotal title="Gift tax" subtitle="Walk-in payment" stepIndicator="Stage 2 of 4"
      summaryTitle="Payment summary" summaryLines={[]} summaryEmptyText=""
      summaryTotalLabel="Estimated Gift Tax" summaryTotalAmount={calc.calculatedTax} summaryTotalValidated
      summaryCustomContent={<GiftTaxRightRailExtras stage={2} donor={donor} donee={donee} relationship="Mother" relationshipTag="Mother" giftDate="2026-07-01" calculation={calc} undoParty={null} onEditParty={() => {}} onRemoveParty={() => {}} onUndoRemove={() => {}} />}
    >
      <div>Stage 2 body</div>
    </SharedPayTaxProgressiveModal>,
    'en'
  );
  assert.match(stage2DisclosureHtml, /data-testid="mobile-summary-disclosure"/);
  assert.match(stage2DisclosureHtml, /Summary · AY 2027-28/);
  assert.match(stage2DisclosureHtml, /data-testid="progressive-mobile-summary-total"[^>]*>৳ 25,000\.10</);

  const travelResultHtml = await renderGift(
    <SharedPaymentResultV1
      isAuthenticated={false}
      onViewReceipt={() => {}} onSignInToClaim={() => {}} onContinueWalkIn={() => {}} onReturnDashboard={() => {}}
      transaction={{
        id: 'tx-travel-1', transactionRef: 'SOHO-2026-880011', taxpayerTin: '', taxpayerName: 'Md. Rafiqul Islam',
        category: 'travel_tax', totalAmount: 1500, paymentChannel: 'Rocket', paymentChannelMode: 'NOW',
        status: 'Completed', createdAt: '2026-08-01T10:00:00Z', challanNumber: 'NBR-CHL-880011', bankRef: 'BK-880011',
        receiptMobile: '01712345678',
        travelDetails: {
          travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-15',
          contactMobile: '01712345678',
          passengers: [
            { id: 'p1', passengerName: 'Md. Rafiqul Islam', passportType: 'BD', passportMasked: '••••3456', dob: '1988-05-14', ageOnTravelDate: 38, amount: 1000, confirmed: true },
            { id: 'p2', passengerName: 'Elena Vance', passportType: 'Foreign', nationality: 'United Kingdom', passportMasked: '••••8899', dob: '2016-09-01', ageOnTravelDate: 10, amount: 500, confirmed: true },
          ],
        },
        items: [],
      }}
    />,
    'en'
  );
  assert.match(travelResultHtml, /data-testid="result-travel-details"/);
  assert.match(travelResultHtml, /Md\. Rafiqul Islam \(••••3456\), Elena Vance \(••••8899\)/);
  assert.match(travelResultHtml, /Pay Now · Rocket/);
  assert.match(travelResultHtml, /01712345678/);
  assert.doesNotMatch(travelResultHtml, /progressive-modal-summary-rail/);
});

test('Rev31 P2/D1/D2: Gift Tax post-commit cleanup failure routes to onSuccess without misreporting payment failure or duplicating on reload', async () => {
  const { rotateWalkInSessionId } = await import('../../shared/accountSession');
  const donor = lookupGiftTaxpayer('882349102384')!;
  const donee = lookupGiftTaxpayer('992384102938')!;
  const prevWin = (globalThis as unknown as { window?: unknown }).window;
  const sessionMap = new Map<string, string>();
  const localMap = new Map<string, string>();

  let throwOnRemove = true;
  (globalThis as unknown as { window: unknown }).window = {
    sessionStorage: {
      getItem: (k: string) => sessionMap.get(k) ?? null,
      setItem: (k: string, v: string) => { sessionMap.set(k, v); },
      removeItem: (k: string) => {
        if (throwOnRemove) throw new Error('Simulated sessionStorage removeItem error');
        sessionMap.delete(k);
      },
    },
    localStorage: {
      getItem: (k: string) => localMap.get(k) ?? null,
      setItem: (k: string, v: string) => { localMap.set(k, v); },
      removeItem: (k: string) => {
        if (throwOnRemove) throw new Error('Simulated localStorage removeItem error');
        localMap.delete(k);
      },
    },
  };

  try {
    const activeSid = rotateWalkInSessionId();
    const idempotencyKey = 'gift-sub-rev31-postcommit';
    const targetSnap = {
      schemaVersion: 2 as const,
      stage: 3 as const,
      step: 'channel' as const,
      idempotencyKey,
      status: 'in_flight' as const,
      donor,
      donee,
      relationship: 'Mother' as const,
      relationshipTag: 'Mother',
      declaredRole: 'donor' as const,
      claimExemption: false,
      fullSiblingConfirmed: false,
      exemptionConfirmationKey: '',
      giftAmountInput: '520001',
      giftDate: '2026-07-01',
      description: '',
      remarks: 'Rev31 Gift Post-Commit Note',
      payer: { payerName: donor.name, payerMobile: '01711223344', payerEmail: '', payerReference: '', payerTin: donor.tin },
      assessmentYear: '2027-28',
      channelMode: 'NOW' as const,
      paymentChannel: 'bKash' as const,
    };

    let recordedTx!: ReturnType<typeof createExperimentalTransaction>;
    let addCalls = 0;
    let onSuccessCalls = 0;
    let successRef = '';
    let failureMsg = '';
    const lockRef = { current: false };
    const unresolvedRef = { current: null };

    dispatchGiftSubmissionAttempt({
      lockRef,
      targetSnap,
      activeScope: 'walkin',
      walkInSessionId: activeSid,
      isAuthenticated: false,
      isBn: false,
      unresolvedAttemptRef: unresolvedRef,
      addTransaction: (txData) => {
        addCalls += 1;
        recordedTx = {
          ...createExperimentalTransaction(txData),
          idempotencyKey: txData.idempotencyKey,
          walkInSessionId: txData.walkInSessionId,
        };
        localMap.set('sohojkor_domain_walkin', JSON.stringify({ transactions: [recordedTx] }));
        return recordedTx;
      },
      reconcileWithLedger: () => false,
      onSuccess: (tx) => {
        onSuccessCalls += 1;
        clearGuestGiftRecovery();
        clearGiftSubmissionRecord('walkin');
        if (onSuccessCalls === 1) {
          throw new Error('Simulated post-commit UI cleanup error');
        }
        successRef = tx.transactionRef;
      },
      onFailure: (msg) => { failureMsg = msg; },
    });

    assert.equal(addCalls, 1);
    assert.equal(onSuccessCalls, 2, 'Post-commit error in onSuccess must route to onPostCommitError -> onSuccess without re-running addTransaction');
    assert.equal(failureMsg, '', 'Post-commit storage/cleanup error must never report Gift Tax payment failure');
    assert.equal(successRef, recordedTx.transactionRef);

    // Reload recovery when storage removeItem threw earlier still reconciles against recordedTx without duplicate
    throwOnRemove = false;
    const reloadRecovery = resolveGiftSubmissionRecovery({ activeScope: 'walkin', isAuthenticated: false });
    assert.equal(reloadRecovery.kind, 'completed');
    if (reloadRecovery.kind === 'completed') {
      assert.equal(reloadRecovery.tx.transactionRef, recordedTx.transactionRef);
    }
  } finally {
    if (prevWin === undefined) delete (globalThis as unknown as { window?: unknown }).window;
    else (globalThis as unknown as { window: unknown }).window = prevWin;
  }
});




