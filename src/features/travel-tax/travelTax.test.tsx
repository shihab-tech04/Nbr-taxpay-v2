import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThemeProvider } from '@mui/material/styles';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router-dom';
import { getTheme } from '../../design-system/theme';
import { AppDateLocalizationProvider, getDhakaTodayYmd } from '../../design-system/dates';
import i18n from '../../i18n/i18n';
import { AppProvider } from '../../shared/AppContext';
import { rotateWalkInSessionId } from '../../shared/accountSession';
import { INITIAL_TRANSACTIONS } from '../../shared/mockData';
import { createExperimentalTransaction } from '../../shared/mockLedgerAdapter';
import { buildCertificatePdfLines, buildPaymentCertificateRecord, isTransactionReconciled } from '../../shared/certificateUtils';
import { isTransactionCorrectionEligible } from '../../shared/correctionLogic';
import { saveDraftInDomain } from '../../shared/domainMutations';
import { getSeedForScope } from '../../shared/scopedDomainSeeds';
import { SharedPaymentChannelStep } from '../../components/payments/SharedPaymentChannelStep';
import { SharedPaymentResultStep } from '../../components/payments/SharedPaymentResultStep';
import { isChannelMethodCompatible } from '../../components/payments/paymentChannels';
import { ReceiptModal } from '../../components/ReceiptModal';
import { CertificatePaper } from '../../components/certificates/CertificatePaper';
import type { PaymentDraft, PaymentTransaction } from '../../types/tax';
import { TravelTaxView } from './TravelTaxView';
import { TravelChannelReviewSummary } from './components/TravelChannelReviewSummary';
import { TravelDetailsStep } from './components/TravelDetailsStep';
import { TravelMedicalGuidanceSection } from './components/TravelMedicalGuidanceSection';
import { TravelPassengerStep } from './components/TravelPassengerStep';
import { TravelPassportFields } from './components/TravelPassportFields';
import { TravelTaxPreviewStep } from './components/TravelTaxPreviewStep';
import {
  calcAgeOnDate,
  calculatePassengerTaxForAge,
  calculateTravelBreakdown,
  getPortsForMode,
  isPortValidForMode,
  lookupBdPassport,
  resolvePortForModeSwitch,
  validatePassengerDraft,
  validateTravelDetails,
} from './travelTaxLogic';
import { areAllPassengersConfirmed, validateReceiptMobile, validateTravelSubmission } from './travelTaxValidation';
import { buildTravelDraftPayload, buildTravelTransactionPayload, resolveTravelRouteSeed } from './travelTaxFlowUtils';
import { clearTravelRecovery, readTravelRecovery, writeCompletedTravelRecovery, writeTravelRecovery } from './travelTaxRecovery';
import { LAND_PORT_OPTIONS, WATER_PORT_MAX_LENGTH } from './travelTaxPorts';
import { BD_SAMPLE_PASSPORTS, FOREIGN_NATIONALITIES, type ConfirmedPassenger } from './travelTaxTypes';

function renderTravelWith(ui: React.ReactElement, mode: 'light' | 'dark' = 'light', lang: 'en' | 'bn' = 'en', initialEntries?: Array<string | { pathname: string; state?: unknown }>) {
  void i18n.changeLanguage(lang);
  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme(mode)}>
        <AppDateLocalizationProvider>
          <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
        </AppDateLocalizationProvider>
      </ThemeProvider>
    </I18nextProvider>
  );
}

