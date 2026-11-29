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
import { buildCertificatePdfLines, buildPaymentCertificateRecord, isTransactionReconciled } from '../../shared/certificateUtils';
import { createExperimentalTransaction } from '../../shared/mockLedgerAdapter';
import { INITIAL_TRANSACTIONS } from '../../shared/mockData';
import type { PaymentDraft } from '../../types/tax';
import { ReceiptModal } from '../../components/ReceiptModal';
import { SharedPaymentChannelStep } from '../../components/payments/SharedPaymentChannelStep';
import { executePaymentAttempt } from '../../components/payments/paymentSubmission';
import { CertificatePaper } from '../../components/certificates/CertificatePaper';
import { GiftTaxView } from './GiftTaxView';
import { GiftTaxPartiesStep } from './components/GiftTaxPartiesStep';
import { GiftTaxPreviewStep } from './components/GiftTaxPreviewStep';
import { GiftTaxRightRailExtras } from './components/GiftTaxRightRailExtras';
import { GiftTaxValuationStep } from './components/GiftTaxValuationStep';
import {
  buildGiftTransactionPayload,
  calculateGiftTaxAmount,
  canUndoGiftPartyRemoval,
  formatGiftTaka,
  getGroupedGiftRelationshipOptions,
  isGiftRelationshipValid,
  lookupGiftTaxpayer,
  parseGiftAmount,
  resolveGiftTaxRouteSeed,
  validateGiftPartiesStep,
  validateGiftValuationStep,
} from './giftTaxLogic';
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

test('Gift Tax progressive brackets, decimal paisa precision, distinct TINs, grouped relationships, and Undo guard', () => {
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
  assert.ok(validateGiftValuationStep({ giftAmountInput: '50000', description: '', giftDate: '2026-11-20', remarks: 'r'.repeat(4001) }, 'en', '2026-11-28').remarks);
  assert.deepEqual(validateGiftValuationStep({ giftAmountInput: '520000', description: 'Residential plot gift', giftDate: '2026-11-20', remarks: '  Deed #441\nবাংলা  ' }, 'en', '2026-11-28'), {});
});