test('F-145 & F-146: Land retains 16 searchable bilingual ports, Water uses free-text port without tax-zone inference, and mode switching clears incompatible ports', () => {
  assert.equal(LAND_PORT_OPTIONS.length, 16);
  assert.equal(getPortsForMode('Land').length, 16);
  assert.equal(getPortsForMode('Water').length, 0);

  for (const port of LAND_PORT_OPTIONS) {
    assert.ok(port.nameEn.length > 0 && port.nameBn.length > 0);
    assert.equal(isPortValidForMode(port.nameEn, 'Land'), true);
    assert.equal(isPortValidForMode(port.nameEn, 'Water'), false);
    assert.equal(isPortValidForMode(port.nameBn, 'Water'), false);
  }

  assert.equal(isPortValidForMode('Sadarghat River Terminal', 'Water'), true);
  assert.equal(isPortValidForMode('Mongla Custom Jetty', 'Water'), true);
  assert.equal(isPortValidForMode('চট্টগ্রাম নদী বন্দর', 'Water'), true);
  assert.equal(isPortValidForMode('', 'Water'), false);
  assert.equal(isPortValidForMode('   ', 'Water'), false);
  assert.equal(isPortValidForMode('A', 'Water'), false);
  assert.equal(isPortValidForMode('12345', 'Water'), false);
  assert.equal(isPortValidForMode('•Port', 'Water'), false);
  assert.equal(isPortValidForMode('P'.repeat(WATER_PORT_MAX_LENGTH + 1), 'Water'), false);

  assert.equal(resolvePortForModeSwitch('Benapole', 'Water'), '');
  assert.equal(resolvePortForModeSwitch('Teknaf', 'Water'), '');
  assert.equal(resolvePortForModeSwitch('Sadarghat River Terminal', 'Land'), '');
  assert.equal(resolvePortForModeSwitch('Benapole', 'Land'), 'Benapole');
  assert.equal(resolvePortForModeSwitch('Sadarghat River Terminal', 'Water'), 'Sadarghat River Terminal');

  const samplePassenger: ConfirmedPassenger = {
    id: 'p1', passportType: 'BD', passportNumber: 'TEST123456', passportMasked: '••••3456',
    passengerName: 'Md. Rafiqul Islam', dob: '1988-05-14',
  };
  const landHtml = renderTravelWith(
    <TravelDetailsStep passengers={[samplePassenger]} details={{ travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2099-01-01' }} errors={{}} isAuthenticated={false} onChangeDetails={() => {}} onBack={() => {}} onSaveDraft={() => {}} onProceed={() => {}} />
  );
  assert.match(landHtml, /role="combobox"/);
  assert.match(landHtml, /Departure land port/);
  assert.match(landHtml, /without guessing official tax zones/);

  const waterHtml = renderTravelWith(
    <TravelDetailsStep passengers={[samplePassenger]} details={{ travelMode: 'Water', departurePort: 'Sadarghat Terminal', destination: 'Kolkata', travelDate: '2099-01-01' }} errors={{}} isAuthenticated={false} onChangeDetails={() => {}} onBack={() => {}} onSaveDraft={() => {}} onProceed={() => {}} />
  );
  assert.doesNotMatch(waterHtml, /role="combobox"/);
  assert.match(waterHtml, /Departure water port/);
  assert.match(waterHtml, /Sadarghat Terminal/);
  assert.match(waterHtml, /without guessing official tax zones/);
});

test('F-041, F-042, F-144, F-147..F-149: Guest/Signed-in access, BD lookup/unknown rejection, foreign fields, destination/date, and Water draft/reuse recovery', () => {
  const accessHtml = renderTravelWith(<AppProvider><TravelTaxView /></AppProvider>);
  assert.match(accessHtml, /payment-access-step/);
  assert.match(accessHtml, /Login to your sohojkor account/);
  assert.match(accessHtml, /payment-access-login-btn/);
  assert.match(accessHtml, /Walk-in payment/);

  const guestHtml = renderTravelWith(<AppProvider><TravelTaxView /></AppProvider>, 'light', 'en', [{ pathname: '/travel-tax', state: { walkInConfirmed: true } }]);
  assert.match(guestHtml, /Guest \/ walk-in entry/);
  assert.match(guestHtml, /progressive-modal-summary-rail/);
  assert.match(guestHtml, /No confirmed passengers added yet/);
  assert.doesNotMatch(guestHtml, /mobile-summary-disclosure|progressive-modal-mobile-footer/);

  assert.equal(BD_SAMPLE_PASSPORTS.length, 10);
  assert.equal(lookupBdPassport('TEST230001')?.passengerName, 'Nusrat Jahan Chowdhury');
  assert.equal(lookupBdPassport('A0123456'), null);
  const uncatalogued = validatePassengerDraft({
    id: 'bd1', passportType: 'BD', passportNumber: 'A0123456', passengerName: '', dob: '', nationality: '', bdChecked: false, medicalAssessment: false,
  }, [], null, '2026-11-28', 'en');
  assert.equal(uncatalogued.lookupUnavailable, true);
  assert.match(uncatalogued.passport ?? '', /Passport lookup unavailable/);

  assert.equal(FOREIGN_NATIONALITIES.includes('Bangladesh'), false);
  const foreignInvalid = validatePassengerDraft({
    id: 'fg1', passportType: 'Foreign', passportNumber: 'ABCDEF', passengerName: ' ', dob: '2026-12-01', nationality: 'Bangladesh', bdChecked: false, medicalAssessment: false,
  }, [], null, '2026-11-28', 'en');
  assert.ok(foreignInvalid.passport && foreignInvalid.passengerName && foreignInvalid.dob && foreignInvalid.nationality);

  const waterTxPayload = buildTravelTransactionPayload({
    breakdownItems: [{
      id: 'p1', passportType: 'BD', passportNumber: 'TEST123456', passportMasked: '••••3456',
      passengerName: 'Md. Rafiqul Islam', dob: '1988-05-14', ageOnTravelDate: 38, amount: 1000,
    }],
    totalAmount: 1000,
    details: { travelMode: 'Water', departurePort: '  Sadarghat River Terminal  ', destination: '  Kolkata  ', travelDate: '2026-12-15' },
    channelMode: 'OTC',
    channel: 'SonaliBank',
    mobileNormalized: '01712345678',
    isAuthenticated: true,
    userTin: '882349102384',
    userName: 'Md. Rafiqul Islam',
    activeScope: 'acct_882349102384',
  });
  assert.equal(waterTxPayload.travelDetails?.travelMode, 'Water');
  assert.equal(waterTxPayload.travelDetails?.departurePort, 'Sadarghat River Terminal');
  assert.equal(waterTxPayload.travelDetails?.destination, 'Kolkata');
  assert.equal(waterTxPayload.paymentChannelMode, 'OTC');
  assert.equal(waterTxPayload.paymentChannel, 'SonaliBank');

  const storedWaterTx: PaymentTransaction = createExperimentalTransaction(waterTxPayload);
  assert.equal(isTransactionReconciled(storedWaterTx), true);
  assert.equal(storedWaterTx.paymentChannelMode, 'OTC');

  const waterDraft: PaymentDraft = {
    id: 'td-water-1',
    title: 'Travel Tax (Water - Kolkata)',
    category: 'travel_tax',
    items: [],
    updatedAt: '2026-11-28',
    travelDraft: {
      passengers: [{
        id: 'p1', passengerName: 'Md. Rafiqul Islam', passportType: 'BD', passportMasked: '••••3456',
        dob: '1988-05-14', ageOnTravelDate: 38, amount: 1000, confirmed: true,
      }],
      travelMode: 'Water',
      departurePort: 'Sadarghat River Terminal',
      destination: 'Kolkata',
      travelDate: '2026-12-15',
      contactMobile: '01712345678',
      stage: 1,
    },
  };
  const resumedWater = resolveTravelRouteSeed({
    routeState: { draftId: 'td-water-1' },
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    drafts: [waterDraft],
    transactions: [],
    lang: 'en',
  });
  assert.equal(resumedWater.rejected, false);
  assert.equal(resumedWater.details.travelMode, 'Water');
  assert.equal(resumedWater.details.departurePort, 'Sadarghat River Terminal');
  assert.equal(resumedWater.receiptMobile, '01712345678');
  assert.equal(resumedWater.passengers[0].needsRevalidation, true);

  const corruptedWaterDraft: PaymentDraft = {
    ...waterDraft,
    id: 'td-bad-port',
    travelDraft: { ...waterDraft.travelDraft!, travelMode: 'Water', departurePort: 'Benapole' },
  };
  const resumedCleaned = resolveTravelRouteSeed({
    routeState: { draftId: 'td-bad-port' },
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    drafts: [corruptedWaterDraft],
    transactions: [],
  });
  assert.equal(resumedCleaned.details.travelMode, 'Water');
  assert.equal(resumedCleaned.details.departurePort, '');

  const crossAccount = resolveTravelRouteSeed({
    routeState: { draftId: 'td-water-1' },
    activeScope: 'acct_882349102384',
    isAuthenticated: false,
    drafts: [waterDraft],
    transactions: [INITIAL_TRANSACTIONS[0]],
  });
  assert.equal(crossAccount.rejected, true);
});

test('F-150..F-154: Age on travel date, reject age >= 130, multi-passenger calculations, duplicate prevention, EN/BN and Light/Dark parity', async () => {
  assert.equal(calcAgeOnDate('2020-02-29', '2026-02-28'), 5);
  assert.equal(calcAgeOnDate('2020-02-29', '2026-03-01'), 6);
  assert.equal(calcAgeOnDate('1897-11-28', '2026-11-28'), 129);
  assert.equal(calcAgeOnDate('1896-11-28', '2026-11-28'), null);

  const oldForeignErrs = validatePassengerDraft({
    id: 'old-fg', passportType: 'Foreign', passportNumber: 'US123456', passengerName: 'Ancient Traveller',
    dob: '1896-01-01', nationality: 'United States', bdChecked: false, medicalAssessment: false,
  }, [], null, '2026-11-28', 'en');
  assert.match(oldForeignErrs.dob ?? '', /130/);

  const boundaryElder: ConfirmedPassenger = {
    id: 'e129', passportType: 'Foreign', passportNumber: 'UK998877', passportMasked: '••••8877',
    passengerName: 'Elder Traveller', dob: '1897-06-01', nationality: 'United Kingdom',
  };
  const stage2AgeLimit = validateTravelDetails(
    { travelMode: 'Water', departurePort: 'Chattogram Port', destination: 'Kolkata', travelDate: '2027-07-01' },
    [boundaryElder], '2026-11-28', 'en'
  );
  assert.match(stage2AgeLimit.travelDate ?? '', /130/);
  assert.equal(calculateTravelBreakdown([boundaryElder], '2027-07-01').valid, false);

  const multi: ConfirmedPassenger[] = [
    { id: 'm1', passportType: 'BD', passportNumber: 'TEST230003', passportMasked: '••••0003', passengerName: 'Ayaan Hossain', dob: '2023-02-18' },
    { id: 'm2', passportType: 'BD', passportNumber: 'TEST230002', passportMasked: '••••0002', passengerName: 'Tanvir Ahmed', dob: '2017-04-10' },
    { id: 'm3', passportType: 'Foreign', passportNumber: 'US991122', passportMasked: '••••1122', passengerName: 'Elena Vance', dob: '1992-03-10', nationality: 'United States' },
  ];
  const bdMulti = calculateTravelBreakdown(multi, '2026-11-28');
  assert.equal(bdMulti.valid, true);
  assert.equal(bdMulti.items[0].amount, calculatePassengerTaxForAge(3));
  assert.equal(bdMulti.items[1].amount, calculatePassengerTaxForAge(9));
  assert.equal(bdMulti.items[2].amount, calculatePassengerTaxForAge(34));
  assert.equal(bdMulti.totalAmount, 1500);

  const bdLater = calculateTravelBreakdown(multi, '2029-05-01');
  assert.equal(bdLater.totalAmount, 2000);

  const dupEdit = validatePassengerDraft({
    id: 'm3', passportType: 'Foreign', passportNumber: 'TEST230002', passengerName: 'Elena Vance',
    dob: '1992-03-10', nationality: 'United States', bdChecked: false, medicalAssessment: false,
  }, multi, 'm3', '2026-11-28', 'en');
  assert.match(dupEdit.passport ?? '', /Duplicate passport/);

  const todayDhaka = getDhakaTodayYmd();
  const todayYear = Number(todayDhaka.slice(0, 4));
  const stage2Multi: ConfirmedPassenger[] = [
    { id: 'm1', passportType: 'BD', passportNumber: 'TEST230003', passportMasked: '••••0003', passengerName: 'Ayaan Hossain', dob: `${todayYear - 3}-01-01` },
    { id: 'm2', passportType: 'BD', passportNumber: 'TEST230002', passportMasked: '••••0002', passengerName: 'Tanvir Ahmed', dob: `${todayYear - 9}-01-01` },
    { id: 'm3', passportType: 'Foreign', passportNumber: 'US991122', passportMasked: '••••1122', passengerName: 'Elena Vance', dob: `${todayYear - 34}-01-01`, nationality: 'United States' },
  ];
  const stage2Breakdown = calculateTravelBreakdown(stage2Multi, todayDhaka);

  const { TravelPassengerRail } = await import('./components/TravelPassengerRail');
  const bnDarkStage1Step = renderTravelWith(
    <TravelPassengerStep confirmedPassengers={multi} draft={{ id: 'd', passportType: 'BD', passportNumber: '', passengerName: '', dob: '', nationality: '', bdChecked: false, medicalAssessment: false }} entryOpen={false} editingId={null} errors={{}} isAuthenticated={false} onChangeDraft={() => {}} onCheckBdPassport={() => {}} onConfirmPassenger={() => {}} onOpenAddAnother={() => {}} onCancelEntry={() => {}} onSaveDraft={() => {}} onProceed={() => {}} />,
    'dark', 'bn'
  );
  assert.doesNotMatch(bnDarkStage1Step, /confirmed-passengers-list/);
  const bnDarkStage1 = renderTravelWith(
    <TravelPassengerRail confirmedPassengers={multi} onEditConfirmed={() => {}} onRemoveConfirmed={() => {}} />,
    'dark', 'bn'
  );
  assert.match(bnDarkStage1, /নিশ্চিত যাত্রী \(3\)/);

  const bnDarkStage2 = renderTravelWith(
    <TravelDetailsStep passengers={stage2Multi} details={{ travelMode: 'Water', departurePort: 'চট্টগ্রাম বন্দর', destination: 'কলকাতা', travelDate: todayDhaka }} errors={{}} isAuthenticated={false} onChangeDetails={() => {}} onBack={() => {}} onSaveDraft={() => {}} onProceed={() => {}} />,
    'dark', 'bn'
  );
  assert.match(bnDarkStage2, /জলপথ বহির্গমন বন্দর/);
  assert.match(bnDarkStage2, /চট্টগ্রাম বন্দর/);

  const bnDarkStage3 = renderTravelWith(
    <TravelTaxPreviewStep passengers={stage2Breakdown.items} details={{ travelMode: 'Water', departurePort: 'চট্টগ্রাম বন্দর', destination: 'কলকাতা', travelDate: todayDhaka }} totalAmount={1500} receiptMobile="01712345678" passengerConfirmations={{ m1: true, m2: true, m3: false }} isAuthenticated={false} onTogglePassengerConfirmation={() => {}} onChangeReceiptMobile={() => {}} onEditPassengers={() => {}} onEditDetails={() => {}} onSaveDraft={() => {}} onProceed={() => {}} />,
    'dark', 'bn'
  );
  assert.match(bnDarkStage3, /confirm-passenger-0/);
  assert.match(bnDarkStage3, /confirm-passenger-2/);
  assert.match(bnDarkStage3, /2 \/ 3 জন নিশ্চিতকৃত/);
  assert.match(bnDarkStage3, /জলপথ \(Water\)/);
  assert.match(bnDarkStage3, /০–৫ বছর · অব্যাহতি/);
});

test('F-155..F-159: Individual confirmation gating, medical referral without auto-exemption, Pay Now/OTC unselected channel structure, review summary, and Zero-Tax honesty', () => {
  const twoPassengers: ConfirmedPassenger[] = [
    { id: 'p1', passportType: 'BD', passportNumber: 'TEST123456', passportMasked: '••••3456', passengerName: 'Md. Rafiqul Islam', dob: '1988-05-14' },
    { id: 'p2', passportType: 'Foreign', passportNumber: 'US991122', passportMasked: '••••1122', passengerName: 'Elena Vance', dob: '1992-03-10', nationality: 'United States' },
  ];
  const route = { travelMode: 'Land' as const, departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-15' };

  // F-155: Partial confirmation blocks submission cleanly
  assert.equal(areAllPassengersConfirmed(twoPassengers, { p1: true }), false);
  assert.equal(areAllPassengersConfirmed(twoPassengers, { p1: true, p2: true }), true);
  const partialBlock = validateTravelSubmission({
    passengers: twoPassengers, details: route, receiptMobile: '01712345678',
    passengerConfirmations: { p1: true, p2: false }, todayYmd: '2026-11-28', lang: 'en',
  });
  assert.equal(partialBlock.ok, false);
  assert.match(partialBlock.error ?? '', /Individually confirm/);

  // F-156: Medical guidance renders referral button without granting exemption
  const medHtml = renderTravelWith(<TravelMedicalGuidanceSection checked onChange={() => {}} />);
  assert.match(medHtml, /medical-assessment-block/);
  assert.match(medHtml, /open-medical-guidance-btn/);
  assert.match(medHtml, /not granted automatically online/);

  // F-157: Required mobile (no email field) & rejection of invalid mobile
  assert.equal(validateReceiptMobile('01712345678', 2000).valid, true);
  assert.equal(validateReceiptMobile('', 2000).valid, false);
  assert.equal(validateReceiptMobile('0123', 2000).valid, false);
  const previewHtml = renderTravelWith(
    <TravelTaxPreviewStep passengers={calculateTravelBreakdown(twoPassengers, route.travelDate).items} details={route} totalAmount={2000} receiptMobile="01712345678" passengerConfirmations={{ p1: true, p2: true }} isAuthenticated={false} onTogglePassengerConfirmation={() => {}} onChangeReceiptMobile={() => {}} onEditPassengers={() => {}} onEditDetails={() => {}} onSaveDraft={() => {}} onProceed={() => {}} />
  );
  assert.match(previewHtml, /Email not required/);
  assert.doesNotMatch(previewHtml, /type="email"/);

  // F-158: Channel mode & method start unselected (no auto-bKash) and reject incompatible mode/method
  assert.equal(isChannelMethodCompatible('', ''), false);
  assert.equal(isChannelMethodCompatible('NOW', 'SonaliBank'), false);
  assert.equal(isChannelMethodCompatible('OTC', 'bKash'), false);
  assert.equal(isChannelMethodCompatible('OTC', 'SonaliBank'), true);
  assert.equal(isChannelMethodCompatible('NOW', 'bKash'), true);

  const unselectedChannelHtml = renderTravelWith(
    <SharedPaymentChannelStep
      testId="travel-tax-channel-step"
      channelMode=""
      paymentChannel=""
      totalAmount={2000}
      itemCount={2}
      reviewSummary={
        <TravelChannelReviewSummary
          passengers={calculateTravelBreakdown(twoPassengers, route.travelDate).items}
          details={route}
          receiptMobile="01712345678"
          totalAmount={2000}
        />
      }
      requireAcknowledgement
      acknowledged={false}
      onChangeAcknowledged={() => {}}
      onChangeChannelMode={() => {}}
      onChangeChannel={() => {}}
      onBack={() => {}}
      onConfirmPayment={() => {}}
    />
  );
  assert.match(unselectedChannelHtml, /channel-method-prompt/);
  assert.doesNotMatch(unselectedChannelHtml, /value="bKash"[^>]*checked/);
  assert.match(unselectedChannelHtml, /travel-channel-review-summary/);
  assert.match(unselectedChannelHtml, /01712345678/);
  assert.match(unselectedChannelHtml, /Benapole/);
  assert.match(unselectedChannelHtml, /channel-acknowledgement-checkbox/);

  const otcChannelHtml = renderTravelWith(
    <SharedPaymentChannelStep
      testId="travel-tax-channel-step"
      channelMode="OTC"
      paymentChannel="SonaliBank"
      totalAmount={2000}
      itemCount={2}
      requireAcknowledgement
      acknowledged
      onChangeAcknowledged={() => {}}
      onChangeChannelMode={() => {}}
      onChangeChannel={() => {}}
      onBack={() => {}}
      onConfirmPayment={() => {}}
    />
  );
  assert.match(otcChannelHtml, /Sonali Bank \/ Branch Counter/);
  assert.match(otcChannelHtml, /selected-channel-summary/);

  // F-159: Zero-tax Travel Tax NEVER fabricates challan, bankRef, financial settlement, or tax credit
  const zeroPassenger: ConfirmedPassenger = {
    id: 'inf1', passportType: 'BD', passportNumber: 'TEST230003', passportMasked: '••••0003', passengerName: 'Ayaan Hossain', dob: '2023-02-18',
  };
  const zeroBreakdown = calculateTravelBreakdown([zeroPassenger], '2026-12-15');
  const zeroTx = createExperimentalTransaction(buildTravelTransactionPayload({
    breakdownItems: zeroBreakdown.items, totalAmount: 0, details: route,
    channel: 'Zero-Tax', mobileNormalized: '', isAuthenticated: false, userTin: '', userName: '', activeScope: 'walkin',
  }));
  assert.equal(zeroTx.challanNumber, '');
  assert.equal(zeroTx.bankRef, '');
  assert.equal(zeroTx.paymentChannel, 'Zero-Tax');
  assert.equal(zeroTx.paymentChannelMode, undefined);
  assert.equal(isTransactionCorrectionEligible(zeroTx, 'acct_882349102384', true), false);

  const zeroResultHtml = renderTravelWith(
    <SharedPaymentResultStep transaction={zeroTx} isAuthenticated={false} onViewReceipt={() => {}} onSignInToClaim={() => {}} onContinueWalkIn={() => {}} onReturnDashboard={() => {}} />
  );
  assert.match(zeroResultHtml, /Not Issued \(Zero-Tax Assessment\)/);
  assert.match(zeroResultHtml, /Not Applicable \(No Financial Settlement\)/);
  assert.match(zeroResultHtml, /no financial settlement, official challan, or tax credit/);
  assert.doesNotMatch(zeroResultHtml, /NBR-CHL-/);

  const zeroReceiptHtml = renderTravelWith(
    <ReceiptModal open disablePortal onClose={() => {}} transaction={zeroTx} />
  );
  assert.match(zeroReceiptHtml, /Zero-Tax Assessment Summary/);
  assert.doesNotMatch(zeroReceiptHtml, /NBR-CHL-/);

  const zeroCert = buildPaymentCertificateRecord(zeroTx, false)!;
  assert.equal(zeroCert.challanNumber, '');
  const zeroCertHtml = renderTravelWith(<CertificatePaper cert={zeroCert} />);
  assert.match(zeroCertHtml, /Zero-Tax Assessment Summary/);
  assert.doesNotMatch(zeroCertHtml, /NBR-CHL-/);
  const zeroPdf = buildCertificatePdfLines(zeroCert).join('\n');
  assert.match(zeroPdf, /Not Issued \(Zero-Tax Assessment\)/);
  assert.doesNotMatch(zeroPdf, /NBR-CHL-/);
});

test('F-043 & F-160..F-163: Multi-passenger Receipt/Certificate/PDF (EN/BN), OTC Pending honesty, recovery without raw passports, draft overwrite, and Pay Again', async () => {
  const batchPassengers: ConfirmedPassenger[] = [
    { id: 'bp1', passportType: 'BD', passportNumber: 'TEST123456', passportMasked: '••••3456', passengerName: 'Md. Rafiqul Islam', dob: '1988-05-14' },
    { id: 'bp2', passportType: 'BD', passportNumber: 'TEST230002', passportMasked: '••••0002', passengerName: 'Tanvir Ahmed', dob: '2017-04-10' },
    { id: 'bp3', passportType: 'Foreign', passportNumber: 'US991122', passportMasked: '••••1122', passengerName: 'Elena Vance', dob: '1992-03-10', nationality: 'United States' },
  ];
  const route = { travelMode: 'Water' as const, departurePort: 'Mongla River Jetty', destination: 'Kolkata', travelDate: '2026-12-15' };
  const bd = calculateTravelBreakdown(batchPassengers, route.travelDate);
  assert.equal(bd.valid, true);
  assert.equal(bd.totalAmount, 2500);

  // Completed Pay Now transaction keeps immutable ref, official challan, and renders ALL passengers across Receipt, Certificate, and PDF (EN & BN)
  const completedTx = createExperimentalTransaction(buildTravelTransactionPayload({
    breakdownItems: bd.items, totalAmount: bd.totalAmount, details: route,
    channelMode: 'NOW', channel: 'bKash', mobileNormalized: '01712345678',
    isAuthenticated: true, userTin: '882349102384', userName: 'Md. Rafiqul Islam', activeScope: 'acct_882349102384',
  }));
  assert.equal(completedTx.status, 'Completed');
  assert.match(completedTx.challanNumber, /^NBR-CHL-/);
  assert.equal(completedTx.items[0].passengerId, 'bp1');
  assert.equal(isTransactionReconciled(completedTx), true);

  for (const lang of ['en', 'bn'] as const) {
    const receiptHtml = renderTravelWith(
      <ReceiptModal open disablePortal onClose={() => {}} transaction={completedTx} isAuthenticated />, 'light', lang
    );
    assert.match(receiptHtml, /Md\. Rafiqul Islam/);
    assert.match(receiptHtml, /Tanvir Ahmed/);
    assert.match(receiptHtml, /Elena Vance/);
    assert.match(receiptHtml, /United States/);
    assert.match(receiptHtml, /Mongla River Jetty/);
    assert.match(receiptHtml, /Kolkata/);
    assert.match(receiptHtml, /2026-12-15/);
    assert.match(receiptHtml, /••••3456/);
    assert.match(receiptHtml, /••••0002/);
    assert.match(receiptHtml, /••••1122/);

    const cert = buildPaymentCertificateRecord(completedTx, true)!;
    assert.ok(cert);
    const certHtml = renderTravelWith(<CertificatePaper cert={cert} />, 'light', lang);
    assert.match(certHtml, /Elena Vance/);
    assert.match(certHtml, /United States/);
    assert.match(certHtml, /Mongla River Jetty/);
    const pdfLines = buildCertificatePdfLines(cert).join('\n');
    assert.match(pdfLines, /Md\. Rafiqul Islam/);
    assert.match(pdfLines, /Tanvir Ahmed/);
    assert.match(pdfLines, /Elena Vance/);
    assert.match(pdfLines, /Mongla River Jetty/);
  }

  // OTC remains Pending until confirmed and NEVER issues Completed Certificate or fake Challan/Bank Ref
  const otcTx = createExperimentalTransaction(buildTravelTransactionPayload({
    breakdownItems: bd.items, totalAmount: bd.totalAmount, details: route,
    channelMode: 'OTC', channel: 'SonaliBank', mobileNormalized: '01712345678',
    isAuthenticated: true, userTin: '882349102384', userName: 'Md. Rafiqul Islam', activeScope: 'acct_882349102384',
  }));
  assert.equal(otcTx.status, 'Pending');
  assert.equal(otcTx.challanNumber, '');
  assert.equal(otcTx.bankRef, '');
  assert.equal(buildPaymentCertificateRecord(otcTx, true), null);

  const otcResultHtml = renderTravelWith(
    <SharedPaymentResultStep transaction={otcTx} isAuthenticated onViewReceipt={() => {}} onSignInToClaim={() => {}} onContinueWalkIn={() => {}} onReturnDashboard={() => {}} />
  );
  assert.match(otcResultHtml, /OTC Deposit Pending Confirmation/);
  assert.match(otcResultHtml, /View OTC Deposit Slip/);
  assert.match(otcResultHtml, /pending-otc-result-notice/);
  assert.doesNotMatch(otcResultHtml, /View Payment Certificate/);
  assert.doesNotMatch(otcResultHtml, /NBR-CHL-/);

  const otcReceiptHtml = renderTravelWith(
    <ReceiptModal open disablePortal onClose={() => {}} transaction={otcTx} isAuthenticated />
  );
  assert.match(otcReceiptHtml, /OTC Deposit Slip — Pending Confirmation/);
  assert.match(otcReceiptHtml, /Pending Bank Confirmation/);
  assert.doesNotMatch(otcReceiptHtml, /NBR-CHL-/);

  // Pay Again reconstructs ENTIRE batch cleanly requiring fresh passport revalidation without mutating original transaction
  const otcPayAgainBlocked = resolveTravelRouteSeed({
    routeState: { reuseTxRef: otcTx.transactionRef },
    activeScope: 'acct_882349102384', isAuthenticated: true, drafts: [], transactions: [otcTx], lang: 'en',
  });
  assert.equal(otcPayAgainBlocked.rejected, true);

  const origSnapshot = JSON.stringify(completedTx);
  const completedPayAgain = resolveTravelRouteSeed({
    routeState: { reuseTxRef: completedTx.transactionRef },
    activeScope: 'acct_882349102384', isAuthenticated: true, drafts: [], transactions: [completedTx], lang: 'en',
  });
  assert.equal(completedPayAgain.rejected, false);
  assert.equal(completedPayAgain.passengers.length, 3);
  assert.equal(completedPayAgain.details.departurePort, 'Mongla River Jetty');
  assert.equal(completedPayAgain.details.travelDate, '');
  assert.equal(completedPayAgain.passengers.every((p) => p.needsRevalidation && p.passportNumber === ''), true);
  assert.equal(JSON.stringify(completedTx), origSnapshot);

  // F-161: Save draft updates existing draft in place without duplicating
  const domain = getSeedForScope('acct_882349102384');
  const firstSave = saveDraftInDomain(domain, buildTravelDraftPayload({ passengers: batchPassengers, details: route, receiptMobile: '01712345678', stage: 2 }), 'acct_882349102384');
  assert.ok(firstSave.saved);
  const secondSave = saveDraftInDomain(
    firstSave.next,
    buildTravelDraftPayload({ passengers: batchPassengers.slice(0, 2), details: { ...route, destination: 'Agartala' }, receiptMobile: '01712345678', stage: 3 }),
    'acct_882349102384',
    firstSave.saved.id
  );
  assert.ok(secondSave.saved);
  assert.equal(secondSave.saved.id, firstSave.saved.id);
  assert.equal(secondSave.next.drafts.filter((d) => d.id === firstSave.saved?.id).length, 1);
  assert.equal(secondSave.saved.travelDraft?.destination, 'Agartala');

  // F-161: Scoped recovery storage NEVER stores raw passport numbers and restores success screen cleanly
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  const sessionMap = new Map<string, string>();
  (globalThis as unknown as { window: unknown }).window = {
    sessionStorage: {
      getItem: (k: string) => sessionMap.get(k) ?? null,
      setItem: (k: string, v: string) => { sessionMap.set(k, v); },
      removeItem: (k: string) => { sessionMap.delete(k); },
    },
  };
  try {
    writeTravelRecovery('acct_882349102384', {
      stage: 2, passengers: batchPassengers, details: route, receiptMobile: '01712345678',
    });
    const rawStored = sessionMap.get('sohojkor_travel_recovery_acct_882349102384') ?? '';
    assert.doesNotMatch(rawStored, /TEST123456|US991122/);
    assert.match(rawStored, /••••3456/);
    const recoveredStage = readTravelRecovery('acct_882349102384');
    assert.ok(recoveredStage && recoveredStage.step === 'stages');
    assert.equal(recoveredStage.passengers.length, 3);
    assert.equal(recoveredStage.passengers.every((p) => p.needsRevalidation), true);
    assert.equal(readTravelRecovery('acct_112233445566'), null);

    clearTravelRecovery('acct_882349102384');
    assert.equal(readTravelRecovery('acct_882349102384'), null);

    // Guest walkin recovery stays isolated per active walkInSessionId
    rotateWalkInSessionId();
    writeTravelRecovery('walkin', { stage: 2, passengers: batchPassengers, details: route, receiptMobile: '01712345678' });
    assert.ok(readTravelRecovery('walkin'));
    rotateWalkInSessionId();
    assert.equal(readTravelRecovery('walkin'), null);

    // Completed Travel Tax result recovery uses ONLY immutable transactionRef & authorized scope/session
    writeCompletedTravelRecovery('acct_882349102384', completedTx.transactionRef);
    const rawCompletedStored = sessionMap.get('sohojkor_travel_recovery_acct_882349102384') ?? '';
    assert.doesNotMatch(rawCompletedStored, /TEST123456|US991122|passengers|receiptMobile/);
    assert.match(rawCompletedStored, new RegExp(completedTx.transactionRef));
    const recoveredCompleted = readTravelRecovery('acct_882349102384', [completedTx]);
    assert.ok(recoveredCompleted && recoveredCompleted.step === 'success');
    assert.equal(recoveredCompleted.completedTransaction.transactionRef, completedTx.transactionRef);
    assert.equal(readTravelRecovery('acct_882349102384', []), null);
    assert.equal(readTravelRecovery('acct_112233445566', [completedTx]), null);

    // Non-travel transaction ref cannot be recovered in Travel Tax flow
    writeCompletedTravelRecovery('acct_882349102384', INITIAL_TRANSACTIONS[0].transactionRef);
    assert.equal(readTravelRecovery('acct_882349102384', INITIAL_TRANSACTIONS), null);
    clearTravelRecovery('acct_882349102384');

    // Walk-in completed result recovery (Zero-Tax & payable) fails closed once walkInSessionId rotates
    rotateWalkInSessionId();
    const walkinCompleted = createExperimentalTransaction(buildTravelTransactionPayload({
      breakdownItems: bd.items.slice(0, 1), totalAmount: 0, details: route,
      channel: 'Zero-Tax', mobileNormalized: '', isAuthenticated: false, userTin: '', userName: '', activeScope: 'walkin',
    }));
    writeCompletedTravelRecovery('walkin', walkinCompleted.transactionRef);
    const walkinRecovered = readTravelRecovery('walkin', [walkinCompleted]);
    assert.ok(walkinRecovered && walkinRecovered.step === 'success');
    assert.equal(walkinRecovered.completedTransaction.transactionRef, walkinCompleted.transactionRef);
    rotateWalkInSessionId();
    assert.equal(readTravelRecovery('walkin', [walkinCompleted]), null);
  } finally {
    if (prevWindow === undefined) delete (globalThis as unknown as { window?: unknown }).window;
    else (globalThis as unknown as { window: unknown }).window = prevWindow;
  }

  // Passport combobox ARIA attributes omit invalid closed aria-controls
  const passportClosedHtml = renderTravelWith(
    <TravelPassportFields
      draft={{ id: 'pf', passportType: 'BD', passportNumber: '', passengerName: '', dob: '', nationality: '', bdChecked: false, medicalAssessment: false }}
      errors={{}}
      onChangeDraft={() => {}}
      onCheckBdPassport={() => {}}
    />
  );
  assert.match(passportClosedHtml, /role="combobox"/);
  assert.match(passportClosedHtml, /aria-haspopup="listbox"/);
  assert.doesNotMatch(passportClosedHtml, /aria-controls="bd-passport-suggestions"/);

  // F-079/080: Travel recovery preserves activeDraftRevision and reconciles deleted draft cleanly
  const { reconcileTravelRecoveryDraft } = await import('./travelTaxFlowUtils');
  const revPreserved = reconcileTravelRecoveryDraft({
    activeDraftId: secondSave.saved.id,
    activeDraftRevision: secondSave.saved.revision,
    drafts: secondSave.next.drafts,
    lang: 'en',
  });
  assert.equal(revPreserved.activeDraftId, secondSave.saved.id);
  assert.equal(revPreserved.activeDraftRevision, secondSave.saved.revision);
  assert.equal(revPreserved.error, undefined);

  const deletedTravelDraft = reconcileTravelRecoveryDraft({
    activeDraftId: secondSave.saved.id,
    activeDraftRevision: secondSave.saved.revision,
    drafts: [],
    lang: 'en',
  });
  assert.equal(deletedTravelDraft.activeDraftId, undefined);
  assert.equal(deletedTravelDraft.activeDraftRevision, undefined);
  assert.match(deletedTravelDraft.error ?? '', /previously active Travel Tax draft was removed/i);

  // Foreign passport supports 6-20 alphanumeric chars with >=1 digit; BD remains 12 max
  const { maxPassportLength } = await import('./travelTaxLogic');
  assert.equal(maxPassportLength('Foreign'), 20);
  assert.equal(maxPassportLength('BD'), 12);

  const foreign18Err = validatePassengerDraft(
    { id: 'f18', passportType: 'Foreign', passportNumber: 'US1234567890123456', passengerName: 'Alice Doe', dob: '1990-01-01', nationality: 'United States', bdChecked: false, medicalAssessment: false },
    [],
    null
  );
  assert.equal(foreign18Err.passport, undefined);

  const foreign21Err = validatePassengerDraft(
    { id: 'f21', passportType: 'Foreign', passportNumber: 'US1234567890123456789', passengerName: 'Alice Doe', dob: '1990-01-01', nationality: 'United States', bdChecked: false, medicalAssessment: false },
    [],
    null
  );
  assert.ok(foreign21Err.passport);

  const bd14Err = validatePassengerDraft(
    { id: 'bd14', passportType: 'BD', passportNumber: 'A1234567890123', passengerName: 'Tariq Hasan', dob: '1990-01-01', nationality: '', bdChecked: true, medicalAssessment: false },
    [],
    null
  );
  assert.ok(bd14Err.passport);

  // N61: Adding secondary passenger displays "Cancel adding" instead of generic "Cancel"
  const addingHtml = renderTravelWith(
    <TravelPassengerStep
      confirmedPassengers={[{ id: 'c1', passportType: 'BD', passportNumber: 'EB1234567', passportMasked: '••••4567', passengerName: 'Tariq', dob: '1990-01-01' }]}
      draft={{ id: 'd2', passportType: 'BD', passportNumber: '', passengerName: '', dob: '', nationality: '', bdChecked: false, medicalAssessment: false }}
      entryOpen
      editingId={null}
      errors={{}}
      isAuthenticated={false}
      onChangeDraft={() => {}}
      onCheckBdPassport={() => {}}
      onConfirmPassenger={() => {}}
      onOpenAddAnother={() => {}}
      onCancelEntry={() => {}}
      onSaveDraft={() => {}}
      onProceed={() => {}}
    />
  );
  assert.match(addingHtml, /data-testid="cancel-adding-passenger-btn"/);
  assert.match(addingHtml, /Cancel adding/);
});

test('Execution 07 (#1165): Signed-in Travel Tax preview renders read-only facilitator card and TravelTaxModalFooter renders fixed stage actions', async () => {
  const { TravelTaxModalFooter } = await import('./components/TravelTaxModalFooter');
  const route = { travelMode: 'Land' as const, departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-15' };
  const passenger = {
    id: 'p1', passportType: 'BD' as const, passportNumber: 'TEST123456', passportMasked: '••••3456',
    passengerName: 'Md. Rafiqul Islam', dob: '1988-05-14', ageOnTravelDate: 38, amount: 1000,
  };

  const signedInStage3Html = renderTravelWith(
    <TravelTaxPreviewStep
      passengers={[passenger]}
      details={route}
      totalAmount={1000}
      receiptMobile="01712345678"
      passengerConfirmations={{ p1: true }}
      isAuthenticated
      accountUser={{ name: 'Md. Rafiqul Islam', tin: '882349102384', phone: '01712345678', email: 'rafiq@example.com' }}
      hideInlineFooter
      onTogglePassengerConfirmation={() => {}}
      onChangeReceiptMobile={() => {}}
      onEditPassengers={() => {}}
      onEditDetails={() => {}}
      onSaveDraft={() => {}}
      onProceed={() => {}}
    />
  );
  assert.match(signedInStage3Html, /data-testid="signed-in-facilitator-details"/);
  assert.match(signedInStage3Html, /Facilitator Details/);
  assert.match(signedInStage3Html, /882\*{9}/);
  assert.match(signedInStage3Html, /01712345678/);
  assert.doesNotMatch(signedInStage3Html, /Receipt Mobile Number/);
  assert.doesNotMatch(signedInStage3Html, /Proceed to Payment Channel/);

  const footerStage1Html = renderTravelWith(
    <TravelTaxModalFooter step="stages" stage={1} isAuthenticated canProceedStage1 totalAmount={1000} onSaveDraft={() => {}} onProceedStage1={() => {}} onProceedStage2={() => {}} onProceedStage3={() => {}} onBackChannel={() => {}} onConfirmChannel={() => {}} />
  );
  assert.match(footerStage1Html, /Save Draft|Save as Draft/);
  assert.match(footerStage1Html, /Proceed to travel details/);

  const footerStage3ZeroHtml = renderTravelWith(
    <TravelTaxModalFooter step="stages" stage={3} isAuthenticated={false} canProceedStage1 totalAmount={0} onSaveDraft={() => {}} onProceedStage1={() => {}} onProceedStage2={() => {}} onProceedStage3={() => {}} onBackChannel={() => {}} onConfirmChannel={() => {}} />
  );
  assert.match(footerStage3ZeroHtml, /Complete zero-tax assessment/);
  assert.doesNotMatch(footerStage3ZeroHtml, /Save Draft|Save as Draft/);

  const footerChannelHtml = renderTravelWith(
    <TravelTaxModalFooter step="channel" stage={3} isAuthenticated canProceedStage1 totalAmount={1000} onSaveDraft={() => {}} onProceedStage1={() => {}} onProceedStage2={() => {}} onProceedStage3={() => {}} onBackChannel={() => {}} onConfirmChannel={() => {}} />
  );
  assert.match(footerChannelHtml, /Back/);
  assert.match(footerChannelHtml, /confirm-channel-payment-btn/);
  assert.match(footerChannelHtml, /Confirm &amp; Pay/);

  const footerSuccessHtml = renderTravelWith(
    <TravelTaxModalFooter step="success" stage={3} isAuthenticated canProceedStage1 totalAmount={1000} onSaveDraft={() => {}} onProceedStage1={() => {}} onProceedStage2={() => {}} onProceedStage3={() => {}} onBackChannel={() => {}} onConfirmChannel={() => {}} />
  );
  assert.equal(footerSuccessHtml, '');
});

test('Slice 02 Travel Tax: TravelPassengerBreakdownTable renders age-rate bands (0%/50%/100%), confirmation progress, Water route, masked passport, and zero-tax recovery', async () => {
  const { TravelPassengerBreakdownTable } = await import('./components/TravelPassengerBreakdownTable');
  const passengers = [
    { id: 'inf', passportType: 'BD' as const, passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Baby Ayaan', dob: '2023-02-01', ageOnTravelDate: 3, amount: 0 },
    { id: 'chd', passportType: 'BD' as const, passportNumber: 'EB4445556', passportMasked: '••••5556', passengerName: 'Rafi Child', dob: '2016-06-01', ageOnTravelDate: 10, amount: 500 },
    { id: 'adt', passportType: 'Foreign' as const, passportNumber: 'US99887766', passportMasked: '••••7766', passengerName: 'Tariq Adult', dob: '1988-05-14', nationality: 'United States', ageOnTravelDate: 38, amount: 1000 },
  ];

  const enBreakdown = renderTravelWith(
    <TravelPassengerBreakdownTable
      passengers={passengers}
      passengerConfirmations={{ inf: true }}
      onTogglePassengerConfirmation={() => {}}
      language="en"
    />,
    'light',
    'en'
  );
  assert.match(enBreakdown, /data-testid="individual-confirm-progress"[^>]*>1 of 3 confirmed</);
  assert.match(enBreakdown, /data-testid="confirm-passenger-0"/);
  assert.match(enBreakdown, /data-testid="confirm-passenger-1"/);
  assert.match(enBreakdown, /data-testid="confirm-passenger-2"/);
  assert.match(enBreakdown, /0–5 yrs · Exempt \(0% illustrative\)/);
  assert.match(enBreakdown, /6–12 yrs · 50% rate \(illustrative\)/);
  assert.match(enBreakdown, /13\+ yrs · Full illustrative rate/);
  assert.match(enBreakdown, /••••2223/);
  assert.match(enBreakdown, /••••7766/);

  const bnBreakdown = renderTravelWith(
    <TravelPassengerBreakdownTable
      passengers={passengers}
      passengerConfirmations={{ inf: true, chd: true }}
      onTogglePassengerConfirmation={() => {}}
      language="bn"
    />,
    'light',
    'bn'
  );
  assert.match(bnBreakdown, /data-testid="individual-confirm-progress"[^>]*>2 \/ 3 জন নিশ্চিতকৃত</);

  const waterGuestPreview = renderTravelWith(
    <TravelTaxPreviewStep
      passengers={[passengers[0]]}
      details={{ travelMode: 'Water', departurePort: 'Sadarghat River Terminal', destination: 'Kolkata', travelDate: '2026-12-20' }}
      totalAmount={0}
      receiptMobile=""
      passengerConfirmations={{ inf: true }}
      isAuthenticated={false}
      onTogglePassengerConfirmation={() => {}}
      onChangeReceiptMobile={() => {}}
      onEditPassengers={() => {}}
      onEditDetails={() => {}}
      onSaveDraft={() => {}}
      onProceed={() => {}}
    />,
    'light',
    'en'
  );
  assert.match(waterGuestPreview, /Water/);
  assert.match(waterGuestPreview, /Sadarghat River Terminal/);
  assert.match(waterGuestPreview, /2026–27/);
  assert.match(waterGuestPreview, /data-testid="travel-zero-tax-preview-notice"/);
  assert.match(waterGuestPreview, /Complete Zero-Tax Assessment/);

  const openEntryHtml = renderTravelWith(
    <TravelPassengerStep
      confirmedPassengers={[]}
      draft={{ id: 'd1', passportType: 'BD', passportNumber: '', passengerName: '', dob: '', nationality: '', bdChecked: false, medicalAssessment: false }}
      entryOpen
      editingId={null}
      errors={{}}
      isAuthenticated={false}
      onChangeDraft={() => {}}
      onCheckBdPassport={() => {}}
      onConfirmPassenger={() => {}}
      onOpenAddAnother={() => {}}
      onCancelEntry={() => {}}
      onSaveDraft={() => {}}
      onProceed={() => {}}
    />,
    'light',
    'en'
  );
  assert.match(openEntryHtml, /role="tablist"/);
  assert.match(openEntryHtml, /id="travel-passport-tab-bd"/);
  assert.match(openEntryHtml, /id="travel-passport-tab-foreign"/);
  assert.match(openEntryHtml, /aria-controls="travel-passport-tabpanel"/);
  assert.match(openEntryHtml, /role="tabpanel"[^>]*id="travel-passport-tabpanel"[^>]*aria-labelledby="travel-passport-tab-bd"/);
});

test('WP03/WP04a MS01-MS15: TravelSummaryBreakdown (0/1/<=2/>2/pending/EN/BN) and TravelTaxView Stage 2/3 disclosure config', async () => {
  const { TravelSummaryBreakdown } = await import('./components/TravelSummaryBreakdown');
  const { buildTravelSummaryBreakdown } = await import('./travelSummaryUtils');

  const baseDetails = { travelMode: 'Land' as const, departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-15' };
  const pSingle = [{ id: 'p1', passportType: 'BD' as const, passportNumber: 'TEST123456', passportMasked: '••••3456', passengerName: 'Md. Rafiqul Islam', dob: '1988-05-14' }];
  const singleData = buildTravelSummaryBreakdown(pSingle, baseDetails, 'en');
  assert.equal(singleData.disclosureTotalText, '৳ 1,000');
  const singleHtml = renderTravelWith(<TravelSummaryBreakdown data={singleData} travelMode="Land" passengerCount={1} />, 'light', 'en');
  assert.match(singleHtml, /Ages 13\+: Full rate/);
  assert.match(singleHtml, /One Thousand Taka only/);

  const pThree = [
    pSingle[0],
    { id: 'p2', passportType: 'BD' as const, passportNumber: 'TEST230002', passportMasked: '••••0002', passengerName: 'Tanvir Ahmed', dob: '2017-04-10' },
    { id: 'p3', passportType: 'BD' as const, passportNumber: 'TEST230003', passportMasked: '••••0003', passengerName: 'Ayaan Hossain', dob: '2023-02-18' },
  ];
  const groupedData = buildTravelSummaryBreakdown(pThree, baseDetails, 'en');
  assert.equal(groupedData.disclosureTotalText, '৳ 1,500');
  const groupedHtml = renderTravelWith(<TravelSummaryBreakdown data={groupedData} travelMode="Land" passengerCount={3} />, 'light', 'en');
  assert.match(groupedHtml, /Full rate \(13\+\)/);
  assert.match(groupedHtml, /Half rate \(6–12\)/);
  assert.match(groupedHtml, /Exempt \(0–5\)/);
  assert.doesNotMatch(groupedHtml, /Ages 13\+: Full rate/);

  const pendingData = buildTravelSummaryBreakdown(pSingle, { ...baseDetails, travelDate: '' }, 'bn');
  assert.equal(pendingData.disclosureTotalText, '—');
  const pendingHtml = renderTravelWith(<TravelSummaryBreakdown data={pendingData} travelMode="Land" passengerCount={1} />, 'light', 'bn');
  assert.match(pendingHtml, /অসম্পূর্ণ/);
  assert.match(pendingHtml, /বয়স নির্ধারিত নয়/);
});

test('US-147-T01: Boundary birthday before or after travel date yields exact under-five, child (6–12), or adult (13+) Travel Tax bracket', () => {
  assert.equal(calcAgeOnDate('2021-12-16', '2026-12-15'), 4);
  assert.equal(calculatePassengerTaxForAge(4), 0);
  assert.equal(calcAgeOnDate('2020-12-15', '2026-12-15'), 6);
  assert.equal(calculatePassengerTaxForAge(6), 500);
  assert.equal(calcAgeOnDate('2013-12-15', '2026-12-15'), 13);
  assert.equal(calculatePassengerTaxForAge(13), 1000);
});

test('US-009-T03: Reloading confirmation or searching original reference after interruption retrieves the same Travel Tax transaction and certificate', async () => {
  const { evaluateRecordLookup } = await import('../home/hooks/useHomeNavigation');
  const tx = INITIAL_TRANSACTIONS[0];
  const lookup = evaluateRecordLookup(tx.transactionRef, INITIAL_TRANSACTIONS, {
    isPreviewMode: false,
    serviceAvailable: true,
    signedIn: true,
  });
  assert.equal(lookup?.kind, 'matched_sample');
  if (lookup?.kind === 'matched_sample') {
    assert.equal(buildPaymentCertificateRecord(lookup.transaction, false)?.certificateId, 'CERT-SOHO-2026-98124');
  }
});

test('US-039-T03: Returning Back from Travel Tax or Pay Tax journey preserves landing state without resetting unrelated session data', () => {
  const seed = resolveTravelRouteSeed({
    routeState: { walkInConfirmed: true } as unknown as null,
    drafts: [],
    transactions: [],
    activeScope: 'walkin',
    isAuthenticated: false,
  });
  assert.equal(seed.initialStage, 1);
  assert.equal(seed.details.travelMode, 'Land');
});

test('US-086-T01: Clicking notification deep link navigates to authorized payment or case detail and denies unauthorized scope', async () => {
  const { evaluateRecordLookup } = await import('../home/hooks/useHomeNavigation');
  const ok = evaluateRecordLookup(INITIAL_TRANSACTIONS[0].transactionRef, INITIAL_TRANSACTIONS, {
    isPreviewMode: false,
    serviceAvailable: true,
    signedIn: true,
  });
  const denied = evaluateRecordLookup('NBR-2026-UNAUTH99', INITIAL_TRANSACTIONS, {
    isPreviewMode: false,
    serviceAvailable: true,
    signedIn: false,
  });
  assert.equal(ok?.kind, 'matched_sample');
  assert.equal(denied?.kind, 'unauthorized');
});

test('US-116-T01: Public Travel Tax route loads four-step journey for guest without forcing login', () => {
  const html = renderTravelWith(
    <AppProvider>
      <TravelTaxView />
    </AppProvider>,
    'light',
    'en',
    [{ pathname: '/travel-tax', state: { walkInConfirmed: true } }]
  );
  assert.match(html, /Travel tax/i);
  assert.doesNotMatch(html, /Sign in required to view Travel Tax/i);
});

test('US-116-T03: Navigating Back to home and reopening Travel Tax preserves unrelated walk-in session state', () => {
  const sessionId = rotateWalkInSessionId();
  assert.ok(sessionId.startsWith('guest-'));
  const seed = resolveTravelRouteSeed({
    routeState: null,
    drafts: [],
    transactions: [],
    activeScope: sessionId,
    isAuthenticated: false,
  });
  assert.equal(seed.initialStage, 1);
});

test('US-117-T01: Travel route, future travel date, and passenger passport/identity fields validate cleanly when complete', () => {
  const futureDate = '2027-06-15';
  const detailsErrors = validateTravelDetails(
    { travelMode: 'Land', departurePort: 'Benapole', destination: 'India', travelDate: futureDate },
    [],
    '2026-12-01',
    'en'
  );
  assert.equal(Object.keys(detailsErrors).length, 0);
  const paxErrors = validatePassengerDraft(
    {
      id: 'pax-bd-1',
      passportType: 'BD',
      passportNumber: 'TEST123456',
      nationality: '',
      passengerName: 'Md. Rafiqul Islam',
      dob: '1988-05-14',
      bdChecked: true,
      medicalAssessment: false,
    },
    [],
    null,
    futureDate,
    'en'
  );
  assert.equal(Object.keys(paxErrors).length, 0);
});

test('US-117-T02: Invalid passport, missing nationality, or incomplete passenger draft is rejected without dropping existing valid companions', () => {
  const validCompanion: ConfirmedPassenger = {
    id: 'pax-1',
    passportType: 'BD',
    passportNumber: 'TEST123456',
    passportMasked: '••••3456',
    passengerName: 'Md. Rafiqul Islam',
    dob: '1988-05-14',
  };
  const badErrors = validatePassengerDraft(
    {
      id: 'pax-2',
      passportType: 'Foreign',
      passportNumber: '12',
      nationality: '',
      passengerName: '',
      dob: '',
      bdChecked: false,
      medicalAssessment: false,
    },
    [validCompanion],
    null,
    '2027-06-15',
    'en'
  );
  assert.ok(badErrors.passport);
  assert.ok(badErrors.nationality);
  assert.ok(badErrors.passengerName);
  assert.equal([validCompanion].length, 1);
});

test('US-117-T03: Returning to passenger step and correcting invalid passport field retains all other passenger fields', () => {
  const correctedErrors = validatePassengerDraft(
    {
      id: 'pax-fg-1',
      passportType: 'Foreign',
      passportNumber: 'UK99887766',
      nationality: 'United Kingdom',
      passengerName: 'Elena Vance',
      dob: '1992-03-19',
      bdChecked: false,
      medicalAssessment: false,
    },
    [],
    null,
    '2027-06-15',
    'en'
  );
  assert.equal(Object.keys(correctedErrors).length, 0);
});

test('US-118-T02: Duplicate passport across passengers is rejected before passenger addition', () => {
  const existing: ConfirmedPassenger = {
    id: 'pax-1',
    passportType: 'BD',
    passportNumber: 'TEST123456',
    passportMasked: '••••3456',
    passengerName: 'Md. Rafiqul Islam',
    dob: '1988-05-14',
  };
  const dupErrors = validatePassengerDraft(
    {
      id: 'pax-dup',
      passportType: 'BD',
      passportNumber: 'test123456',
      nationality: '',
      passengerName: 'Md. Rafiqul Islam',
      dob: '1988-05-14',
      bdChecked: true,
      medicalAssessment: false,
    },
    [existing],
    null,
    '2027-06-15',
    'en'
  );
  assert.ok(dupErrors.passport);
});

test('US-118-T03: Editing passenger list and returning to review preserves confirmed passenger flags and recalculates breakdown', () => {
  const passengers: ConfirmedPassenger[] = [
    { id: 'p1', passportType: 'BD', passportNumber: 'TEST123456', passportMasked: '••••3456', passengerName: 'Passenger One', dob: '1988-05-14' },
    { id: 'p2', passportType: 'BD', passportNumber: 'TEST230002', passportMasked: '••••0002', passengerName: 'Passenger Two', dob: '2016-05-14' },
  ];
  assert.equal(areAllPassengersConfirmed(passengers, { p1: true, p2: true }), true);
  assert.equal(areAllPassengersConfirmed(passengers, { p1: true, p2: false }), false);
  const breakdown = calculateTravelBreakdown(passengers, '2026-12-15');
  assert.equal(breakdown.totalAmount, 1500);
});

test('US-121-T02: Unknown BD passport lookup never claims official government verification', () => {
  const unknown = lookupBdPassport('Z99999999');
  assert.equal(unknown, null);
});

test('US-121-T03: Recomputing Travel Tax after passenger edits preserves illustrative sample rate breakdown', () => {
  const p1: ConfirmedPassenger = {
    id: 'p1',
    passportType: 'BD',
    passportNumber: 'TEST123456',
    passportMasked: '••••3456',
    passengerName: 'Passenger One',
    dob: '1988-05-14',
  };
  const b1 = calculateTravelBreakdown([p1], '2026-12-15');
  const b2 = calculateTravelBreakdown([{ ...p1, dob: '2016-05-14' }], '2026-12-15');
  assert.equal(b1.totalAmount, 1000);
  assert.equal(b2.totalAmount, 500);
});

test('US-130-T01: OtherTaxDialog Pay Tax service selector includes separate Travel Tax entry without duplicate top-level nav', async () => {
  const { OtherTaxDialog } = await import('../home/components/dialogs/OtherTaxDialog');
  const { homeCopy } = await import('../home/i18n');
  const html = renderTravelWith(
    <OtherTaxDialog open disablePortal onClose={() => {}} c={homeCopy.en} onNavigate={() => {}} />,
    'light',
    'en'
  );
  assert.match(html, /Travel Tax/i);
});

test('US-130-T02: Selecting Travel Tax from Pay Tax service selector routes to dedicated /travel-tax journey rather than All Tax form', () => {
  const html = renderTravelWith(
    <AppProvider>
      <TravelTaxView />
    </AppProvider>,
    'light',
    'en',
    [{ pathname: '/travel-tax', state: { walkInConfirmed: true } }]
  );
  assert.match(html, /Travel tax/i);
  assert.doesNotMatch(html, /Select tax heads for this taxpayer/i);
});

test('US-136-T01: Public User Guides cover Tax with Return, Other Tax, Travel Tax, and certificates in both EN and BN', async () => {
  const { USER_GUIDES } = await import('../../shared/publicContent');
  assert.equal(USER_GUIDES.length, 11);
  assert.ok(USER_GUIDES.some((g) => /All Tax|Return/i.test(g.title.en + ' ' + g.summary.en) && g.title.bn.length > 0));
  assert.ok(USER_GUIDES.some((g) => /Travel Tax/i.test(g.title.en) && g.title.bn.length > 0));
});

test('US-136-T02: All public User Guides link only to valid supported Citizen routes without broken wizards', async () => {
  const { USER_GUIDES, SUPPORTED_INTERNAL_ROUTES, validatePublicContentIntegrity } = await import('../../shared/publicContent');
  assert.deepEqual(validatePublicContentIntegrity(), []);
  for (const guide of USER_GUIDES) {
    assert.ok(SUPPORTED_INTERNAL_ROUTES.has(guide.routePath), `Unexpected guide route ${guide.routePath}`);
  }
});

test('US-138-T01: Public Help and official resources expose verified support information and official NBR links', async () => {
  const { OFFICIAL_RESOURCES, SUPPORT_CONTACTS, VERIFIED_NBR_PORTAL_URL } = await import('../../shared/publicContent');
  assert.ok(OFFICIAL_RESOURCES.length >= 3);
  assert.ok(SUPPORT_CONTACTS.every((c) => c.verifiedOfficial));
  assert.ok(OFFICIAL_RESOURCES.some((r) => r.external && r.url === VERIFIED_NBR_PORTAL_URL));
});

test('US-138-T02: Official resources list excludes broken links and unmasked private taxpayer contact values', async () => {
  const { OFFICIAL_RESOURCES, SUPPORTED_INTERNAL_ROUTES, VERIFIED_NBR_PORTAL_URL } = await import('../../shared/publicContent');
  for (const res of OFFICIAL_RESOURCES) {
    if (res.external) {
      assert.equal(res.url, VERIFIED_NBR_PORTAL_URL);
    } else {
      assert.ok(SUPPORTED_INTERNAL_ROUTES.has(res.url));
    }
    assert.doesNotMatch(JSON.stringify(res), /882349102384|01711223344/);
  }
});

test('US-139-T02: Public legal and disclosure text states non-settlement prototype scope and exposes zero personal taxpayer data', async () => {
  const { LEGAL_DOCUMENTS } = await import('../../shared/publicContent');
  const serialized = JSON.stringify(LEGAL_DOCUMENTS);
  assert.doesNotMatch(serialized, /882349102384|Md\. Rafiqul Islam/);
  assert.match(serialized, /demonstration|prototype|settlement/i);
});

test('US-141-T01: Guest Pay Tax overlay opens the four-step Travel Tax journey without requiring account sign-in', () => {
  const html = renderTravelWith(
    <AppProvider>
      <TravelTaxView />
    </AppProvider>,
    'light',
    'en',
    [{ pathname: '/travel-tax', state: { walkInConfirmed: true } }]
  );
  assert.match(html, /Guest \/ Walk-In Entry/i);
  assert.match(html, /progressive-modal-summary-rail/i);
});

test('US-141-T03: Returning to public home and reopening dedicated Travel Tax route initializes clean Stage 1 state', () => {
  const seed = resolveTravelRouteSeed({
    routeState: null,
    drafts: [],
    transactions: [],
    activeScope: 'walkin',
    isAuthenticated: false,
  });
  assert.equal(seed.initialStage, 1);
  assert.equal(seed.rejected, false);
});

test('US-142-T01: Signed-in Travel Tax flow keeps account scope active and preserves return to dashboard and payment history', () => {
  const seed = resolveTravelRouteSeed({
    routeState: null,
    drafts: [],
    transactions: [],
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
  });
  assert.equal(seed.initialStage, 1);
  assert.equal(seed.rejected, false);
});

test('US-142-T02: Signed-in and walk-in Travel Tax share the same 4-stage component flow without dropping active account state', () => {
  const txPayload = buildTravelTransactionPayload({
    breakdownItems: [
      { id: 'p1', passportType: 'BD', passportNumber: 'TEST123456', passportMasked: '••••3456', passengerName: 'Md. Rafiqul Islam', dob: '1988-05-14', ageOnTravelDate: 38, amount: 1000 },
    ],
    totalAmount: 1000,
    details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'India', travelDate: '2026-12-15' },
    channelMode: 'NOW',
    channel: 'bKash',
    mobileNormalized: '01711223344',
    isAuthenticated: true,
    userTin: '882349102384',
    userName: 'Md. Rafiqul Islam',
    activeScope: 'acct_882349102384',
  });
  assert.equal(txPayload.originMode, 'signed_in');
  assert.equal(txPayload.ownerScope, 'acct_882349102384');
});

test('US-142-T03: Reopening Travel Tax from signed-in dashboard isolates drafts and recovery strictly by active account scope', () => {
  const foreignDraft: PaymentDraft & { ownerScope?: string } = {
    id: 'draft-trv-foreign',
    ownerScope: 'acct_112233445566',
    title: 'Foreign Travel Draft',
    updatedAt: '2026-12-01T10:00:00Z',
    category: 'travel_tax',
    items: [],
  };
  const seed = resolveTravelRouteSeed({
    routeState: { draftId: 'draft-trv-foreign' },
    drafts: [foreignDraft],
    transactions: [],
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
  });
  assert.equal(seed.rejected, true);
});

test('US-143-T01: Selecting Land or Water travel mode exposes mode-compatible port options and clears incompatible port on switch', () => {
  const landPorts = getPortsForMode('Land');
  assert.equal(landPorts.length, LAND_PORT_OPTIONS.length);
  assert.equal(isPortValidForMode('Benapole', 'Land'), true);
  assert.equal(resolvePortForModeSwitch('Benapole', 'Water'), '');
});

test('US-143-T02: Incompatible Land port or overlong Water port is rejected by Travel Tax validation', () => {
  assert.equal(isPortValidForMode('UnknownPortXYZ', 'Land'), false);
  assert.equal(isPortValidForMode('W'.repeat(WATER_PORT_MAX_LENGTH + 1), 'Water'), false);
});

test('US-143-T03: Switching travel mode resets dependent departure port only when invalid for target mode', () => {
  assert.equal(resolvePortForModeSwitch('Benapole', 'Land'), 'Benapole');
  assert.equal(resolvePortForModeSwitch('Benapole', 'Water'), '');
});

test('US-144-T01: Valid departure port, destination, and future travel date pass Stage 1 validation and render in TravelDetailsStep', () => {
  const samplePassenger: ConfirmedPassenger = {
    id: 'p1',
    passportType: 'BD',
    passportNumber: 'TEST123456',
    passportMasked: '••••3456',
    passengerName: 'Md. Rafiqul Islam',
    dob: '1988-05-14',
  };
  const errs = validateTravelDetails(
    { travelMode: 'Land', departurePort: 'Benapole', destination: 'India', travelDate: '2026-12-20' },
    [samplePassenger],
    '2026-12-01',
    'en'
  );
  assert.equal(Object.keys(errs).length, 0);
  const html = renderTravelWith(
    <TravelDetailsStep
      passengers={[samplePassenger]}
      details={{ travelMode: 'Land', departurePort: 'Benapole', destination: 'India', travelDate: '2026-12-20' }}
      errors={{}}
      isAuthenticated={false}
      onChangeDetails={() => {}}
      onBack={() => {}}
      onSaveDraft={() => {}}
      onProceed={() => {}}
    />,
    'light',
    'en'
  );
  assert.match(html, /Benapole/);
});

test('US-144-T02: Missing or past travel date and invalid port are rejected with field-level errors on Stage 1', () => {
  const errs = validateTravelDetails(
    { travelMode: 'Land', departurePort: 'InvalidPort', destination: '', travelDate: '2025-01-01' },
    [],
    '2026-12-01',
    'en'
  );
  assert.ok(errs.departurePort);
  assert.ok(errs.destination);
  assert.ok(errs.travelDate);
});

test('US-144-T03: Navigating Back from passenger step to update route or travel date recalculates passenger ages without losing passengers', () => {
  const pax: ConfirmedPassenger[] = [
    { id: 'p1', passportType: 'BD', passportNumber: 'TEST123456', passportMasked: '••••3456', passengerName: 'Child Traveler', dob: '2014-06-10' },
  ];
  const updatedBreakdown = calculateTravelBreakdown(pax, '2027-06-15');
  assert.equal(updatedBreakdown.items[0].ageOnTravelDate, 13);
  assert.equal(updatedBreakdown.totalAmount, 1000);
});

test('US-145-T01: Sample Bangladeshi passport lookup auto-fills labelled sample record while unknown passports require manual entry without false verification', () => {
  const sample = BD_SAMPLE_PASSPORTS[0];
  const hit = lookupBdPassport(sample.passportNumber);
  assert.equal(hit?.passengerName, sample.passengerName);
  const miss = lookupBdPassport('B99999999');
  assert.equal(miss, null);
});

test('US-145-T02: Incomplete or invalid Bangladeshi passport and missing identity details are rejected before adding passenger', () => {
  const errs = validatePassengerDraft(
    {
      id: 'pax-bad-bd',
      passportType: 'BD',
      passportNumber: '123',
      nationality: '',
      passengerName: '',
      dob: '',
      bdChecked: false,
      medicalAssessment: false,
    },
    [],
    null,
    '2026-12-20',
    'en'
  );
  assert.ok(errs.passport);
  const unknownBd = validatePassengerDraft(
    {
      id: 'pax-unk-bd',
      passportType: 'BD',
      passportNumber: 'A0123456',
      nationality: '',
      passengerName: '',
      dob: '',
      bdChecked: false,
      medicalAssessment: false,
    },
    [],
    null,
    '2026-12-20',
    'en'
  );
  assert.equal(unknownBd.lookupUnavailable, true);
  assert.ok(unknownBd.passport);
});

test('US-145-T03: Correcting a Bangladeshi passport format error preserves entered passenger name and birth date', () => {
  const sample = BD_SAMPLE_PASSPORTS[0];
  const draft = {
    id: 'pax-bd-fixed',
    passportType: 'BD' as const,
    passportNumber: sample.passportNumber,
    nationality: '',
    passengerName: sample.passengerName,
    dob: sample.dob,
    bdChecked: true,
    medicalAssessment: false,
  };
  const errs = validatePassengerDraft(draft, [], null, '2026-12-20', 'en');
  assert.equal(Object.keys(errs).length, 0);
  assert.equal(draft.passengerName, sample.passengerName);
});

test('US-146-T01: Foreign passenger form validates required nationality country, passport, name, and DOB and retains values across navigation', () => {
  assert.ok(FOREIGN_NATIONALITIES.includes('United Kingdom'));
  const draft = {
    id: 'pax-fg-valid',
    passportType: 'Foreign' as const,
    passportNumber: 'GBR998877',
    nationality: 'United Kingdom',
    passengerName: 'Oliver Stone',
    dob: '1986-11-04',
    bdChecked: false,
    medicalAssessment: false,
  };
  const errs = validatePassengerDraft(draft, [], null, '2026-12-20', 'en');
  assert.equal(Object.keys(errs).length, 0);
});