test('Gift Tax Donor credit attribution, raw remarks preservation, Zero-Tax channel/certificate, and secure draft/reuse seeding', () => {
  const donor = { tin: '882349102384', name: 'Md. Rafiqul Islam' };
  const donee = { tin: '992384102938', name: 'Mrs. Fatema Begum' };
  const rawRemarks = '  Reg #902\nExact line  ';
  const payload = buildGiftTransactionPayload({
    donor, donee, relationship: 'Mother', relationshipTag: 'Mother',
    giftValue: 520001, giftDate: '2026-11-20', description: '', remarks: rawRemarks,
    calculatedTax: 25000.1, assessmentYear: '2026-2027', channel: 'Nagad', isAuthenticated: true, activeScope: 'acct_882349102384',
  });
  assert.equal(payload.taxpayerTin, '882349102384');
  assert.equal(payload.items[0].taxpayerTin, '882349102384');
  assert.equal(payload.giftDetails?.creditAttributionRole, 'donor');
  assert.equal(payload.giftDetails?.throughTin, '992384102938');
  assert.equal(payload.giftDetails?.onBehalfOfTin, '882349102384');
  assert.equal(payload.giftDetails?.description, '');
  assert.equal(payload.giftDetails?.remarks, rawRemarks);
  assert.equal(payload.remarks, rawRemarks);

  const tx = createExperimentalTransaction(payload);
  const cert = buildPaymentCertificateRecord(tx, true);
  assert.ok(cert);
  const lines = buildCertificatePdfLines(cert).join('\n');
  assert.match(lines, /Credit Attribution & On Behalf Of \(Donor\): Md\. Rafiqul Islam/);
  assert.match(lines, /Through \(Donee\): Mrs\. Fatema Begum/);

  const zeroPayload = buildGiftTransactionPayload({
    donor, donee, relationship: 'Father', relationshipTag: 'Father',
    giftValue: 18000, giftDate: '2026-11-20', description: '', remarks: 'Family occasion',
    calculatedTax: 0, channel: 'bKash', isAuthenticated: true, activeScope: 'acct_882349102384',
  });
  assert.equal(zeroPayload.paymentChannel, 'Zero-Tax');
  const zeroTx = createExperimentalTransaction(zeroPayload);
  assert.equal(zeroTx.paymentChannel, 'Zero-Tax');
  assert.equal(zeroTx.bankRef, '');
  assert.equal(isTransactionReconciled(zeroTx), true);
  assert.ok(buildPaymentCertificateRecord(zeroTx, true));

  const draft: PaymentDraft = {
    id: 'dr-gift-1', title: 'Gift Draft', category: 'gift_tax', updatedAt: '2026-11-28',
    items: [{ ...payload.items[0], assessmentYear: '2024-2025' }],
    giftDraft: {
      donor,
      donee: { ...donee, relationship: 'Others', relationshipTag: 'Guardian' },
      relationship: 'Others',
      relationshipTag: 'Guardian',
      giftAmountInput: '520000',
      giftDate: '2026-11-20',
      description: 'Plot registration',
      remarks: rawRemarks,
      stage: 2,
    },
  };
  assert.equal(resolveGiftTaxRouteSeed({ routeState: { reuseTx: tx }, drafts: [], transactions: [tx], activeScope: 'acct_882349102384', isAuthenticated: true }).rejected, true);
  const resumed = resolveGiftTaxRouteSeed({ routeState: { draftId: 'dr-gift-1' }, drafts: [draft], transactions: [], activeScope: 'acct_882349102384', isAuthenticated: true });
  assert.equal(resumed.rejected, false);
  assert.equal(resumed.relationship, 'Others');
  assert.equal(resumed.relationshipTag, 'Guardian');
  assert.equal(resumed.remarks, rawRemarks);
  assert.equal(resumed.stage, 2);

  assert.equal(resolveGiftTaxRouteSeed({ routeState: { reuseTxRef: tx.transactionRef }, drafts: [], transactions: [tx], activeScope: 'acct_112233445566', isAuthenticated: true }).rejected, true);
  assert.equal(resolveGiftTaxRouteSeed({ routeState: { reuseTxRef: tx.transactionRef }, drafts: [], transactions: [{ ...tx, status: 'Pending' }], activeScope: 'acct_882349102384', isAuthenticated: true }).rejected, true);

  const legacyGiftClone = resolveGiftTaxRouteSeed({
    routeState: { reuseTxRef: INITIAL_TRANSACTIONS[1].transactionRef },
    drafts: [],
    transactions: [INITIAL_TRANSACTIONS[1]],
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
  });
  assert.equal(legacyGiftClone.rejected, false);
  assert.equal(legacyGiftClone.relationship, '');
  assert.equal(legacyGiftClone.relationshipTag, '');
});

test('Gift Tax payment submission helper prevents concurrent submits and recovers on failure', () => {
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

test('Gift Tax progressive modal (V1 1160px geometry, Edit/Cancel hiding confirmed inputs, Stage 2 4 fields, Stage 3 synced remarks & Close preview)', async () => {
  const initialHtml = await renderGift(<AppProvider><MemoryRouter initialEntries={['/gift-tax']}><GiftTaxView /></MemoryRouter></AppProvider>, 'en');
  assert.match(initialHtml, /Stage 1 of 3/);
  assert.match(initialHtml, /!max-w-\[1160px\]/);
  assert.match(initialHtml, /No Donor added yet/);
  assert.doesNotMatch(initialHtml, /Save as Draft/);
  assert.doesNotMatch(initialHtml, /gift-others-relationship-input/);
  assert.doesNotMatch(initialHtml, /progressive-summary-total/);

  const donor = { tin: '882349102384', name: 'Md. Rafiqul Islam' };
  const donee = { tin: '992384102938', name: 'Mrs. Fatema Begum' };
  const railStage1Html = await renderGift(
    <GiftTaxRightRailExtras stage={1} donor={donor} donee={donee} relationship="Mother" relationshipTag="Mother" undoParty={null} onEditParty={() => {}} onRemoveParty={() => {}} onUndoRemove={() => {}} />,
    'bn'
  );
  assert.match(railStage1Html, /882\*\*\*\*\*\*\*\*\*/);
  assert.match(railStage1Html, /মাতা/);
  assert.match(railStage1Html, /2\/2/);

  const railStage2Html = await renderGift(
    <GiftTaxRightRailExtras stage={2} donor={donor} donee={donee} relationship="Mother" relationshipTag="Mother" undoParty={null} onEditParty={() => {}} onRemoveParty={() => {}} onUndoRemove={() => {}} />,
    'en'
  );
  assert.match(railStage2Html, /gift-tax-payment-summary-rows/);

  const stage1ConfirmedDonorHtml = await renderGift(
    <GiftTaxPartiesStep donor={donor} donee={null} donorTinInput="" doneeTinInput="" donorLookupResult={null} doneeLookupResult={donee} donorLookupError="" doneeLookupError="" relationship="Mother" relationshipTag="" undoParty={null} errors={{}} isAuthenticated onChangeDonorTin={() => {}} onChangeDoneeTin={() => {}} onSearchDonor={() => {}} onSearchDonee={() => {}} onAddDonor={() => {}} onAddDonee={() => {}} onEditParty={() => {}} onCancelEditParty={() => {}} onRemoveParty={() => {}} onUndoRemove={() => {}} onSelectRelationship={() => {}} onChangeRelationshipTag={() => {}} onSaveDraft={() => {}} onNext={() => {}} />,
    'en'
  );
  assert.match(stage1ConfirmedDonorHtml, /gift-donor-confirmed/);
  assert.doesNotMatch(stage1ConfirmedDonorHtml, /gift-donor-tin-input/);
  assert.match(stage1ConfirmedDonorHtml, /Save as Draft/);
  assert.doesNotMatch(stage1ConfirmedDonorHtml, /gift-others-relationship-input/);

  const stage1EditingDonorHtml = await renderGift(
    <GiftTaxPartiesStep donor={donor} donee={null} editingDonor donorTinInput="882349102384" doneeTinInput="" donorLookupResult={null} doneeLookupResult={null} donorLookupError="" doneeLookupError="" relationship="Others" relationshipTag="" undoParty={null} errors={{}} isAuthenticated onChangeDonorTin={() => {}} onChangeDoneeTin={() => {}} onSearchDonor={() => {}} onSearchDonee={() => {}} onAddDonor={() => {}} onAddDonee={() => {}} onEditParty={() => {}} onCancelEditParty={() => {}} onRemoveParty={() => {}} onUndoRemove={() => {}} onSelectRelationship={() => {}} onChangeRelationshipTag={() => {}} onSaveDraft={() => {}} onNext={() => {}} />,
    'en'
  );
  assert.match(stage1EditingDonorHtml, /gift-cancel-edit-donor-btn/);
  assert.match(stage1EditingDonorHtml, /gift-donor-tin-input/);
  assert.match(stage1EditingDonorHtml, /gift-others-relationship-input/);

  const calc = calculateGiftTaxAmount('520001');
  const stage2Html = await renderGift(
    <GiftTaxValuationStep giftAmountInput="520001" description="" giftDate="2026-11-20" remarks="Deed #1" calculation={calc} errors={{}} isAuthenticated={false} onChangeAmount={() => {}} onChangeDescription={() => {}} onChangeGiftDate={() => {}} onChangeRemarks={() => {}} onSaveDraft={() => {}} onBack={() => {}} onNext={() => {}} />,
    'en'
  );
  assert.match(stage2Html, /25,000\.10/);
  assert.doesNotMatch(stage2Html, /Assessment Year/);
  assert.doesNotMatch(stage2Html, /gift-ay-confirm-checkbox/);

  const stage3PaidHtml = await renderGift(
    <GiftTaxPreviewStep donor={donor} donee={donee} relationship="Mother" relationshipTag="Mother" giftDate="2026-11-20" description="" remarks="Deed #1" calculation={calc} acknowledged={false} isAuthenticated={false} onChangeRemarks={() => {}} onChangeAcknowledged={() => {}} onEditParties={() => {}} onEditValuation={() => {}} onSaveDraft={() => {}} onBack={() => {}} onProceed={() => {}} onClosePreview={() => {}} />,
    'en'
  );
  assert.match(stage3PaidHtml, /On Behalf Of/);
  assert.match(stage3PaidHtml, /Through/);
  assert.match(stage3PaidHtml, /gift-final-remarks-textarea/);
  assert.match(stage3PaidHtml, /gift-close-preview-btn/);
  assert.match(stage3PaidHtml, /Proceed to Payment Channel/);
  assert.doesNotMatch(stage3PaidHtml, /type="radio"/);

  const zeroCalc = calculateGiftTaxAmount('18000');
  const stage3ZeroHtml = await renderGift(
    <GiftTaxPreviewStep donor={donor} donee={donee} relationship="Mother" relationshipTag="Mother" giftDate="2026-11-20" description="Cash gift" remarks="Occasion" calculation={zeroCalc} acknowledged={false} isAuthenticated={false} onChangeAcknowledged={() => {}} onEditParties={() => {}} onEditValuation={() => {}} onSaveDraft={() => {}} onBack={() => {}} onProceed={() => {}} />,
    'en'
  );
  assert.match(stage3ZeroHtml, /gift-zero-tax-notice/);
  assert.match(stage3ZeroHtml, /gift-preview-ack-checkbox/);
  assert.match(stage3ZeroHtml, /Complete Zero-Tax Declaration/);

  const channelHtml = await renderGift(
    <SharedPaymentChannelStep testId="gift-tax-channel-step" channelMode="NOW" paymentChannel="bKash" totalAmount={25000.1} itemCount={1} requireAcknowledgement acknowledged={false} submitError="Channel failed" onChangeAcknowledged={() => {}} onChangeChannelMode={() => {}} onChangeChannel={() => {}} onBack={() => {}} onConfirmPayment={() => {}} />,
    'en'
  );
  assert.match(channelHtml, /gift-tax-channel-step/);
  assert.match(channelHtml, /channel-acknowledgement-checkbox/);
  assert.match(channelHtml, /payment-submit-error/);
  assert.match(channelHtml, /Retry Payment/);

  const tx = createExperimentalTransaction(buildGiftTransactionPayload({
    donor, donee, relationship: 'Mother', relationshipTag: 'Mother', giftValue: 520001, giftDate: '2026-11-20',
    description: '', remarks: '  Deed #1\nLine 2  ', calculatedTax: 25000.1, channel: 'bKash', isAuthenticated: true, activeScope: 'acct_882349102384',
  }));
  const receiptHtml = await renderGift(<ReceiptModal open disablePortal onClose={() => {}} transaction={tx} isAuthenticated />);
  assert.match(receiptHtml, /receipt-gift-attribution/);
  assert.match(receiptHtml, /receipt-gift-remarks/);
  assert.match(receiptHtml, /25,000\.10/);
  assert.match(receiptHtml, /Deed #1\nLine 2/);
  const cert = buildPaymentCertificateRecord(tx, true)!;
  assert.match(await renderGift(<CertificatePaper cert={cert} />), /certificate-gift-details/);
  assert.equal(INITIAL_TRANSACTIONS[1].category, 'gift_tax');
});

test('F-078: Gift Tax guest recovery restores within active walkInSessionId and isolates across accounts/rotations', async () => {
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
      stage: 2, step: 'stages',
      donor: { tin: '882349102384', name: 'Md. Rafiqul Islam', classification: 'Individual' },
      donee: { tin: '992384102938', name: 'Mrs. Fatema Begum', classification: 'Individual', relationship: 'Mother', relationshipTag: 'Mother' },
      donorTinInput: '', doneeTinInput: '', relationship: 'Mother', relationshipTag: 'Mother',
      giftAmountInput: '350000', giftDate: '2026-10-15', description: 'Guest gift', remarks: '',
      assessmentYear: '2026-2027', ayConfirmed: true, channelMode: '', paymentChannel: '',
    });
    const restored = resolveGiftTaxRouteSeed({
      routeState: null, drafts: [], transactions: [], activeScope: 'walkin', isAuthenticated: false,
    });
    assert.equal(restored.stage, 2);
    assert.equal(restored.giftAmountInput, '350000');
    assert.equal(restored.donor?.tin, '882349102384');
    const signedIn = resolveGiftTaxRouteSeed({
      routeState: null, drafts: [], transactions: [], activeScope: 'acct_882349102384', isAuthenticated: true,
    });
    assert.equal(signedIn.stage, 1);
    assert.equal(signedIn.donor, null);
    rotateWalkInSessionId();
    const afterRotate = resolveGiftTaxRouteSeed({
      routeState: null, drafts: [], transactions: [], activeScope: 'walkin', isAuthenticated: false,
    });
    assert.equal(afterRotate.stage, 1);
    assert.equal(afterRotate.giftAmountInput, '');
  } finally {
    if (prevWindow === undefined) delete (globalThis as unknown as { window?: unknown }).window;
    else (globalThis as unknown as { window: unknown }).window = prevWindow;
  }
});
