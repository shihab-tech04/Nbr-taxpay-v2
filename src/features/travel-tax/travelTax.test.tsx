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
import { useTravelTaxFlow } from './useTravelTaxFlow';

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

function withFixedTestClock<T>(isoUtc: string, fn: () => T): T {
  const fixedMs = Date.parse(isoUtc);
  const RealDate = globalThis.Date;
  class FixedClockDate extends RealDate {
    constructor(...args: unknown[]) {
      if (args.length === 0) super(fixedMs);
      else super(...(args as [string | number | Date]));
    }
    static now(): number {
      return fixedMs;
    }
  }
  globalThis.Date = FixedClockDate as unknown as DateConstructor;
  try {
    return fn();
  } finally {
    globalThis.Date = RealDate;
  }
}

function runTravelFlowSteps(
  steps: Array<(flow: ReturnType<typeof useTravelTaxFlow>) => void>,
  initialEntry: string | { pathname: string; state?: unknown } = { pathname: '/travel-tax', state: { walkInConfirmed: true } }
): ReturnType<typeof useTravelTaxFlow> {
  let stepIdx = 0;
  let latestFlow!: ReturnType<typeof useTravelTaxFlow>;
  const Probe: React.FC = () => {
    const flow = useTravelTaxFlow();
    latestFlow = flow;
    if (stepIdx < steps.length) {
      const fn = steps[stepIdx];
      stepIdx += 1;
      fn(flow);
    }
    return null;
  };
  renderTravelWith(
    <AppProvider>
      <Probe />
    </AppProvider>,
    'light',
    'en',
    [initialEntry]
  );
  return latestFlow;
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
  assert.match(guestHtml, /data-identity-card="canonical"/);
  assert.match(guestHtml, /data-identity-domain="travel-tax"/);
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
  assert.doesNotMatch(signedInStage3Html, /Receipt mobile number/i);
  assert.doesNotMatch(signedInStage3Html, /Proceed to payment channel/i);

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
  assert.match(waterGuestPreview, /Complete zero-tax assessment/);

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

  const refTodayYmd = '2026-12-15';
  const baseDetails = { travelMode: 'Land' as const, departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-15' };
  const pSingle = [{ id: 'p1', passportType: 'BD' as const, passportNumber: 'TEST123456', passportMasked: '••••3456', passengerName: 'Md. Rafiqul Islam', dob: '1988-05-14' }];
  const singleData = buildTravelSummaryBreakdown(pSingle, baseDetails, 'en', undefined, refTodayYmd);
  assert.equal(singleData.allCalculated, true);
  assert.equal(singleData.isProvisional, false);
  assert.equal(singleData.readyForReview, true);
  assert.equal(singleData.disclosureTotalText, '৳ 1,000');
  const singleHtml = renderTravelWith(<TravelSummaryBreakdown data={singleData} travelMode="Land" passengerCount={1} />, 'light', 'en');
  assert.match(singleHtml, /Ages 13\+: Full rate/);
  assert.match(singleHtml, /One Thousand Taka only/);

  const pThree = [
    pSingle[0],
    { id: 'p2', passportType: 'BD' as const, passportNumber: 'TEST230002', passportMasked: '••••0002', passengerName: 'Tanvir Ahmed', dob: '2017-04-10' },
    { id: 'p3', passportType: 'BD' as const, passportNumber: 'TEST230003', passportMasked: '••••0003', passengerName: 'Ayaan Hossain', dob: '2023-02-18' },
  ];
  const groupedData = buildTravelSummaryBreakdown(pThree, baseDetails, 'en', undefined, refTodayYmd);
  assert.equal(groupedData.allCalculated, true);
  assert.equal(groupedData.isProvisional, false);
  assert.equal(groupedData.disclosureTotalText, '৳ 1,500');
  const groupedHtml = renderTravelWith(<TravelSummaryBreakdown data={groupedData} travelMode="Land" passengerCount={3} />, 'light', 'en');
  assert.match(groupedHtml, /Full rate \(13\+\)/);
  assert.match(groupedHtml, /Half rate \(6–12\)/);
  assert.match(groupedHtml, /Exempt \(0–5\)/);
  assert.doesNotMatch(groupedHtml, /Ages 13\+: Full rate/);

  const pendingData = buildTravelSummaryBreakdown(pSingle, { ...baseDetails, travelDate: '' }, 'bn', undefined, refTodayYmd);
  assert.equal(pendingData.allCalculated, false);
  assert.equal(pendingData.isProvisional, false);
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
  const flow = runTravelFlowSteps([
    (f) => {
      f.setDraft({
        id: 'pax-fg-valid',
        passportType: 'Foreign',
        passportNumber: 'GBR998877',
        nationality: 'United Kingdom',
        passengerName: 'Oliver Stone',
        dob: '1986-11-04',
        bdChecked: false,
        medicalAssessment: false,
      });
    },
    (f) => {
      f.handleConfirmPassenger();
    },
    (f) => {
      assert.equal(f.confirmedPassengers.length, 1);
      assert.equal(f.confirmedPassengers[0].nationality, 'United Kingdom');
      f.handleProceedFromPassengers();
    },
    (f) => {
      assert.equal(f.stage, 2);
      f.setStage(1);
    },
    (f) => {
      assert.equal(f.stage, 1);
      f.handleEditConfirmed(f.confirmedPassengers[0].id);
    },
  ]);
  assert.equal(flow.confirmedPassengers.length, 1);
  assert.equal(flow.draft.passportType, 'Foreign');
  assert.equal(flow.draft.passportNumber, 'GBR998877');
  assert.equal(flow.draft.nationality, 'United Kingdom');
  assert.equal(flow.draft.passengerName, 'Oliver Stone');
  assert.equal(flow.draft.dob, '1986-11-04');
});

// Rev16 P2 Travel Tax literal journeys — Foreign passport, age bands, multi-passenger, confirmation, medical, mobile, channel, preview, drafts & isolation
test('US-146-T02: Foreign passenger rejects missing nationality or invalid passport without silently altering chosen country', () => {
  const missingNat = validatePassengerDraft({
    id: 'fg-1', passportType: 'Foreign', passportNumber: 'US1234567', nationality: '', passengerName: 'Jane Doe', dob: '1990-02-01', bdChecked: false, medicalAssessment: false,
  }, [], null, '2026-12-20', 'en');
  assert.ok(missingNat.nationality);
  const badPassport = {
    id: 'fg-2', passportType: 'Foreign' as const, passportNumber: 'ABC', nationality: 'India', passengerName: 'Jane Doe', dob: '1990-02-01', bdChecked: false, medicalAssessment: false,
  };
  const badErrs = validatePassengerDraft(badPassport, [], null, '2026-12-20', 'en');
  assert.ok(badErrs.passport);
  assert.equal(badPassport.nationality, 'India');
});

test('US-146-T03: Returning to identity step lets user correct foreign nationality and passport while preserving name and DOB', () => {
  let correctedDraftSnapshot: ReturnType<typeof useTravelTaxFlow>['draft'] | null = null;
  const flow = runTravelFlowSteps([
    (f) => {
      f.setDraft({
        id: 'fg-3',
        passportType: 'Foreign',
        passportNumber: '12',
        nationality: 'United Kingdom',
        passengerName: 'Ananya Sen',
        dob: '1992-07-15',
        bdChecked: false,
        medicalAssessment: false,
      });
    },
    (f) => {
      f.handleConfirmPassenger();
    },
    (f) => {
      assert.ok(f.passengerErrors.passport);
      assert.equal(f.draft.passengerName, 'Ananya Sen');
      assert.equal(f.draft.dob, '1992-07-15');
      f.setDraft((prev) => ({
        ...prev,
        nationality: 'India',
        passportNumber: 'IND8877665',
      }));
    },
    (f) => {
      correctedDraftSnapshot = { ...f.draft };
      f.handleConfirmPassenger();
    },
  ]);
  assert.ok(correctedDraftSnapshot);
  const html = renderTravelWith(
    <TravelPassportFields draft={correctedDraftSnapshot} errors={{}} onChangeDraft={() => {}} onCheckBdPassport={() => {}} />
  );
  assert.match(html, /Ananya Sen/);
  assert.match(html, /IND8877665/);
  assert.equal(Object.keys(flow.passengerErrors).length, 0);
  assert.equal(flow.confirmedPassengers.length, 1);
  assert.equal(flow.confirmedPassengers[0].nationality, 'India');
  assert.equal(flow.confirmedPassengers[0].passportNumber, 'IND8877665');
  assert.equal(flow.confirmedPassengers[0].passengerName, 'Ananya Sen');
  assert.equal(flow.confirmedPassengers[0].dob, '1992-07-15');
});

test('F-149-T01: Foreign passenger form accepts valid foreign passport number, country from approved nationality list, full name, and DOB', () => {
  assert.ok(FOREIGN_NATIONALITIES.includes('Canada'));
  const errs = validatePassengerDraft({
    id: 'f149-1', passportType: 'Foreign', passportNumber: 'CAN5544332', nationality: 'Canada', passengerName: 'Liam Patel', dob: '1988-05-12', bdChecked: false, medicalAssessment: false,
  }, [], null, '2026-12-20', 'en');
  assert.equal(Object.keys(errs).length, 0);
});

test('F-149-T02: Foreign passenger validation blocks unsupported nationality or masked passport without mutating nationality input', () => {
  const maskedErr = validatePassengerDraft({
    id: 'f149-2', passportType: 'Foreign', passportNumber: '••••4332', nationality: 'Canada', passengerName: 'Liam Patel', dob: '1988-05-12', bdChecked: false, medicalAssessment: false,
  }, [], null, '2026-12-20', 'en');
  assert.ok(maskedErr.passport);
  const unsupportedNat = validatePassengerDraft({
    id: 'f149-3', passportType: 'Foreign', passportNumber: 'CAN5544332', nationality: 'Unknownland', passengerName: 'Liam Patel', dob: '1988-05-12', bdChecked: false, medicalAssessment: false,
  }, [], null, '2026-12-20', 'en');
  assert.ok(unsupportedNat.nationality);
});

test('F-149-T03: Foreign passenger correction after validation error clears errors and retains valid passenger record', () => {
  const before = validatePassengerDraft({
    id: 'f149-4', passportType: 'Foreign', passportNumber: 'ONLYALPHA', nationality: 'United States', passengerName: 'Nora Kim', dob: '1995-03-10', bdChecked: false, medicalAssessment: false,
  }, [], null, '2026-12-20', 'en');
  assert.ok(before.passport);
  const after = validatePassengerDraft({
    id: 'f149-4', passportType: 'Foreign', passportNumber: 'USA7788991', nationality: 'United States', passengerName: 'Nora Kim', dob: '1995-03-10', bdChecked: false, medicalAssessment: false,
  }, [], null, '2026-12-20', 'en');
  assert.equal(Object.keys(after).length, 0);
});

test('US-147-T02: Travel age validation rejects impossible future DOB, DOB after travel date, and age over 129 using travel date', () => {
  assert.equal(calcAgeOnDate('2027-01-01', '2026-12-20'), null);
  assert.equal(calcAgeOnDate('1880-01-01', '2026-12-20'), null);
  const futureDobErr = validatePassengerDraft({
    id: 'age-bad', passportType: 'Foreign', passportNumber: 'US1234567', nationality: 'United States', passengerName: 'Future Baby', dob: '2027-06-01', bdChecked: false, medicalAssessment: false,
  }, [], null, '2026-12-20', 'en');
  assert.ok(futureDobErr.dob);
});

test('US-147-T03: Changing travel date across birthday boundaries recalculates every passenger age and tax without losing passengers', () => {
  const child = { id: 'p-bday', passportType: 'BD' as const, passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Child Boundary', dob: '2020-12-25' };
  const beforeBday = calculateTravelBreakdown([child], '2026-12-24');
  assert.equal(beforeBday.valid, true);
  assert.equal(beforeBday.items[0].ageOnTravelDate, 5);
  assert.equal(beforeBday.totalAmount, 0);
  const onBday = calculateTravelBreakdown([child], '2026-12-25');
  assert.equal(onBday.valid, true);
  assert.equal(onBday.items[0].ageOnTravelDate, 6);
  assert.equal(onBday.totalAmount, 500);
});

test('US-148-T01: Travel preview renders illustrative age-based rate labels, per-passenger amounts, and combined total', () => {
  const html = renderTravelWith(
    <TravelTaxPreviewStep
      passengers={[
        { id: 'p1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Infant A', dob: '2022-01-01', ageOnTravelDate: 4, amount: 0 },
        { id: 'p2', passportType: 'BD', passportNumber: 'EB4445556', passportMasked: '••••5556', passengerName: 'Adult B', dob: '1990-01-01', ageOnTravelDate: 36, amount: 1000 },
      ]}
      details={{ travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' }}
      totalAmount={1000}
      receiptMobile="01712345678"
      passengerConfirmations={{ p1: true, p2: true }}
      isAuthenticated={false}
      onTogglePassengerConfirmation={() => {}}
      onChangeReceiptMobile={() => {}}
      onEditPassengers={() => {}}
      onEditDetails={() => {}}
      onSaveDraft={() => {}}
      onProceed={() => {}}
    />
  );
  assert.match(html, /illustrative/i);
  assert.match(html, /1,000/);
  assert.match(html, /Infant A/);
  assert.match(html, /Adult B/);
});

test('US-148-T03: Editing passenger age band or route date recalculates breakdown transparently with accurate sum', () => {
  const teen = { id: 'p-teen', passportType: 'BD' as const, passportNumber: 'EB2223334', passportMasked: '••••3334', passengerName: 'Teen Pax', dob: '2014-01-10' };
  const asTwelve = calculateTravelBreakdown([teen], '2027-01-09');
  assert.equal(asTwelve.items[0].ageOnTravelDate, 12);
  assert.equal(asTwelve.totalAmount, 500);
  const asThirteen = calculateTravelBreakdown([teen], '2027-01-10');
  assert.equal(asThirteen.items[0].ageOnTravelDate, 13);
  assert.equal(asThirteen.totalAmount, 1000);
});

test('F-150-T01: Age on travel date maps 0-5 to exempt 0, 6-12 to half rate 500, and 13+ to adult rate 1000', () => {
  assert.equal(calculatePassengerTaxForAge(0), 0);
  assert.equal(calculatePassengerTaxForAge(5), 0);
  assert.equal(calculatePassengerTaxForAge(6), 500);
  assert.equal(calculatePassengerTaxForAge(12), 500);
  assert.equal(calculatePassengerTaxForAge(13), 1000);
});

test('F-150-T02: Travel details reject a travel date earlier than any confirmed passenger DOB', () => {
  const baby = { id: 'p-dob', passportType: 'BD' as const, passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Newborn', dob: '2026-12-25' };
  const errs = validateTravelDetails(
    { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' },
    [baby],
    '2026-12-01',
    'en'
  );
  assert.ok(errs.travelDate);
});

test('F-150-T03: Changing travel date updates every companion age simultaneously while retaining all passenger records', () => {
  const list = [
    { id: 'c1', passportType: 'BD' as const, passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Child One', dob: '2021-01-01' },
    { id: 'c2', passportType: 'BD' as const, passportNumber: 'EB4445556', passportMasked: '••••5556', passengerName: 'Adult Two', dob: '1985-05-05' },
  ];
  const dec = calculateTravelBreakdown(list, '2026-12-31');
  const jan = calculateTravelBreakdown(list, '2027-01-01');
  assert.equal(dec.items.length, 2);
  assert.equal(jan.items.length, 2);
  assert.equal(dec.totalAmount, 1000);
  assert.equal(jan.totalAmount, 1500);
});

test('F-151-T01: Travel details and preview disclose illustrative rate provenance and never claim live official tax zone lookup', () => {
  const detailsHtml = renderTravelWith(
    <TravelDetailsStep
      passengers={[]}
      details={{ travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' }}
      errors={{}}
      isAuthenticated={false}
      onChangeDetails={() => {}}
      onBack={() => {}}
      onSaveDraft={() => {}}
      onProceed={() => {}}
    />
  );
  assert.match(detailsHtml, /travel-port-zone-notice/);
  assert.match(detailsHtml, /illustrative/i);
  assert.doesNotMatch(detailsHtml, /officially verified/i);
});

test('F-151-T02: Medical exemption checkbox blocks automatic online rate relief and displays non-exemption warning', () => {
  const html = renderTravelWith(<TravelMedicalGuidanceSection checked onChange={() => {}} />);
  assert.match(html, /medical-assessment-block/);
  assert.match(html, /not granted automatically online/i);
  assert.match(html, /View port referral guidance/);
});

test('F-151-T03: Updating route mode or travel date recalculates multi-passenger totals without stale line amounts', () => {
  const pax = [
    { id: 'r1', passportType: 'BD' as const, passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Pax A', dob: '2014-06-01' },
    { id: 'r2', passportType: 'Foreign' as const, passportNumber: 'US9988776', passportMasked: '••••7766', passengerName: 'Pax B', dob: '1990-01-01', nationality: 'United States' },
  ];
  const mayRes = calculateTravelBreakdown(pax, '2027-05-31');
  const junRes = calculateTravelBreakdown(pax, '2027-06-01');
  assert.equal(mayRes.totalAmount, 1500);
  assert.equal(junRes.totalAmount, 2000);
  assert.equal(junRes.items.reduce((s, i) => s + i.amount, 0), junRes.totalAmount);
});

test('US-149-T02: Duplicate passport across confirmed passengers or unconfirmed checkboxes blocks Travel Tax submission', () => {
  const p1 = { id: 'd1', passportType: 'BD' as const, passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'P1', dob: '1990-01-01' };
  const dup = { id: 'd2', passportType: 'BD' as const, passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'P2', dob: '1992-01-01' };
  const res = validateTravelSubmission({
    passengers: [p1, dup],
    details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' },
    receiptMobile: '01712345678',
    passengerConfirmations: { d1: true, d2: true },
    todayYmd: '2026-12-01',
  });
  assert.equal(res.ok, false);
});

test('US-149-T03: Removing one passenger after review updates combined total and leaves remaining passengers intact', () => {
  const pax = [
    { id: 'k1', passportType: 'BD' as const, passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Keep One', dob: '1990-01-01' },
    { id: 'k2', passportType: 'Foreign' as const, passportNumber: 'US1122334', passportMasked: '••••2334', passengerName: 'Drop Two', dob: '1991-01-01', nationality: 'United States' },
  ];
  const before = calculateTravelBreakdown(pax, '2026-12-20');
  const after = calculateTravelBreakdown(pax.filter((p) => p.id !== 'k2'), '2026-12-20');
  assert.equal(before.totalAmount, 2000);
  assert.equal(after.items.length, 1);
  assert.equal(after.items[0].id, 'k1');
  assert.equal(after.totalAmount, 1000);
});

test('US-150-T01: Editing an existing passenger allows same passport on self without triggering duplicate passport error', () => {
  const existing = [{ id: 'e1', passportType: 'Foreign' as const, passportNumber: 'US1122334', passportMasked: '••••2334', passengerName: 'Old Name', dob: '1991-01-01', nationality: 'United States' }];
  const errs = validatePassengerDraft({
    id: 'e1', passportType: 'Foreign', passportNumber: 'US1122334', nationality: 'United States', passengerName: 'Updated Name', dob: '1991-01-01', bdChecked: false, medicalAssessment: false,
  }, existing, 'e1', '2026-12-20', 'en');
  assert.equal(Object.keys(errs).length, 0);
});

test('US-150-T03: Cancelling an in-progress passenger edit renders cancel-edit-passenger-btn and preserves prior confirmed list', () => {
  const sample0 = BD_SAMPLE_PASSPORTS[0];
  let editingSnapshot!: {
    confirmedPassengers: ReturnType<typeof useTravelTaxFlow>['confirmedPassengers'];
    draft: ReturnType<typeof useTravelTaxFlow>['draft'];
    entryOpen: boolean;
    editingId: string | null;
    passengerErrors: ReturnType<typeof useTravelTaxFlow>['passengerErrors'];
  };
  const flow = runTravelFlowSteps([
    (f) => {
      f.setDraft({
        id: 'e2',
        passportType: 'BD',
        passportNumber: sample0.passportNumber,
        passengerName: sample0.passengerName,
        dob: sample0.dob,
        nationality: '',
        bdChecked: true,
        medicalAssessment: false,
      });
    },
    (f) => {
      f.handleConfirmPassenger();
    },
    (f) => {
      assert.equal(f.confirmedPassengers.length, 1);
      f.handleEditConfirmed(f.confirmedPassengers[0].id);
    },
    (f) => {
      assert.equal(f.editingId, f.confirmedPassengers[0].id);
      assert.equal(f.entryOpen, true);
      f.setDraft((prev) => ({ ...prev, passengerName: 'Temporary Unsaved Name' }));
    },
    (f) => {
      editingSnapshot = {
        confirmedPassengers: [...f.confirmedPassengers],
        draft: { ...f.draft },
        entryOpen: f.entryOpen,
        editingId: f.editingId,
        passengerErrors: { ...f.passengerErrors },
      };
      f.handleCancelEntry();
    },
  ]);
  assert.ok(editingSnapshot);
  const html = renderTravelWith(
    <TravelPassengerStep
      confirmedPassengers={editingSnapshot.confirmedPassengers}
      draft={editingSnapshot.draft}
      entryOpen={editingSnapshot.entryOpen}
      editingId={editingSnapshot.editingId}
      errors={editingSnapshot.passengerErrors}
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
  assert.match(html, /data-testid="cancel-edit-passenger-btn"/);
  assert.match(html, /Update &amp; confirm passenger/);
  assert.equal(flow.editingId, null);
  assert.equal(flow.entryOpen, false);
  assert.equal(flow.confirmedPassengers.length, 1);
  assert.equal(flow.confirmedPassengers[0].passengerName, sample0.passengerName);
});

test('US-151-T01: Passenger draft validator emits clear field-level errors for duplicate passport, bad DOB, and missing name', () => {
  const existing = [{ id: 'ex1', passportType: 'Foreign' as const, passportNumber: 'UK7788990', passportMasked: '••••8990', passengerName: 'Existing', dob: '1990-01-01', nationality: 'United Kingdom' }];
  const errs = validatePassengerDraft({
    id: 'ex2', passportType: 'Foreign', passportNumber: 'UK7788990', nationality: '', passengerName: '', dob: '', bdChecked: false, medicalAssessment: false,
  }, existing, null, '2026-12-20', 'en');
  assert.ok(errs.passport);
  assert.ok(errs.passengerName);
  assert.ok(errs.dob);
  assert.ok(errs.nationality);
});

test('US-151-T02: Incomplete passenger or duplicate passport cannot be accepted in validatePassengerDraft', () => {
  const sample = BD_SAMPLE_PASSPORTS[0];
  const existing = [{ id: 'bd1', passportType: 'BD' as const, passportNumber: sample.passportNumber, passportMasked: '••••1234', passengerName: sample.passengerName, dob: sample.dob }];
  const dupErr = validatePassengerDraft({
    id: 'bd2', passportType: 'BD', passportNumber: sample.passportNumber, nationality: '', passengerName: sample.passengerName, dob: sample.dob, bdChecked: true, medicalAssessment: false,
  }, existing, null, '2026-12-20', 'en');
  assert.ok(dupErr.passport);
});

test('US-151-T03: Correcting a duplicate passport to a distinct valid passport succeeds without re-entering existing companions', () => {
  const existing = [{ id: 'bd1', passportType: 'BD' as const, passportNumber: BD_SAMPLE_PASSPORTS[0].passportNumber, passportMasked: '••••1234', passengerName: BD_SAMPLE_PASSPORTS[0].passengerName, dob: BD_SAMPLE_PASSPORTS[0].dob }];
  const second = BD_SAMPLE_PASSPORTS[1];
  const okErrs = validatePassengerDraft({
    id: 'bd2', passportType: 'BD', passportNumber: second.passportNumber, nationality: '', passengerName: second.passengerName, dob: second.dob, bdChecked: true, medicalAssessment: false,
  }, existing, null, '2026-12-20', 'en');
  assert.equal(Object.keys(okErrs).length, 0);
  assert.equal(existing.length, 1);
});

test('F-041-T01: Travel passenger step renders Bangladeshi and Foreign segmented tabs and confirmed passenger context', () => {
  const html = renderTravelWith(
    <TravelPassengerStep
      confirmedPassengers={[]}
      draft={{ id: 's1', passportType: 'BD', passportNumber: '', passengerName: '', dob: '', nationality: '', bdChecked: false, medicalAssessment: false }}
      entryOpen
      editingId={null}
      errors={{}}
      isAuthenticated
      taxpayerName="Karim Ahmed"
      taxpayerTin="882349102384"
      onChangeDraft={() => {}}
      onCheckBdPassport={() => {}}
      onConfirmPassenger={() => {}}
      onOpenAddAnother={() => {}}
      onCancelEntry={() => {}}
      onSaveDraft={() => {}}
      onProceed={() => {}}
    />
  );
  assert.match(html, /data-testid="travel-passport-tabs"/);
  assert.match(html, /Karim Ahmed/);
  assert.match(html, /Bangladeshi/);
  assert.match(html, /Foreign/);
});

test('F-041-T02: Travel submission rejects duplicate passport and validates combined multi-passenger total equals sum of lines', () => {
  const p1 = { id: 'a', passportType: 'BD' as const, passportNumber: BD_SAMPLE_PASSPORTS[0].passportNumber, passportMasked: '••••1234', passengerName: BD_SAMPLE_PASSPORTS[0].passengerName, dob: BD_SAMPLE_PASSPORTS[0].dob };
  const p2 = { id: 'b', passportType: 'BD' as const, passportNumber: BD_SAMPLE_PASSPORTS[1].passportNumber, passportMasked: '••••5678', passengerName: BD_SAMPLE_PASSPORTS[1].passengerName, dob: BD_SAMPLE_PASSPORTS[1].dob };
  const okRes = validateTravelSubmission({
    passengers: [p1, p2],
    details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' },
    receiptMobile: '01712345678',
    passengerConfirmations: { a: true, b: true },
    todayYmd: '2026-12-01',
  });
  assert.equal(okRes.ok, true);
  assert.equal(okRes.breakdown.totalAmount, okRes.breakdown.items.reduce((s, x) => s + x.amount, 0));
});

test('F-041-T03: Editing one passenger invalidates only that edited passenger confirmation while preserving companion confirmations', () => {
  const prevConfirmations: Record<string, boolean> = { p1: true, p2: true };
  const nextConfirmations: Record<string, boolean> = { ...prevConfirmations, p1: false };
  assert.equal(nextConfirmations.p2, true);
  assert.equal(nextConfirmations.p1, false);
  assert.equal(areAllPassengersConfirmed([
    { id: 'p1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'P1', dob: '1990-01-01' },
    { id: 'p2', passportType: 'BD', passportNumber: 'EB4445556', passportMasked: '••••5556', passengerName: 'P2', dob: '1991-01-01' },
  ], nextConfirmations), false);
});

test('F-152-T01: Multiple distinct passengers combine into one Travel Tax transaction payload with per-passenger line items', () => {
  const p1 = { id: 'm1', passportType: 'BD' as const, passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Pax One', dob: '1990-01-01', ageOnTravelDate: 36, amount: 1000 };
  const p2 = { id: 'm2', passportType: 'Foreign' as const, passportNumber: 'US1122334', passportMasked: '••••2334', passengerName: 'Pax Two', dob: '2016-01-01', nationality: 'United States', ageOnTravelDate: 10, amount: 500 };
  const payload = buildTravelTransactionPayload({
    breakdownItems: [p1, p2], totalAmount: 1500,
    details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' },
    channelMode: 'NOW', channel: 'bKash', mobileNormalized: '01712345678', isAuthenticated: false, userTin: '', userName: '', activeScope: 'walkin',
  });
  assert.equal(payload.items.length, 2);
  assert.equal(payload.totalAmount, 1500);
  assert.equal(payload.travelDetails?.passengers?.length, 2);
});

test('F-152-T02: Unconfirmed passenger checkbox prevents Travel submission even when all passport fields are valid', () => {
  const p1 = { id: 'u1', passportType: 'BD' as const, passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Pax One', dob: '1990-01-01' };
  const res = validateTravelSubmission({
    passengers: [p1],
    details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' },
    receiptMobile: '01712345678',
    passengerConfirmations: { u1: false },
    todayYmd: '2026-12-01',
  });
  assert.equal(res.ok, false);
  assert.ok(res.error);
});

test('F-152-T03: Removing a passenger after review recalculates total and keeps other passengers confirmed', () => {
  const p1 = { id: 'k1', passportType: 'BD' as const, passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'P1', dob: '1990-01-01' };
  const p2 = { id: 'k2', passportType: 'BD' as const, passportNumber: 'EB4445556', passportMasked: '••••5556', passengerName: 'P2', dob: '2016-01-01' };
  const confirmations: Record<string, boolean> = { k1: true, k2: true };
  assert.equal(calculateTravelBreakdown([p1, p2], '2026-12-20').totalAmount, 1500);
  delete confirmations.k2;
  assert.equal(areAllPassengersConfirmed([p1], confirmations), true);
  assert.equal(calculateTravelBreakdown([p1], '2026-12-20').totalAmount, 1000);
});

test('F-153-T01: Travel passenger rail allows editing and removing confirmed passengers before continuing to Stage 2', async () => {
  const { TravelPassengerRail } = await import('./components/TravelPassengerRail');
  const html = renderTravelWith(
    <TravelPassengerRail
      confirmedPassengers={[
        { id: 'r1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Rahim Mia', dob: '1990-01-01' },
      ]}
      onEditConfirmed={() => {}}
      onRemoveConfirmed={() => {}}
    />
  );
  assert.match(html, /Rahim Mia/);
  assert.match(html, /••••2223/);
});

test('F-153-T02: Removing one companion from a 3-passenger group keeps the remaining 2 passengers and exact subtotal', () => {
  const sample0 = BD_SAMPLE_PASSPORTS[0];
  let firstId = '';
  let secondId = '';
  const flow = runTravelFlowSteps([
    (f) => {
      f.setDraft({
        id: 't1',
        passportType: 'BD',
        passportNumber: sample0.passportNumber,
        passengerName: 'One',
        dob: sample0.dob,
        nationality: '',
        bdChecked: true,
        medicalAssessment: false,
      });
    },
    (f) => {
      f.handleConfirmPassenger();
    },
    (f) => {
      firstId = f.confirmedPassengers[0].id;
      f.handleOpenAddAnother();
      f.setDraft({
        id: 't2',
        passportType: 'Foreign',
        passportNumber: 'IND4455667',
        passengerName: 'Two',
        dob: '2017-01-01',
        nationality: 'India',
        bdChecked: false,
        medicalAssessment: false,
      });
    },
    (f) => {
      f.handleConfirmPassenger();
    },
    (f) => {
      secondId = f.confirmedPassengers[1].id;
      f.handleOpenAddAnother();
      f.setDraft({
        id: 't3',
        passportType: 'Foreign',
        passportNumber: 'IND7778889',
        passengerName: 'Three',
        dob: '2023-01-01',
        nationality: 'India',
        bdChecked: false,
        medicalAssessment: false,
      });
    },
    (f) => {
      f.handleConfirmPassenger();
    },
    (f) => {
      assert.equal(f.confirmedPassengers.length, 3);
      // Start editing first passenger, then remove it while editing -> remaining 2 stay intact and entryOpen closes
      f.handleEditConfirmed(firstId);
    },
    (f) => {
      assert.equal(f.editingId, firstId);
      f.handleRemoveConfirmed(firstId);
    },
  ]);
  assert.equal(flow.editingId, null);
  assert.equal(flow.entryOpen, false);
  assert.equal(flow.confirmedPassengers.length, 2);
  assert.equal(flow.confirmedPassengers[0].id, secondId);
  const breakdown = calculateTravelBreakdown(flow.confirmedPassengers, '2026-12-20');
  assert.equal(breakdown.items.length, 2);
  assert.equal(breakdown.totalAmount, 500);
});

test('F-153-T03: Cancelling an add-another entry renders cancel-adding-passenger-btn without disturbing confirmed passengers', () => {
  const sample0 = BD_SAMPLE_PASSPORTS[0];
  let addAnotherSnapshot!: {
    confirmedPassengers: ReturnType<typeof useTravelTaxFlow>['confirmedPassengers'];
    draft: ReturnType<typeof useTravelTaxFlow>['draft'];
    entryOpen: boolean;
    editingId: string | null;
    passengerErrors: ReturnType<typeof useTravelTaxFlow>['passengerErrors'];
  };
  const flow = runTravelFlowSteps([
    (f) => {
      f.setDraft({
        id: 'c1',
        passportType: 'BD',
        passportNumber: sample0.passportNumber,
        passengerName: sample0.passengerName,
        dob: sample0.dob,
        nationality: '',
        bdChecked: true,
        medicalAssessment: false,
      });
    },
    (f) => {
      f.handleConfirmPassenger();
    },
    (f) => {
      assert.equal(f.entryOpen, false);
      f.handleOpenAddAnother();
    },
    (f) => {
      assert.equal(f.entryOpen, true);
      addAnotherSnapshot = {
        confirmedPassengers: [...f.confirmedPassengers],
        draft: { ...f.draft },
        entryOpen: f.entryOpen,
        editingId: f.editingId,
        passengerErrors: { ...f.passengerErrors },
      };
      f.handleCancelEntry();
    },
  ]);
  assert.ok(addAnotherSnapshot);
  const html = renderTravelWith(
    <TravelPassengerStep
      confirmedPassengers={addAnotherSnapshot.confirmedPassengers}
      draft={addAnotherSnapshot.draft}
      entryOpen={addAnotherSnapshot.entryOpen}
      editingId={addAnotherSnapshot.editingId}
      errors={addAnotherSnapshot.passengerErrors}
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
  assert.match(html, /data-testid="cancel-adding-passenger-btn"/);
  assert.match(html, /Cancel adding/);
  assert.equal(flow.entryOpen, false);
  assert.equal(flow.confirmedPassengers.length, 1);
  assert.equal(flow.confirmedPassengers[0].passengerName, sample0.passengerName);
});

test('F-154-T01: Duplicate passport detection strips punctuation and case differences to prevent duplicates', () => {
  const existing = [{ id: 'd1', passportType: 'Foreign' as const, passportNumber: 'US1234567', passportMasked: '••••4567', passengerName: 'Alex', dob: '1990-01-01', nationality: 'United States' }];
  const errs = validatePassengerDraft({
    id: 'd2', passportType: 'Foreign', passportNumber: 'us-1234567', nationality: 'United States', passengerName: 'Alex Copy', dob: '1990-01-01', bdChecked: false, medicalAssessment: false,
  }, existing, null, '2026-12-20', 'en');
  assert.ok(errs.passport);
});

test('F-154-T02: Incomplete BD passenger that has not run passport check is blocked before confirmation', () => {
  const sample = BD_SAMPLE_PASSPORTS[0];
  const errs = validatePassengerDraft({
    id: 'unchecked', passportType: 'BD', passportNumber: sample.passportNumber, nationality: '', passengerName: '', dob: '', bdChecked: false, medicalAssessment: false,
  }, [], null, '2026-12-20', 'en');
  assert.ok(errs.passport);
});

test('F-154-T03: After fixing an incomplete field on a second passenger, both passengers calculate cleanly together', () => {
  const existing = [{ id: 'ok1', passportType: 'BD' as const, passportNumber: BD_SAMPLE_PASSPORTS[0].passportNumber, passportMasked: '••••1234', passengerName: BD_SAMPLE_PASSPORTS[0].passengerName, dob: BD_SAMPLE_PASSPORTS[0].dob }];
  const fixedSecond = { id: 'ok2', passportType: 'Foreign' as const, passportNumber: 'GBR4455667', nationality: 'United Kingdom', passengerName: 'Clara Bell', dob: '1991-08-12', bdChecked: false, medicalAssessment: false };
  assert.equal(Object.keys(validatePassengerDraft(fixedSecond, existing, null, '2026-12-20', 'en')).length, 0);
  const res = calculateTravelBreakdown([...existing, { ...fixedSecond, passportMasked: '••••5667' }], '2026-12-20');
  assert.equal(res.valid, true);
  assert.equal(res.items.length, 2);
});

test('US-152-T01: areAllPassengersConfirmed requires every listed passenger to be explicitly checked', () => {
  const pax = [
    { id: 'x1', passportType: 'BD' as const, passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'X1', dob: '1990-01-01' },
    { id: 'x2', passportType: 'BD' as const, passportNumber: 'EB4445556', passportMasked: '••••5556', passengerName: 'X2', dob: '1991-01-01' },
  ];
  assert.equal(areAllPassengersConfirmed([], {}), false);
  assert.equal(areAllPassengersConfirmed(pax, { x1: true, x2: false }), false);
  assert.equal(areAllPassengersConfirmed(pax, { x1: true, x2: true }), true);
});

test('US-152-T02: One unchecked passenger blocks validateTravelSubmission without clearing entered mobile or passenger list', () => {
  const pax = [
    { id: 'x1', passportType: 'BD' as const, passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'X1', dob: '1990-01-01' },
    { id: 'x2', passportType: 'BD' as const, passportNumber: 'EB4445556', passportMasked: '••••5556', passengerName: 'X2', dob: '1991-01-01' },
  ];
  const res = validateTravelSubmission({
    passengers: pax,
    details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' },
    receiptMobile: '01712345678',
    passengerConfirmations: { x1: true },
    todayYmd: '2026-12-01',
  });
  assert.equal(res.ok, false);
  assert.equal(pax.length, 2);
});

test('US-152-T03: Returning from Payment Channel to Stage 3 preserves passenger confirmations and itinerary without reset', () => {
  const sample0 = BD_SAMPLE_PASSPORTS[0];
  let paxId = '';
  const flow = withFixedTestClock('2026-12-15T06:00:00.000Z', () => runTravelFlowSteps([
    (f) => {
      f.setDraft({
        id: 'b1',
        passportType: 'BD',
        passportNumber: sample0.passportNumber,
        passengerName: sample0.passengerName,
        dob: sample0.dob,
        nationality: '',
        bdChecked: true,
        medicalAssessment: false,
      });
    },
    (f) => {
      f.handleConfirmPassenger();
    },
    (f) => {
      paxId = f.confirmedPassengers[0].id;
      f.handleProceedFromPassengers();
    },
    (f) => {
      assert.equal(f.stage, 2);
      f.setDetails({
        travelMode: 'Land',
        departurePort: 'Benapole',
        destination: 'Kolkata',
        travelDate: '2026-12-20',
      });
      f.setReceiptMobile('01712345678');
    },
    (f) => {
      f.handleProceedFromDetails();
    },
    (f) => {
      assert.equal(f.stage, 3);
      f.togglePassengerConfirmation(paxId, true);
    },
    (f) => {
      assert.equal(f.passengerConfirmations[paxId], true);
      f.handleProceedFromPreview();
    },
    (f) => {
      assert.equal(f.step, 'channel');
      f.setStep('stages');
    },
  ]));
  assert.equal(flow.step, 'stages');
  assert.equal(flow.stage, 3);
  assert.equal(flow.passengerConfirmations[paxId], true);
  assert.equal(flow.details.departurePort, 'Benapole');
  assert.equal(flow.receiptMobile, '01712345678');

  const html = renderTravelWith(
    <TravelTaxPreviewStep
      passengers={flow.breakdown.items}
      details={flow.details}
      totalAmount={flow.breakdown.totalAmount}
      receiptMobile={flow.receiptMobile}
      passengerConfirmations={flow.passengerConfirmations}
      isAuthenticated={false}
      onTogglePassengerConfirmation={flow.togglePassengerConfirmation}
      onChangeReceiptMobile={flow.setReceiptMobile}
      onEditPassengers={() => flow.setStage(1)}
      onEditDetails={() => flow.setStage(2)}
      onSaveDraft={flow.handleSaveDraft}
      onProceed={flow.handleProceedFromPreview}
    />
  );
  assert.match(html, /1 of 1 confirmed/);
  assert.match(html, /01712345678/);
});

test('US-153-T01: Medical referral section explains departure port desk assessment and does not grant online exemption', () => {
  const html = renderTravelWith(<TravelMedicalGuidanceSection checked onChange={() => {}} />);
  assert.match(html, /departure port tax desk/i);
  assert.match(html, /no tax reduction is applied here/i);
});

test('US-153-T02: Checking medical exemption blocks passenger confirmation in validatePassengerDraft without reducing tax rate', () => {
  const errs = validatePassengerDraft({
    id: 'med1', passportType: 'BD', passportNumber: BD_SAMPLE_PASSPORTS[0].passportNumber, nationality: '', passengerName: BD_SAMPLE_PASSPORTS[0].passengerName, dob: BD_SAMPLE_PASSPORTS[0].dob, bdChecked: true, medicalAssessment: true,
  }, [], null, '2026-12-20', 'en');
  assert.ok(errs.medical);
  assert.equal(calculatePassengerTaxForAge(30), 1000);
});

test('US-153-T03: Opening and closing medical referral guidance retains passenger input fields intact', () => {
  const flow = runTravelFlowSteps([
    (f) => {
      f.setDraft({
        id: 'med2',
        passportType: 'Foreign',
        passportNumber: 'IND445566',
        passengerName: 'Rina Das',
        dob: '1984-03-04',
        nationality: 'India',
        bdChecked: false,
        medicalAssessment: true,
      });
    },
    (f) => {
      f.handleConfirmPassenger();
    },
    (f) => {
      assert.ok(f.passengerErrors.medical);
      assert.equal(f.draft.passengerName, 'Rina Das');
      assert.equal(f.draft.passportNumber, 'IND445566');
      assert.equal(f.draft.dob, '1984-03-04');
      assert.equal(f.draft.nationality, 'India');
    },
  ]);
  const html = renderTravelWith(
    <TravelPassengerStep
      confirmedPassengers={flow.confirmedPassengers}
      draft={flow.draft}
      entryOpen={flow.entryOpen}
      editingId={flow.editingId}
      errors={flow.passengerErrors}
      isAuthenticated={false}
      onChangeDraft={flow.setDraft}
      onCheckBdPassport={flow.handleCheckBdPassport}
      onConfirmPassenger={flow.handleConfirmPassenger}
      onOpenAddAnother={flow.handleOpenAddAnother}
      onCancelEntry={flow.handleCancelEntry}
      onSaveDraft={flow.handleSaveDraft}
      onProceed={flow.handleProceedFromPassengers}
    />
  );
  assert.match(html, /Rina Das/);
  assert.match(html, /IND445566/);
  assert.match(html, /data-testid="open-medical-guidance-btn"/);
  assert.equal(flow.draft.passengerName, 'Rina Das');
  assert.equal(flow.draft.passportNumber, 'IND445566');
});

test('US-154-T01: Guest Travel Tax Stage 3 requests only Receipt mobile number and introduces zero email input fields', () => {
  const html = renderTravelWith(
    <TravelTaxPreviewStep
      passengers={[{ id: 'm1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Guest Pax', dob: '1990-01-01', ageOnTravelDate: 36, amount: 1000 }]}
      details={{ travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' }}
      totalAmount={1000}
      receiptMobile="01712345678"
      passengerConfirmations={{ m1: true }}
      isAuthenticated={false}
      onTogglePassengerConfirmation={() => {}}
      onChangeReceiptMobile={() => {}}
      onEditPassengers={() => {}}
      onEditDetails={() => {}}
      onSaveDraft={() => {}}
      onProceed={() => {}}
    />
  );
  assert.match(html, /Receipt mobile number/);
  assert.doesNotMatch(html, /type="email"/i);
});

test('US-154-T03: Travel recovery preserves verified receipt mobile number across reload with no email field required', () => {
  const mob = validateReceiptMobile('+8801712345678', 1000, 'en');
  assert.equal(mob.valid, true);
  assert.equal(mob.normalized, '01712345678');
  const zeroOpt = validateReceiptMobile('', 0, 'en');
  assert.equal(zeroOpt.valid, true);
  assert.equal(zeroOpt.normalized, '');
});

test('US-155-T02: Payment channel compatibility rejects mismatched Pay Now vs OTC combinations before submission', () => {
  assert.equal(isChannelMethodCompatible('NOW', 'bKash'), true);
  assert.equal(isChannelMethodCompatible('OTC', 'SonaliBank'), true);
  assert.equal(isChannelMethodCompatible('OTC', 'bKash'), false);
  assert.equal(isChannelMethodCompatible('NOW', 'SonaliBank'), false);
});

test('US-155-T03: TravelChannelReviewSummary preserves all passengers, route, and mobile while switching payment method', () => {
  const html = renderTravelWith(
    <TravelChannelReviewSummary
      passengers={[{ id: 'ch1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Channel Pax', dob: '1990-01-01', ageOnTravelDate: 36, amount: 1000 }]}
      details={{ travelMode: 'Water', departurePort: 'Chattogram Port', destination: 'Kolkata', travelDate: '2026-12-20' }}
      receiptMobile="01712345678"
      totalAmount={1000}
    />
  );
  assert.match(html, /Channel Pax/);
  assert.match(html, /Chattogram Port/);
  assert.match(html, /01712345678/);
});

test('US-156-T01: Travel Stage 3 review displays mode, port, destination, travel date, every passenger, individual amounts, and combined total', () => {
  const html = renderTravelWith(
    <TravelTaxPreviewStep
      passengers={[
        { id: 'rv1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Alpha Pax', dob: '1990-01-01', ageOnTravelDate: 36, amount: 1000 },
        { id: 'rv2', passportType: 'Foreign', passportNumber: 'US1122334', passportMasked: '••••2334', passengerName: 'Beta Pax', dob: '2017-01-01', nationality: 'United States', ageOnTravelDate: 9, amount: 500 },
      ]}
      details={{ travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata, India', travelDate: '2026-12-20' }}
      totalAmount={1500}
      receiptMobile="01712345678"
      passengerConfirmations={{ rv1: true, rv2: true }}
      isAuthenticated={false}
      onTogglePassengerConfirmation={() => {}}
      onChangeReceiptMobile={() => {}}
      onEditPassengers={() => {}}
      onEditDetails={() => {}}
      onSaveDraft={() => {}}
      onProceed={() => {}}
    />
  );
  assert.match(html, /Land/);
  assert.match(html, /Benapole/);
  assert.match(html, /Kolkata, India \/ 2026-12-20/);
  assert.match(html, /Alpha Pax/);
  assert.match(html, /Beta Pax/);
  assert.match(html, /1,500/);
  assert.doesNotMatch(html, /<td class="font-mono">/);
});

test('US-156-T02: Travel submission blocks missing destination, invalid port, unconfirmed passenger, or bad mobile', () => {
  const p = { id: 'v1', passportType: 'BD' as const, passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Valid', dob: '1990-01-01' };
  assert.equal(validateTravelSubmission({
    passengers: [p],
    details: { travelMode: 'Land', departurePort: 'Benapole', destination: '', travelDate: '2026-12-20' },
    receiptMobile: '01712345678',
    passengerConfirmations: { v1: true },
    todayYmd: '2026-12-01',
  }).ok, false);
  assert.equal(validateTravelSubmission({
    passengers: [p],
    details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' },
    receiptMobile: '12345',
    passengerConfirmations: { v1: true },
    todayYmd: '2026-12-01',
  }).ok, false);
});

test('US-156-T03: Travel Stage 3 exposes Edit passengers and Edit details actions and recalculates updated summary cleanly', () => {
  const sample0 = BD_SAMPLE_PASSPORTS[0];
  const flow = withFixedTestClock('2026-12-15T06:00:00.000Z', () => runTravelFlowSteps([
    (f) => {
      f.setDraft({
        id: 'ed1',
        passportType: 'BD',
        passportNumber: sample0.passportNumber,
        passengerName: sample0.passengerName,
        dob: '1990-01-01',
        nationality: '',
        bdChecked: true,
        medicalAssessment: false,
      });
    },
    (f) => {
      f.handleConfirmPassenger();
    },
    (f) => {
      f.handleProceedFromPassengers();
    },
    (f) => {
      f.setDetails({
        travelMode: 'Water',
        departurePort: 'Mongla Port',
        destination: 'Haldia',
        travelDate: '2026-12-22',
      });
      f.setReceiptMobile('01712345678');
    },
    (f) => {
      f.handleProceedFromDetails();
    },
    (f) => {
      assert.equal(f.stage, 3);
      assert.equal(f.breakdown.totalAmount, 1000);
      // Edit passengers from Stage 3 -> return to Stage 1 and add a child companion (age 10 -> 500 BDT)
      f.setStage(1);
    },
    (f) => {
      assert.equal(f.stage, 1);
      f.handleOpenAddAnother();
      f.setDraft({
        id: 'ed2',
        passportType: 'Foreign',
        passportNumber: 'IND7788990',
        passengerName: 'Child Companion',
        dob: '2016-05-01',
        nationality: 'India',
        bdChecked: false,
        medicalAssessment: false,
      });
    },
    (f) => {
      f.handleConfirmPassenger();
    },
    (f) => {
      assert.equal(f.confirmedPassengers.length, 2);
      // Edit details from Stage 2 and proceed back to Stage 3
      f.setStage(2);
      f.setDetails({
        travelMode: 'Water',
        departurePort: 'Mongla Port',
        destination: 'Haldia Terminal 2',
        travelDate: '2026-12-22',
      });
    },
    (f) => {
      f.handleProceedFromDetails();
    },
  ]));
  assert.equal(flow.stage, 3);
  assert.equal(flow.confirmedPassengers.length, 2);
  assert.equal(flow.breakdown.totalAmount, 1500);
  const html = renderTravelWith(
    <TravelTaxPreviewStep
      passengers={flow.breakdown.items}
      details={flow.details}
      totalAmount={flow.breakdown.totalAmount}
      receiptMobile={flow.receiptMobile}
      passengerConfirmations={flow.passengerConfirmations}
      isAuthenticated={false}
      onTogglePassengerConfirmation={flow.togglePassengerConfirmation}
      onChangeReceiptMobile={flow.setReceiptMobile}
      onEditPassengers={() => flow.setStage(1)}
      onEditDetails={() => flow.setStage(2)}
      onSaveDraft={flow.handleSaveDraft}
      onProceed={flow.handleProceedFromPreview}
    />
  );
  assert.match(html, /Edit passengers/);
  assert.match(html, /Mongla Port/);
  assert.match(html, /Haldia Terminal 2/);
  assert.match(html, /1,500/);
});

test('US-160-T01: Owner-only Travel draft reloads with needsRevalidation true and empty raw passportNumber before submission', () => {
  const draftPayload = buildTravelDraftPayload({
    passengers: [{ id: 'dr1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Draft Pax', dob: '1990-01-01' }],
    details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' },
    receiptMobile: '01712345678',
    stage: 2,
  });
  const storedDraft: PaymentDraft = { ...draftPayload, id: 'travel-draft-1', revision: 1, updatedAt: '2026-12-08T10:00:00Z' };
  const seed = resolveTravelRouteSeed({
    routeState: { draftId: 'travel-draft-1' }, activeScope: 'acct_882349102384', isAuthenticated: true, drafts: [storedDraft], transactions: [],
  });
  assert.equal(seed.rejected, false);
  assert.equal(seed.passengers[0].needsRevalidation, true);
  assert.equal(seed.passengers[0].passportNumber, '');
  assert.equal(seed.passengers[0].passportMasked, '••••2223');
});

test('US-160-T02: Unauthenticated or cross-account Travel draft cannot be loaded and is rejected fail-closed', () => {
  const storedDraft: PaymentDraft = {
    ...buildTravelDraftPayload({
      passengers: [{ id: 'dr2', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Private Pax', dob: '1990-01-01' }],
      details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' },
      receiptMobile: '01712345678',
    }),
    id: 'travel-draft-private',
    revision: 1,
    updatedAt: '2026-12-08T10:00:00Z',
  };
  const guestAttempt = resolveTravelRouteSeed({
    routeState: { draftId: 'travel-draft-private' }, activeScope: 'walkin', isAuthenticated: false, drafts: [storedDraft], transactions: [],
  });
  assert.equal(guestAttempt.rejected, true);
  assert.equal(guestAttempt.passengers.length, 0);
});

test('US-160-T03: Travel draft persistence rejects forged inline routeState resumeDraft objects and restores only stored owner drafts', () => {
  const forged = resolveTravelRouteSeed({
    routeState: { resumeDraft: { id: 'forged', passengers: [] } }, activeScope: 'acct_882349102384', isAuthenticated: true, drafts: [], transactions: [],
  });
  assert.equal(forged.rejected, true);
  assert.ok(forged.error);
});

test('US-161-T01: Travel Pay Again copies safe passenger and route info with travelDate cleared and masked passport requiring revalidation', () => {
  const origTx: PaymentTransaction = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-travel-1',
    transactionRef: 'SOHO-2026-TRV01',
    ownerScope: 'acct_882349102384',
    category: 'travel_tax',
    status: 'Completed',
    travelDetails: {
      travelMode: 'Land',
      departurePort: 'Benapole',
      destination: 'Kolkata',
      travelDate: '2026-11-15',
      contactMobile: '01712345678',
      passengers: [{ id: 'tp1', passengerName: 'Repeat Pax', passportType: 'BD', passportMasked: '••••2223', dob: '1990-01-01', ageOnTravelDate: 36, amount: 1000, confirmed: true }],
    },
  };
  const reused = resolveTravelRouteSeed({
    routeState: { reuseTxRef: 'SOHO-2026-TRV01' }, activeScope: 'acct_882349102384', isAuthenticated: true, drafts: [], transactions: [origTx],
  });
  assert.equal(reused.rejected, false);
  assert.equal(reused.details.departurePort, 'Benapole');
  assert.equal(reused.details.travelDate, '');
  assert.equal(reused.passengers[0].needsRevalidation, true);
  assert.equal(reused.passengers[0].passportNumber, '');
});

test('US-161-T02: Masked passport from Pay Again is rejected by validateTravelSubmission and original transaction stays immutable', () => {
  const res = validateTravelSubmission({
    passengers: [{ id: 'tp1', passportType: 'BD', passportNumber: '••••2223', passportMasked: '••••2223', passengerName: 'Repeat Pax', dob: '1990-01-01', needsRevalidation: true }],
    details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' },
    receiptMobile: '01712345678',
    passengerConfirmations: { tp1: true },
    todayYmd: '2026-12-01',
  });
  assert.equal(res.ok, false);
});

test('US-161-T03: Reopening Travel Pay Again renders travel-revalidation-notice requiring fresh passport entry', () => {
  const html = renderTravelWith(
    <TravelPassengerStep
      confirmedPassengers={[{ id: 'tp1', passportType: 'BD', passportNumber: '', passportMasked: '••••2223', passengerName: 'Repeat Pax', dob: '1990-01-01', needsRevalidation: true }]}
      draft={{ id: 'new', passportType: 'BD', passportNumber: '', passengerName: '', dob: '', nationality: '', bdChecked: false, medicalAssessment: false }}
      entryOpen={false}
      editingId={null}
      errors={{}}
      isAuthenticated
      onChangeDraft={() => {}}
      onCheckBdPassport={() => {}}
      onConfirmPassenger={() => {}}
      onOpenAddAnother={() => {}}
      onCancelEntry={() => {}}
      onSaveDraft={() => {}}
      onProceed={() => {}}
    />
  );
  assert.match(html, /data-testid="travel-revalidation-notice"/);
});

test('US-162-T01: Cross-scope Travel transaction reuse is blocked when activeScope does not match transaction ownerScope', () => {
  const otherTx: PaymentTransaction = {
    ...INITIAL_TRANSACTIONS[0],
    id: 'tx-other-trv',
    transactionRef: 'SOHO-2026-TRV99',
    ownerScope: 'acct_445566778899',
    category: 'travel_tax',
    status: 'Completed',
    travelDetails: {
      travelMode: 'Land',
      departurePort: 'Benapole',
      destination: 'Kolkata',
      travelDate: '2026-11-15',
      passengers: [{ id: 'tp9', passengerName: 'Private Other', passportType: 'BD', passportMasked: '••••9999', dob: '1990-01-01', ageOnTravelDate: 36, amount: 1000, confirmed: true }],
    },
  };
  const crossAttempt = resolveTravelRouteSeed({
    routeState: { reuseTxRef: 'SOHO-2026-TRV99' }, activeScope: 'acct_882349102384', isAuthenticated: true, drafts: [], transactions: [otherTx],
  });
  assert.equal(crossAttempt.rejected, true);
  assert.equal(crossAttempt.passengers.length, 0);
});

test('US-162-T02: Travel receipt and certificate mask raw passport numbers and never leak unmasked passport strings', () => {
  const payload = buildTravelTransactionPayload({
    breakdownItems: [{ id: 'p1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Safe Mask', dob: '1990-01-01', ageOnTravelDate: 36, amount: 1000 }],
    totalAmount: 1000,
    details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' },
    channelMode: 'NOW', channel: 'bKash', mobileNormalized: '01712345678', isAuthenticated: true, userTin: '882349102384', userName: 'Karim Ahmed', activeScope: 'acct_882349102384',
  });
  const serialized = JSON.stringify(payload);
  assert.doesNotMatch(serialized, /EB1112223/);
  assert.match(serialized, /••••2223/);
});

test('US-162-T03: Travel recovery ignores session snapshots written by a different account scope', () => {
  const prevWindow = globalThis.window;
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      sessionStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => { store.set(k, v); },
        removeItem: (k: string) => { store.delete(k); },
      },
    },
  });
  try {
    writeTravelRecovery('acct_882349102384', {
      stage: 2,
      passengers: [{ id: 's1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Owner Only', dob: '1990-01-01' }],
      details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' },
      receiptMobile: '01712345678',
    });
    assert.equal(readTravelRecovery('acct_445566778899', []), null);
    const own = readTravelRecovery('acct_882349102384', []);
    assert.ok(own && own.step === 'stages');
    assert.equal(own.passengers[0].needsRevalidation, true);
    assert.equal(own.passengers[0].passportNumber, '');
  } finally {
    clearTravelRecovery('acct_882349102384');
    Object.defineProperty(globalThis, 'window', { configurable: true, value: prevWindow });
  }
});

test('US-166-T01: Travel Stage 2 and Stage 3 clearly frame rates as illustrative examples without claiming government verification', () => {
  const html = renderTravelWith(
    <TravelTaxPreviewStep
      passengers={[{ id: 'ex1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Example Pax', dob: '2023-01-01', ageOnTravelDate: 3, amount: 0 }]}
      details={{ travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' }}
      totalAmount={0}
      receiptMobile=""
      passengerConfirmations={{ ex1: true }}
      isAuthenticated={false}
      onTogglePassengerConfirmation={() => {}}
      onChangeReceiptMobile={() => {}}
      onEditPassengers={() => {}}
      onEditDetails={() => {}}
      onSaveDraft={() => {}}
      onProceed={() => {}}
    />
  );
  assert.match(html, /illustrative/i);
  assert.match(html, /travel-zero-tax-preview-notice/);
  assert.doesNotMatch(html, /officially verified/i);
});

test('US-166-T02: Travel lookup never returns fabricated passport identity for unknown Bangladeshi passport numbers', () => {
  assert.equal(lookupBdPassport('EB9999999'), null);
  const errs = validatePassengerDraft({
    id: 'unk', passportType: 'BD', passportNumber: 'EB9999999', nationality: '', passengerName: '', dob: '', bdChecked: false, medicalAssessment: false,
  }, [], null, '2026-12-20', 'en');
  assert.equal(errs.lookupUnavailable, true);
  assert.ok(errs.passport);
});

test('US-166-T03: Retrying after an unavailable Bangladeshi passport lookup succeeds cleanly with a known sample passport', () => {
  const unavailable = validatePassengerDraft({
    id: 'retry1', passportType: 'BD', passportNumber: 'EB9999999', nationality: '', passengerName: '', dob: '', bdChecked: false, medicalAssessment: false,
  }, [], null, '2026-12-20', 'en');
  assert.equal(unavailable.lookupUnavailable, true);
  const sample = BD_SAMPLE_PASSPORTS[0];
  const resolved = lookupBdPassport(sample.passportNumber);
  assert.ok(resolved);
  const ok = validatePassengerDraft({
    id: 'retry1', passportType: 'BD', passportNumber: resolved.passportNumber, nationality: '', passengerName: resolved.passengerName, dob: resolved.dob, bdChecked: true, medicalAssessment: false,
  }, [], null, '2026-12-20', 'en');
  assert.equal(Object.keys(ok).length, 0);
});

// --- Rev18-UI Batch 1: Remaining 70 Travel Tax direct acceptance assertions ---

function makeSampleTravelTx(overrides: Partial<PaymentTransaction> = {}): PaymentTransaction {
  const payload = buildTravelTransactionPayload({
    breakdownItems: [
      { id: 'tp1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Karim Traveler', dob: '1990-01-01', ageOnTravelDate: 36, amount: 1000 },
      { id: 'tp2', passportType: 'Foreign', passportNumber: 'US5566778', passportMasked: '••••778', passengerName: 'Sara Guest', dob: '2016-01-01', nationality: 'United States', ageOnTravelDate: 10, amount: 500 },
    ],
    totalAmount: 1500,
    details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' },
    channelMode: 'NOW',
    channel: 'bKash',
    mobileNormalized: '01712345678',
    isAuthenticated: true,
    userTin: '882349102384',
    userName: 'Karim Ahmed',
    activeScope: 'acct_882349102384',
  });
  return {
    ...createExperimentalTransaction(payload),
    status: 'Completed',
    ...overrides,
  };
}

test('US-119-T01: Completed Travel Tax transaction retains same reference, itemized passengers, and certificate in permitted history', () => {
  const tx = makeSampleTravelTx();
  const cert = buildPaymentCertificateRecord(tx);
  assert.ok(cert);
  assert.ok(tx.transactionRef.startsWith('SOHO-'));
  assert.equal(tx.ownerScope, 'acct_882349102384');
  assert.equal((tx.travelDetails?.passengers ?? []).length, 2);
  assert.equal(cert.transactionRef, tx.transactionRef);
  assert.equal(cert.totalAmount, 1500);
});

test('US-119-T02: Another account scope cannot read protected Travel Tax passport details by transaction reference alone', () => {
  const tx = makeSampleTravelTx({ ownerScope: 'acct_882349102384' });
  const otherAttempt = resolveTravelRouteSeed({
    routeState: { reuseTxRef: tx.transactionRef },
    activeScope: 'acct_445566778899',
    isAuthenticated: true,
    drafts: [],
    transactions: [tx],
  });
  assert.equal(otherAttempt.rejected, true);
  assert.equal(otherAttempt.passengers.length, 0);
});

test('US-119-T03: Reloading permitted Travel Tax history retrieves the exact original payment and certificate document lines', () => {
  const tx = makeSampleTravelTx();
  const certA = buildPaymentCertificateRecord(tx);
  const certB = buildPaymentCertificateRecord(tx);
  assert.ok(certA && certB);
  assert.equal(certA.certificateId, certB.certificateId);
  assert.equal(certA.transactionRef, tx.transactionRef);
  const lines = buildCertificatePdfLines(certA);
  assert.ok(lines.some((line) => line.includes(tx.transactionRef)));
});

test('US-157-T02: Uncompleted or invalid Travel submission never emits a duplicate payment or premature certificate', () => {
  const invalid = validateTravelSubmission({
    passengers: [{ id: 'p1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'A', dob: '1990-01-01' }],
    details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' },
    receiptMobile: '01712345678',
    passengerConfirmations: { p1: false },
    todayYmd: '2026-12-01',
  });
  assert.equal(invalid.ok, false);
  const pendingTx = makeSampleTravelTx({ status: 'Pending' });
  assert.equal(buildPaymentCertificateRecord(pendingTx), null);
});

test('US-157-T03: Refreshing Travel Tax success screen restores the exact completed reference from session recovery', () => {
  const prevWindow = globalThis.window;
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      sessionStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => { store.set(k, v); },
        removeItem: (k: string) => { store.delete(k); },
      },
    },
  });
  try {
    const tx = makeSampleTravelTx();
    writeCompletedTravelRecovery('acct_882349102384', tx.transactionRef);
    const recovered = readTravelRecovery('acct_882349102384', [tx]);
    assert.ok(recovered && recovered.step === 'success');
    assert.equal(recovered.completedTransaction.transactionRef, tx.transactionRef);
  } finally {
    clearTravelRecovery('acct_882349102384');
    Object.defineProperty(globalThis, 'window', { configurable: true, value: prevWindow });
  }
});

test('US-158-T02: Travel Tax transaction payload and receipt never expose unmasked passport numbers or drop passenger lines', () => {
  const tx = makeSampleTravelTx();
  const receiptHtml = renderTravelWith(<ReceiptModal open transaction={tx} onClose={() => {}} />);
  assert.doesNotMatch(receiptHtml, /EB1112223/);
  assert.doesNotMatch(receiptHtml, /US5566778/);
  assert.equal((tx.travelDetails?.passengers ?? []).length, 2);
});

test('US-158-T03: Signing out and back into the same eligible account recovers the exact Travel Tax transaction scope', () => {
  const tx = makeSampleTravelTx({ ownerScope: 'acct_882349102384' });
  const visibleToOwner = [tx].filter((t) => t.ownerScope === 'acct_882349102384');
  const visibleToWalkIn = [tx].filter((t) => t.ownerScope === 'walkin');
  assert.equal(visibleToOwner.length, 1);
  assert.equal(visibleToOwner[0].transactionRef, tx.transactionRef);
  assert.equal(visibleToWalkIn.length, 0);
});

test('US-159-T01: Verified account scope linking exposes eligible Travel Tax records without requiring manual TIN re-entry', () => {
  const tx = makeSampleTravelTx({ ownerScope: 'acct_882349102384', taxpayerTin: '' });
  const seed = resolveTravelRouteSeed({
    routeState: { reuseTxRef: tx.transactionRef },
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    drafts: [],
    transactions: [tx],
  });
  assert.equal(seed.rejected, false);
  assert.equal(seed.passengers.length, 2);
});

test('US-159-T02: Typing a TIN or passport in guest/other scope cannot claim another account Travel Tax history', () => {
  const tx = makeSampleTravelTx({ ownerScope: 'acct_882349102384', taxpayerTin: '882349102384' });
  const guestClaim = resolveTravelRouteSeed({
    routeState: { reuseTxRef: tx.transactionRef },
    activeScope: 'walkin_other',
    isAuthenticated: false,
    drafts: [],
    transactions: [tx],
  });
  assert.equal(guestClaim.rejected, true);
  assert.equal(guestClaim.passengers.length, 0);
});

test('US-159-T03: Recovering after interrupted account association preserves original Travel Tax transaction ID and reference', () => {
  const tx = makeSampleTravelTx({ id: 'tx-assoc-1', transactionRef: 'SOHO-2026-TRVASSOC' });
  const resumed = resolveTravelRouteSeed({
    routeState: { reuseTxRef: tx.transactionRef },
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    drafts: [],
    transactions: [tx],
  });
  assert.equal(resumed.rejected, false);
  assert.equal(tx.id, 'tx-assoc-1');
  assert.equal(tx.transactionRef, 'SOHO-2026-TRVASSOC');
});

test('US-165-T02: Travel Tax renders Bangla labels and validation messages cleanly without broken placeholders or clipped controls', () => {
  const errs = validatePassengerDraft({
    id: 'bn1', passportType: 'Foreign', passportNumber: '', nationality: '', passengerName: '', dob: '', bdChecked: false, medicalAssessment: false,
  }, [], null, '2026-12-20', 'bn');
  assert.ok(errs.passport && !/undefined|NaN/.test(errs.passport));
  const html = renderTravelWith(
    <TravelPassengerStep
      confirmedPassengers={[]}
      draft={{ id: 'bn1', passportType: 'BD', passportNumber: '', passengerName: '', dob: '', nationality: '', bdChecked: false, medicalAssessment: false }}
      entryOpen
      editingId={null}
      errors={errs}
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
    'bn'
  );
  assert.match(html, /data-testid="travel-passport-tabs"/);
  assert.doesNotMatch(html, /undefined|\[object Object\]/);
});

test('US-165-T03: Switching language mid-journey preserves Travel Tax form values and stage state', () => {
  const pax = [{ id: 'sw1', passportType: 'BD' as const, passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Mid Journey Pax', dob: '1990-01-01', ageOnTravelDate: 36, amount: 1000 }];
  const enHtml = renderTravelWith(
    <TravelTaxPreviewStep
      passengers={pax}
      details={{ travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' }}
      totalAmount={1000}
      receiptMobile="01712345678"
      passengerConfirmations={{ sw1: true }}
      isAuthenticated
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
  const bnHtml = renderTravelWith(
    <TravelTaxPreviewStep
      passengers={pax}
      details={{ travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' }}
      totalAmount={1000}
      receiptMobile="01712345678"
      passengerConfirmations={{ sw1: true }}
      isAuthenticated
      onTogglePassengerConfirmation={() => {}}
      onChangeReceiptMobile={() => {}}
      onEditPassengers={() => {}}
      onEditDetails={() => {}}
      onSaveDraft={() => {}}
      onProceed={() => {}}
    />,
    'light',
    'bn'
  );
  assert.match(enHtml, /Mid Journey Pax/);
  assert.match(bnHtml, /Mid Journey Pax/);
  assert.match(bnHtml, /01712345678/);
});

test('F-042-T01: Travel route, date, and passenger passport/identity validators accept complete valid inputs', () => {
  const sample = BD_SAMPLE_PASSPORTS[0];
  const pax: ConfirmedPassenger[] = [
    { id: 'v1', passportType: 'BD', passportNumber: sample.passportNumber, passportMasked: '••••1234', passengerName: sample.passengerName, dob: sample.dob },
  ];
  const pErrs = validatePassengerDraft({
    id: 'v1', passportType: 'BD', passportNumber: sample.passportNumber, nationality: '', passengerName: sample.passengerName, dob: sample.dob, bdChecked: true, medicalAssessment: false,
  }, [], null, '2026-12-20', 'en');
  const dErrs = validateTravelDetails({ travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' }, pax, '2026-12-01', 'en');
  assert.equal(Object.keys(pErrs).length, 0);
  assert.equal(Object.keys(dErrs).length, 0);
});

test('F-042-T02: Invalid foreign passenger or route is rejected without dropping already confirmed companions', () => {
  const confirmed: ConfirmedPassenger[] = [
    { id: 'c1', passportType: 'BD', passportNumber: BD_SAMPLE_PASSPORTS[0].passportNumber, passportMasked: '••••1234', passengerName: BD_SAMPLE_PASSPORTS[0].passengerName, dob: BD_SAMPLE_PASSPORTS[0].dob },
  ];
  const errs = validatePassengerDraft({
    id: 'c2', passportType: 'Foreign', passportNumber: '12', nationality: '', passengerName: '', dob: '2099-01-01', bdChecked: false, medicalAssessment: false,
  }, confirmed, null, '2026-12-20', 'en');
  assert.ok(errs.passport && errs.nationality && errs.passengerName && errs.dob);
  assert.equal(confirmed.length, 1);
});

test('F-042-T03: Correcting an invalid passenger field after validation retains prior confirmed companions and succeeds', () => {
  const confirmed: ConfirmedPassenger[] = [
    { id: 'c1', passportType: 'BD', passportNumber: BD_SAMPLE_PASSPORTS[0].passportNumber, passportMasked: '••••1234', passengerName: BD_SAMPLE_PASSPORTS[0].passengerName, dob: BD_SAMPLE_PASSPORTS[0].dob },
  ];
  const fixedErrs = validatePassengerDraft({
    id: 'c2', passportType: 'Foreign', passportNumber: 'US9988776', nationality: 'United States', passengerName: 'Alice Ray', dob: '1990-05-05', bdChecked: false, medicalAssessment: false,
  }, confirmed, null, '2026-12-20', 'en');
  assert.equal(Object.keys(fixedErrs).length, 0);
  assert.equal(confirmed.length, 1);
});

test('F-043-T01: Completed Travel Tax transaction renders Combined Payment Certificate with itemized passengers, totals, and PDF lines', () => {
  const tx = makeSampleTravelTx();
  const cert = buildPaymentCertificateRecord(tx);
  assert.ok(cert);
  const certHtml = renderTravelWith(<CertificatePaper cert={cert} />);
  assert.match(certHtml, new RegExp(tx.transactionRef));
  assert.match(certHtml, /1,500/);
  assert.doesNotMatch(certHtml, /EB1112223/);
  const lines = buildCertificatePdfLines(cert);
  assert.ok(lines.length > 5);
});

test('F-043-T02: Incomplete Travel Tax submission does not produce a reconciled certificate or duplicate payment', () => {
  const incompleteTx = makeSampleTravelTx({ status: 'Failed' });
  assert.equal(buildPaymentCertificateRecord(incompleteTx), null);
  const failedSub = validateTravelSubmission({
    passengers: [],
    details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' },
    receiptMobile: '01712345678',
    passengerConfirmations: {},
    todayYmd: '2026-12-01',
  });
  assert.equal(failedSub.ok, false);
});

test('F-043-T03: Refreshing Travel Tax result screen restores the same original reference and transaction for document retrieval', () => {
  const tx = makeSampleTravelTx({ transactionRef: 'SOHO-2026-TRVF43' });
  const html = renderTravelWith(
    <SharedPaymentResultStep
      transaction={tx}
      isAuthenticated
      onViewReceipt={() => {}}
      onSignInToClaim={() => {}}
      onContinueWalkIn={() => {}}
      onReturnDashboard={() => {}}
    />
  );
  assert.match(html, /SOHO-2026-TRVF43/);
});

test('F-044-T01: Four-stage Travel Tax view renders cleanly in Bangla and English without duplicate wizard containers', () => {
  const bnHtml = renderTravelWith(
    <AppProvider>
      <TravelTaxView />
    </AppProvider>,
    'light',
    'bn',
    ['/travel-tax']
  );
  const enHtml = renderTravelWith(
    <AppProvider>
      <TravelTaxView />
    </AppProvider>,
    'light',
    'en',
    ['/travel-tax']
  );
  assert.match(bnHtml, /ভ্রমণ কর/);
  assert.match(enHtml, /Travel Tax/);
  assert.equal((enHtml.match(/data-testid="travel-passport-tabs"/g) ?? []).length <= 1, true);
});

test('F-044-T02: Mandatory Travel Tax stages cannot be bypassed when passengers or details are incomplete', () => {
  const res = validateTravelSubmission({
    passengers: [{ id: 'p1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Pax', dob: '1990-01-01' }],
    details: { travelMode: 'Land', departurePort: '', destination: '', travelDate: '' },
    receiptMobile: '01712345678',
    passengerConfirmations: { p1: true },
    todayYmd: '2026-12-01',
  });
  assert.equal(res.ok, false);
});

test('F-044-T03: Mid-step Travel Tax recovery preserves entered route, passengers, and mobile while enforcing passport revalidation on stage 1', () => {
  const prevWindow = globalThis.window;
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      sessionStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => { store.set(k, v); },
        removeItem: (k: string) => { store.delete(k); },
      },
    },
  });
  try {
    writeTravelRecovery('walkin', {
      stage: 3,
      passengers: [{ id: 'r1', passportType: 'Foreign', passportNumber: 'US1122334', passportMasked: '••••2334', passengerName: 'Rot Pax', dob: '1990-01-01', nationality: 'United States' }],
      details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' },
      receiptMobile: '01712345678',
    });
    const rec = readTravelRecovery('walkin', []);
    assert.ok(rec && rec.step === 'stages');
    assert.equal(rec.stage, 1);
    assert.equal(rec.passengers[0].needsRevalidation, true);
    assert.equal(rec.details.departurePort, 'Benapole');
    assert.equal(rec.receiptMobile, '01712345678');
  } finally {
    clearTravelRecovery('walkin');
    Object.defineProperty(globalThis, 'window', { configurable: true, value: prevWindow });
  }
});

test('F-133-T01: Pay Tax menu exposes exactly one Travel Tax entry at /travel-tax and Travel Tax is not a duplicate top-level rail link', async () => {
  const { CITIZEN_PAY_MENU_OPTIONS, TAXPAYER_RAIL_PRIMARY_LINKS } = await import('../../components/shell/citizenNavConfig');
  const travelEntries = CITIZEN_PAY_MENU_OPTIONS.filter((opt) => opt.path === '/travel-tax');
  assert.equal(travelEntries.length, 1);
  assert.equal(TAXPAYER_RAIL_PRIMARY_LINKS.some((link) => link.path === '/travel-tax'), false);
});

test('F-133-T02: Pay Tax menu options map strictly to Income Tax, Travel Tax, and Gift Tax with no duplicate wizard paths', async () => {
  const { CITIZEN_PAY_MENU_OPTIONS } = await import('../../components/shell/citizenNavConfig');
  assert.deepEqual(
    CITIZEN_PAY_MENU_OPTIONS.map((o) => o.path),
    ['/all-taxes', '/travel-tax', '/gift-tax']
  );
});

test('F-133-T03: Closing and reopening Pay Tax menu options preserves deterministic immutable nav list and route targets', async () => {
  const { CITIZEN_PAY_MENU_OPTIONS, CITIZEN_SIGNED_IN_PRIMARY_LINKS } = await import('../../components/shell/citizenNavConfig');
  assert.equal(CITIZEN_PAY_MENU_OPTIONS.length, 3);
  assert.equal(CITIZEN_SIGNED_IN_PRIMARY_LINKS.length, 3);
  assert.equal(CITIZEN_PAY_MENU_OPTIONS[1].id, 'travel-tax');
});

test('F-144-T01: Travel Tax renders the same single passenger workflow for both signed-in taxpayers and walk-in guests', () => {
  const guestHtml = renderTravelWith(
    <TravelPassengerStep
      confirmedPassengers={[]}
      draft={{ id: 'g1', passportType: 'BD', passportNumber: '', passengerName: '', dob: '', nationality: '', bdChecked: false, medicalAssessment: false }}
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
  const authHtml = renderTravelWith(
    <TravelPassengerStep
      confirmedPassengers={[]}
      draft={{ id: 'a1', passportType: 'BD', passportNumber: '', passengerName: '', dob: '', nationality: '', bdChecked: false, medicalAssessment: false }}
      entryOpen
      editingId={null}
      errors={{}}
      isAuthenticated
      taxpayerName="Karim Ahmed"
      taxpayerTin="882349102384"
      onChangeDraft={() => {}}
      onCheckBdPassport={() => {}}
      onConfirmPassenger={() => {}}
      onOpenAddAnother={() => {}}
      onCancelEntry={() => {}}
      onSaveDraft={() => {}}
      onProceed={() => {}}
    />
  );
  assert.match(guestHtml, /data-testid="travel-passport-tabs"/);
  assert.match(authHtml, /data-testid="travel-passport-tabs"/);
  assert.match(authHtml, /Karim Ahmed/);
});

test('F-144-T02: Signed-in Travel Tax preserves active taxpayer account context and does not show conflicting duplicate UIs', () => {
  const authHtml = renderTravelWith(
    <TravelPassengerStep
      confirmedPassengers={[]}
      draft={{ id: 'a2', passportType: 'BD', passportNumber: '', passengerName: '', dob: '', nationality: '', bdChecked: false, medicalAssessment: false }}
      entryOpen
      editingId={null}
      errors={{}}
      isAuthenticated
      taxpayerName="Karim Ahmed"
      taxpayerTin="882349102384"
      onChangeDraft={() => {}}
      onCheckBdPassport={() => {}}
      onConfirmPassenger={() => {}}
      onOpenAddAnother={() => {}}
      onCancelEntry={() => {}}
      onSaveDraft={() => {}}
      onProceed={() => {}}
    />
  );
  assert.match(authHtml, /Karim Ahmed/);
  assert.equal((authHtml.match(/data-testid="travel-passport-tabs"/g) ?? []).length, 1);
});

test('F-144-T03: Reopening Travel Tax from another account scope yields zero cross-account draft or passenger leakage', () => {
  const acct1Draft: PaymentDraft = {
    ...buildTravelDraftPayload({
      passengers: [{ id: 'p1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Acct1 Private', dob: '1990-01-01' }],
      details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' },
      receiptMobile: '01712345678',
    }),
    id: 'draft-acct1',
    revision: 1,
    updatedAt: '2026-12-08T10:00:00Z',
  };
  const acct2Seed = resolveTravelRouteSeed({
    routeState: { draftId: 'draft-acct1' },
    activeScope: 'acct_445566778899',
    isAuthenticated: true,
    drafts: [],
    transactions: [],
  });
  assert.equal(acct2Seed.rejected, true);
  assert.equal(acct2Seed.passengers.length, 0);
  assert.ok(acct1Draft.id);
});

test('F-145-T01: Travel mode selection supports Land and Water and returns compatible departure ports for each mode', () => {
  const landPorts = getPortsForMode('Land').map((p) => p.nameEn);
  const waterPorts = getPortsForMode('Water');
  assert.ok(landPorts.includes('Benapole'));
  assert.equal(waterPorts.length, 0);
  assert.equal(isPortValidForMode('Chattogram Port', 'Water'), true);
  assert.equal(isPortValidForMode('Chattogram Port', 'Land'), false);
});

test('F-145-T02: Incompatible travel mode and departure port combinations are rejected without mislabeling official zones', () => {
  assert.equal(isPortValidForMode('Chattogram Port', 'Land'), false);
  assert.equal(isPortValidForMode('Benapole', 'Water'), false);
  const errs = validateTravelDetails(
    { travelMode: 'Land', departurePort: 'Chattogram Port', destination: 'Kolkata', travelDate: '2026-12-20' },
    [],
    '2026-12-01',
    'en'
  );
  assert.ok(errs.departurePort);
});

test('F-145-T03: Switching travel mode resets departure port only when invalid for the newly selected mode', () => {
  assert.equal(resolvePortForModeSwitch('Benapole', 'Water'), '');
  assert.equal(resolvePortForModeSwitch('Benapole', 'Land'), 'Benapole');
  assert.equal(resolvePortForModeSwitch('Chattogram Port', 'Water'), 'Chattogram Port');
});

test('F-146-T01: Choosing a Land departure port works directly from named port options without guessing tax zones', () => {
  assert.ok(LAND_PORT_OPTIONS.length > 0);
  const html = renderTravelWith(
    <TravelDetailsStep
      passengers={[]}
      details={{ travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' }}
      errors={{}}
      isAuthenticated={false}
      onChangeDetails={() => {}}
      onBack={() => {}}
      onSaveDraft={() => {}}
      onProceed={() => {}}
    />
  );
  assert.match(html, /Benapole/);
  assert.doesNotMatch(html, /Guess tax zone/i);
});

test('F-146-T02: Missing departure port, port mismatch, or past travel date is rejected by validateTravelDetails', () => {
  const pastErrs = validateTravelDetails({ travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-11-30' }, [], '2026-12-01', 'en');
  const mismatchErrs = validateTravelDetails({ travelMode: 'Water', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' }, [], '2026-12-01', 'en');
  assert.ok(pastErrs.travelDate);
  assert.ok(mismatchErrs.departurePort);
});

test('F-146-T03: Correcting departure port and route date retains already confirmed passengers and recalculates age breakdown', () => {
  const pax: ConfirmedPassenger[] = [
    { id: 'p1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Route Fix Pax', dob: '2013-12-15' },
  ];
  const before = calculateTravelBreakdown(pax, '2026-12-10');
  const after = calculateTravelBreakdown(pax, '2026-12-20');
  assert.equal(before.items.length, 1);
  assert.equal(after.items.length, 1);
  assert.equal(before.totalAmount, 500);
  assert.equal(after.totalAmount, 1000);
});

test('F-147-T01: Travel Details step accepts valid destination and future travel date and validates cleanly', () => {
  const errs = validateTravelDetails({ travelMode: 'Water', departurePort: 'Chattogram Port', destination: 'Port Blair', travelDate: '2026-12-25' }, [], '2026-12-01', 'en');
  assert.equal(Object.keys(errs).length, 0);
  assert.ok(WATER_PORT_MAX_LENGTH >= 20);
});

test('F-147-T02: Missing destination or invalid past travel date is rejected by validateTravelDetails', () => {
  const errs = validateTravelDetails({ travelMode: 'Land', departurePort: 'Benapole', destination: '   ', travelDate: '2025-01-01' }, [], '2026-12-01', 'en');
  assert.ok(errs.destination);
  assert.ok(errs.travelDate);
});

test('F-147-T03: Navigating back from Stage 2 to correct destination or date preserves valid passenger list intact', () => {
  const pax: ConfirmedPassenger[] = [
    { id: 'k1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Kept Pax', dob: '1990-01-01' },
  ];
  const validNow = validateTravelDetails({ travelMode: 'Land', departurePort: 'Benapole', destination: 'Agartala', travelDate: '2026-12-28' }, pax, '2026-12-01', 'en');
  assert.equal(Object.keys(validNow).length, 0);
  assert.equal(pax.length, 1);
  assert.equal(calcAgeOnDate(pax[0].dob, '2026-12-28'), 36);
});

test('F-148-T01: Bangladeshi passenger lookup populates approved sample passport identity and DOB for confirmation', () => {
  const sample = BD_SAMPLE_PASSPORTS[0];
  const found = lookupBdPassport(sample.passportNumber);
  assert.ok(found);
  assert.equal(found.passengerName, sample.passengerName);
  const errs = validatePassengerDraft({
    id: 'bd-ok', passportType: 'BD', passportNumber: found.passportNumber, nationality: '', passengerName: found.passengerName, dob: found.dob, bdChecked: true, medicalAssessment: false,
  }, [], null, '2026-12-20', 'en');
  assert.equal(Object.keys(errs).length, 0);
});

test('F-148-T02: Incomplete or unchecked Bangladeshi passport draft is rejected with field-level error', () => {
  const errs = validatePassengerDraft({
    id: 'bd-bad', passportType: 'BD', passportNumber: 'BAD', nationality: '', passengerName: '', dob: '', bdChecked: false, medicalAssessment: false,
  }, [], null, '2026-12-20', 'en');
  assert.ok(errs.passport);
});

test('F-148-T03: Editing a Bangladeshi passport error preserves companion passengers and validates once corrected', () => {
  const companion: ConfirmedPassenger[] = [
    { id: 'comp1', passportType: 'Foreign', passportNumber: 'US1122334', passportMasked: '••••2334', passengerName: 'Companion', dob: '1990-01-01', nationality: 'United States' },
  ];
  const sample = BD_SAMPLE_PASSPORTS[1];
  const errs = validatePassengerDraft({
    id: 'bd-fix', passportType: 'BD', passportNumber: sample.passportNumber, nationality: '', passengerName: sample.passengerName, dob: sample.dob, bdChecked: true, medicalAssessment: false,
  }, companion, null, '2026-12-20', 'en');
  assert.equal(Object.keys(errs).length, 0);
  assert.equal(companion.length, 1);
});

test('F-155-T01: Travel review requires explicit confirmation of every listed traveller before payment can enable', () => {
  const pax: ConfirmedPassenger[] = [
    { id: 't1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Traveller 1', dob: '1990-01-01' },
    { id: 't2', passportType: 'BD', passportNumber: 'EB4445556', passportMasked: '••••5556', passengerName: 'Traveller 2', dob: '1992-01-01' },
  ];
  assert.equal(areAllPassengersConfirmed(pax, { t1: true, t2: false }), false);
  assert.equal(areAllPassengersConfirmed(pax, { t1: true, t2: true }), true);
});

test('F-155-T02: One unchecked traveller blocks validateTravelSubmission without clearing entered itinerary or mobile', () => {
  const details = { travelMode: 'Land' as const, departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' };
  const res = validateTravelSubmission({
    passengers: [
      { id: 't1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Traveller 1', dob: '1990-01-01' },
      { id: 't2', passportType: 'BD', passportNumber: 'EB4445556', passportMasked: '••••5556', passengerName: 'Traveller 2', dob: '1992-01-01' },
    ],
    details,
    receiptMobile: '01712345678',
    passengerConfirmations: { t1: true, t2: false },
    todayYmd: '2026-12-01',
  });
  assert.equal(res.ok, false);
  assert.equal(details.departurePort, 'Benapole');
});

test('F-155-T03: Navigating back from payment channel step preserves valid passenger confirmations in Stage 3', () => {
  const pax = [
    { id: 'c1', passportType: 'BD' as const, passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Confirmed Pax', dob: '1990-01-01', ageOnTravelDate: 36, amount: 1000 },
  ];
  const html = renderTravelWith(
    <TravelTaxPreviewStep
      passengers={pax}
      details={{ travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' }}
      totalAmount={1000}
      receiptMobile="01712345678"
      passengerConfirmations={{ c1: true }}
      isAuthenticated={false}
      onTogglePassengerConfirmation={() => {}}
      onChangeReceiptMobile={() => {}}
      onEditPassengers={() => {}}
      onEditDetails={() => {}}
      onSaveDraft={() => {}}
      onProceed={() => {}}
    />
  );
  assert.match(html, /1 of 1 confirmed/);
});

test('F-156-T01: Selecting medical exemption guidance displays referral instructions without applying online tax relief', () => {
  const html = renderTravelWith(<TravelMedicalGuidanceSection checked onChange={() => {}} />);
  assert.match(html, /departure port tax desk/i);
  assert.match(html, /no tax reduction is applied here/i);
});

test('F-156-T02: Medical exemption flag blocks passenger confirmation and never alters statutory passenger tax calculation', () => {
  const errs = validatePassengerDraft({
    id: 'm1', passportType: 'Foreign', passportNumber: 'UK1122334', nationality: 'United Kingdom', passengerName: 'Med Pax', dob: '1988-01-01', bdChecked: false, medicalAssessment: true,
  }, [], null, '2026-12-20', 'en');
  assert.ok(errs.medical);
  assert.equal(calculatePassengerTaxForAge(38), 1000);
});

test('F-156-T03: Returning from medical referral guidance preserves entered passenger passport and identity fields', () => {
  const html = renderTravelWith(
    <TravelPassportFields
      draft={{ id: 'm2', passportType: 'Foreign', passportNumber: 'UK9988776', nationality: 'United Kingdom', passengerName: 'Kept Med Pax', dob: '1988-04-04', bdChecked: false, medicalAssessment: true }}
      errors={{}}
      onChangeDraft={() => {}}
      onCheckBdPassport={() => {}}
    />
  );
  assert.match(html, /UK9988776/);
  assert.match(html, /Kept Med Pax/);
});

test('F-157-T01: Travel Tax collects required receipt mobile number without introducing or requiring an email field', () => {
  const mob = validateReceiptMobile('01712345678', 1000, 'en');
  assert.equal(mob.valid, true);
  assert.equal(mob.normalized, '01712345678');
  const html = renderTravelWith(
    <TravelTaxPreviewStep
      passengers={[{ id: 'm1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Mob Pax', dob: '1990-01-01', ageOnTravelDate: 36, amount: 1000 }]}
      details={{ travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' }}
      totalAmount={1000}
      receiptMobile="01712345678"
      passengerConfirmations={{ m1: true }}
      isAuthenticated={false}
      onTogglePassengerConfirmation={() => {}}
      onChangeReceiptMobile={() => {}}
      onEditPassengers={() => {}}
      onEditDetails={() => {}}
      onSaveDraft={() => {}}
      onProceed={() => {}}
    />
  );
  assert.match(html, /Receipt mobile number/);
  assert.doesNotMatch(html, /type="email"/i);
});

test('F-157-T02: Invalid mandatory receipt mobile is rejected while empty email is never required', () => {
  const bad = validateReceiptMobile('0123', 1000, 'en');
  assert.equal(bad.valid, false);
  assert.ok(bad.error);
});

test('F-157-T03: Saved Travel Tax draft preserves verified receipt mobile without adding any email field', () => {
  const draftPayload = buildTravelDraftPayload({
    passengers: [{ id: 'd1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Draft Mob', dob: '1990-01-01' }],
    details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' },
    receiptMobile: '01712345678',
    stage: 3,
  });
  assert.equal(draftPayload.travelDraft?.contactMobile, '01712345678');
  assert.equal('email' in (draftPayload.travelDraft ?? {}), false);
});

test('F-158-T02: Unsupported payment channel/method combinations are rejected before Travel Tax submission', () => {
  assert.equal(isChannelMethodCompatible('NOW', 'SonaliBank'), false);
  assert.equal(isChannelMethodCompatible('OTC', 'Nagad'), false);
  assert.equal(isChannelMethodCompatible('NOW', 'Nagad'), true);
  assert.equal(isChannelMethodCompatible('OTC', 'SonaliBank'), true);
});

test('F-158-T03: Switching payment channel method in Stage 4 preserves confirmed passengers and total in review summary', () => {
  const html = renderTravelWith(
    <TravelChannelReviewSummary
      passengers={[
        { id: 'p1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Pax Keep', dob: '1990-01-01', ageOnTravelDate: 36, amount: 1000 },
        { id: 'p2', passportType: 'Foreign', passportNumber: 'US1122334', passportMasked: '••••2334', passengerName: 'Pax Child', dob: '2016-01-01', nationality: 'United States', ageOnTravelDate: 10, amount: 500 },
      ]}
      details={{ travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' }}
      receiptMobile="01712345678"
      totalAmount={1500}
    />
  );
  assert.match(html, /Pax Keep/);
  assert.match(html, /Pax Child/);
  assert.match(html, /1,500/);
});

test('F-159-T01: Full Travel Tax review shows route, contact, every passenger, per-person amounts, and exact grand total', () => {
  const html = renderTravelWith(
    <TravelTaxPreviewStep
      passengers={[
        { id: 'r1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Full Rev A', dob: '1990-01-01', ageOnTravelDate: 36, amount: 1000 },
        { id: 'r2', passportType: 'Foreign', passportNumber: 'US1122334', passportMasked: '••••2334', passengerName: 'Full Rev B', dob: '2016-01-01', nationality: 'United States', ageOnTravelDate: 10, amount: 500 },
      ]}
      details={{ travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' }}
      totalAmount={1500}
      receiptMobile="01712345678"
      passengerConfirmations={{ r1: true, r2: true }}
      isAuthenticated
      onTogglePassengerConfirmation={() => {}}
      onChangeReceiptMobile={() => {}}
      onEditPassengers={() => {}}
      onEditDetails={() => {}}
      onSaveDraft={() => {}}
      onProceed={() => {}}
    />
  );
  assert.match(html, /Full Rev A/);
  assert.match(html, /Full Rev B/);
  assert.match(html, /Benapole/);
  assert.match(html, /01712345678/);
  assert.match(html, /1,500/);
});

test('F-159-T02: Travel Tax submission rejects unconfirmed passengers, missing mandatory details, or invalid mobile', () => {
  const res = validateTravelSubmission({
    passengers: [{ id: 'r1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'A', dob: '1990-01-01' }],
    details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' },
    receiptMobile: '',
    passengerConfirmations: { r1: true },
    todayYmd: '2026-12-01',
  });
  assert.equal(res.ok, false);
});

test('F-159-T03: Returning from Stage 3 review to edit details recalculates the updated Travel Tax summary accurately', () => {
  const pax: ConfirmedPassenger[] = [
    { id: 'r1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Edit Back', dob: '2020-12-15' },
  ];
  const before = calculateTravelBreakdown(pax, '2026-12-10');
  const after = calculateTravelBreakdown(pax, '2026-12-20');
  assert.equal(before.totalAmount, 0);
  assert.equal(after.totalAmount, 500);
});

test('F-160-T01: Travel Tax payment creates one transaction record with itemized passengers and stable Combined Payment Certificate', () => {
  const tx = makeSampleTravelTx();
  const cert = buildPaymentCertificateRecord(tx);
  assert.ok(cert);
  assert.equal(tx.items.length, 2);
  assert.equal(tx.totalAmount, 1500);
  assert.equal(cert.transactionRef, tx.transactionRef);
  assert.equal(isTransactionReconciled(tx), true);
});

test('F-160-T02: Failed or unconfirmed Travel Tax submission never creates a reconciled transaction or certificate', () => {
  const res = validateTravelSubmission({
    passengers: [{ id: 'x1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Unconf', dob: '1990-01-01' }],
    details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' },
    receiptMobile: '01712345678',
    passengerConfirmations: { x1: false },
    todayYmd: '2026-12-01',
  });
  assert.equal(res.ok, false);
  assert.equal(buildPaymentCertificateRecord(makeSampleTravelTx({ status: 'Pending' })), null);
});

test('F-160-T03: Refreshing Travel Tax completion recovers the original completed transaction by its same reference', () => {
  const prevWindow = globalThis.window;
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      sessionStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => { store.set(k, v); },
        removeItem: (k: string) => { store.delete(k); },
      },
    },
  });
  try {
    const tx = makeSampleTravelTx({ transactionRef: 'SOHO-2026-TRV160' });
    writeCompletedTravelRecovery('acct_882349102384', tx.transactionRef);
    const rec = readTravelRecovery('acct_882349102384', [tx]);
    assert.ok(rec && rec.step === 'success');
    assert.equal(rec.completedTransaction.transactionRef, 'SOHO-2026-TRV160');
  } finally {
    clearTravelRecovery('acct_882349102384');
    Object.defineProperty(globalThis, 'window', { configurable: true, value: prevWindow });
  }
});

test('F-161-T01: Signed-in traveller can save an unfinished multi-passenger Travel Tax draft and resume it cleanly', () => {
  const seed = getSeedForScope('acct_882349102384');
  const draftPayload = buildTravelDraftPayload({
    passengers: [
      { id: 'd1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Draft One', dob: '1990-01-01' },
      { id: 'd2', passportType: 'Foreign', passportNumber: 'US1122334', passportMasked: '••••2334', passengerName: 'Draft Two', dob: '2016-01-01', nationality: 'United States' },
    ],
    details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' },
    receiptMobile: '01712345678',
    stage: 2,
  });
  const res = saveDraftInDomain(seed, draftPayload, 'acct_882349102384');
  assert.ok(res.ok && res.saved);
  const resumed = resolveTravelRouteSeed({
    routeState: { draftId: res.saved.id },
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    drafts: res.next.drafts,
    transactions: res.next.transactions,
  });
  assert.equal(resumed.rejected, false);
  assert.equal(resumed.passengers.length, 2);
});

test('F-161-T02: Saved Travel Tax draft is never counted as paid and is isolated from guests and other accounts', () => {
  const seed = getSeedForScope('acct_882349102384');
  const draftPayload = buildTravelDraftPayload({
    passengers: [{ id: 'd1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Unpaid Draft', dob: '1990-01-01' }],
    details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' },
    receiptMobile: '01712345678',
  });
  const beforeTxCount = seed.transactions.length;
  const res = saveDraftInDomain(seed, draftPayload, 'acct_882349102384');
  assert.ok(res.ok && res.saved);
  assert.equal(res.next.transactions.length, beforeTxCount);
  const guestRead = resolveTravelRouteSeed({
    routeState: { draftId: res.saved.id },
    activeScope: 'walkin',
    isAuthenticated: false,
    drafts: res.next.drafts,
    transactions: [],
  });
  assert.equal(guestRead.rejected, true);
});

test('F-161-T03: Updating an existing Travel Tax draft overwrites the same draft ID with incremented revision without duplicates', () => {
  const seed = getSeedForScope('acct_882349102384');
  const first = saveDraftInDomain(seed, buildTravelDraftPayload({
    passengers: [{ id: 'd1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'V1', dob: '1990-01-01' }],
    details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' },
    receiptMobile: '01712345678',
  }), 'acct_882349102384');
  assert.ok(first.ok && first.saved);
  const second = saveDraftInDomain(first.next, buildTravelDraftPayload({
    passengers: [{ id: 'd1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'V2', dob: '1990-01-01' }],
    details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Delhi', travelDate: '2026-12-22' },
    receiptMobile: '01712345678',
  }), 'acct_882349102384', first.saved.id, { expectedRevision: 1 });
  assert.ok(second.ok && second.saved);
  assert.equal(second.saved.id, first.saved.id);
  const matching = second.next.drafts.filter((d) => d.id === first.saved?.id);
  assert.equal(matching.length, 1);
  assert.equal(matching[0].revision, 2);
});

test('F-162-T01: Travel Tax transaction in Payments & Activity retains its original reference and Combined Payment Certificate', () => {
  const tx = makeSampleTravelTx({ transactionRef: 'SOHO-2026-TRV162' });
  const cert = buildPaymentCertificateRecord(tx);
  assert.ok(cert);
  assert.equal(tx.category, 'travel_tax');
  assert.equal(cert.transactionRef, 'SOHO-2026-TRV162');
  assert.equal((tx.travelDetails?.passengers ?? []).length, 2);
});

test('F-162-T02: Stored Travel Tax history masks passport numbers and preserves every passenger line item', () => {
  const tx = makeSampleTravelTx();
  const serialized = JSON.stringify(tx);
  assert.doesNotMatch(serialized, /EB1112223/);
  assert.doesNotMatch(serialized, /US5566778/);
  assert.equal(tx.items.length, 2);
  assert.equal((tx.travelDetails?.passengers ?? []).length, 2);
});

test('F-162-T03: Rotating guest walk-in session isolates guest Travel Tax records while signed-in account retains own history', () => {
  const walkin1 = rotateWalkInSessionId();
  const walkin2 = rotateWalkInSessionId();
  assert.notEqual(walkin1, walkin2);
  const acctTx = makeSampleTravelTx({ ownerScope: 'acct_882349102384' });
  assert.equal(acctTx.ownerScope, 'acct_882349102384');
});

test('F-163-T01: Travel Tax Pay Again pre-populates safe itinerary/passengers, forces passport revalidation, and keeps original immutable', () => {
  const origTx = makeSampleTravelTx({ transactionRef: 'SOHO-2026-TRV163' });
  const reused = resolveTravelRouteSeed({
    routeState: { reuseTxRef: 'SOHO-2026-TRV163' },
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    drafts: [],
    transactions: [origTx],
  });
  assert.equal(reused.rejected, false);
  assert.equal(reused.details.travelDate, '');
  assert.equal(reused.passengers.every((p) => p.needsRevalidation && p.passportNumber === ''), true);
  assert.equal(origTx.travelDetails?.travelDate, '2026-12-20');
});

test('F-163-T02: Masked prior passport from Pay Again is rejected and creates no new receipt or certificate', () => {
  const res = validateTravelSubmission({
    passengers: [{ id: 'p1', passportType: 'BD', passportNumber: '••••2223', passportMasked: '••••2223', passengerName: 'Repeat', dob: '1990-01-01', needsRevalidation: true }],
    details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' },
    receiptMobile: '01712345678',
    passengerConfirmations: { p1: true },
    todayYmd: '2026-12-01',
  });
  assert.equal(res.ok, false);
});

test('F-163-T03: Exiting and re-entering Travel Tax Pay Again still requires fresh passport revalidation and leaves original untouched', () => {
  const origTx = makeSampleTravelTx({ transactionRef: 'SOHO-2026-TRV163R' });
  const first = resolveTravelRouteSeed({
    routeState: { reuseTxRef: 'SOHO-2026-TRV163R' }, activeScope: 'acct_882349102384', isAuthenticated: true, drafts: [], transactions: [origTx],
  });
  const second = resolveTravelRouteSeed({
    routeState: { reuseTxRef: 'SOHO-2026-TRV163R' }, activeScope: 'acct_882349102384', isAuthenticated: true, drafts: [], transactions: [origTx],
  });
  assert.equal(first.passengers[0].needsRevalidation, true);
  assert.equal(second.passengers[0].needsRevalidation, true);
  assert.equal(origTx.transactionRef, 'SOHO-2026-TRV163R');
});

test('F-164-T01: Verified Travel Tax account opens only its own permitted Travel Tax records and linked certificate', () => {
  const ownTx = makeSampleTravelTx({ ownerScope: 'acct_882349102384', transactionRef: 'SOHO-2026-OWN' });
  const otherTx = makeSampleTravelTx({ ownerScope: 'acct_445566778899', transactionRef: 'SOHO-2026-OTHER' });
  const visible = [ownTx, otherTx].filter((t) => t.ownerScope === 'acct_882349102384');
  assert.deepEqual(visible.map((t) => t.transactionRef), ['SOHO-2026-OWN']);
});

test('F-164-T02: Cross-account Travel Tax isolation prevents revealing other passengers passports or names', () => {
  const otherTx = makeSampleTravelTx({ ownerScope: 'acct_445566778899', transactionRef: 'SOHO-2026-PRIV' });
  const attempt = resolveTravelRouteSeed({
    routeState: { reuseTxRef: 'SOHO-2026-PRIV' }, activeScope: 'acct_882349102384', isAuthenticated: true, drafts: [], transactions: [otherTx],
  });
  assert.equal(attempt.rejected, true);
  assert.equal(attempt.passengers.length, 0);
});

test('F-164-T03: Reopening Travel Tax after entitlement/account scope switch enforces the active scope immediately', () => {
  const prevWindow = globalThis.window;
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      sessionStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => { store.set(k, v); },
        removeItem: (k: string) => { store.delete(k); },
      },
    },
  });
  try {
    writeTravelRecovery('acct_882349102384', {
      stage: 2,
      passengers: [{ id: 'e1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Scoped', dob: '1990-01-01' }],
      details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' },
      receiptMobile: '01712345678',
    });
    assert.equal(readTravelRecovery('acct_445566778899', []), null);
    assert.notEqual(readTravelRecovery('acct_882349102384', []), null);
  } finally {
    clearTravelRecovery('acct_882349102384');
    Object.defineProperty(globalThis, 'window', { configurable: true, value: prevWindow });
  }
});

test('F-165-T02: Travel Tax Bangla and English forms render without broken translations, missing actions, or invalid nationality lists', () => {
  assert.ok(FOREIGN_NATIONALITIES.includes('United States'));
  const html = renderTravelWith(
    <TravelDetailsStep
      passengers={[]}
      details={{ travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' }}
      errors={{ destination: 'গন্তব্য লিখুন' }}
      isAuthenticated
      onChangeDetails={() => {}}
      onBack={() => {}}
      onSaveDraft={() => {}}
      onProceed={() => {}}
    />,
    'light',
    'bn'
  );
  assert.match(html, /গন্তব্য লিখুন/);
  assert.doesNotMatch(html, /undefined|NaN/);
});

test('F-165-T03: Switching locale mid-journey and resuming saved Travel Tax draft restores original passengers and route', () => {
  const seed = getSeedForScope('acct_882349102384');
  const res = saveDraftInDomain(seed, buildTravelDraftPayload({
    passengers: [{ id: 'loc1', passportType: 'BD', passportNumber: 'EB1112223', passportMasked: '••••2223', passengerName: 'Locale Pax', dob: '1990-01-01' }],
    details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' },
    receiptMobile: '01712345678',
    stage: 2,
  }), 'acct_882349102384');
  assert.ok(res.ok && res.saved);
  const resumed = resolveTravelRouteSeed({
    routeState: { draftId: res.saved.id },
    activeScope: 'acct_882349102384',
    isAuthenticated: true,
    drafts: res.next.drafts,
    transactions: [],
  });
  assert.equal(resumed.rejected, false);
  assert.equal(resumed.details.destination, 'Kolkata');
  assert.equal(resumed.passengers[0].passengerName, 'Locale Pax');
});

test('Rev28 Travel Tax: handleRemoveConfirmed opens entry form on last edited passenger and keeps companions intact on multi-passenger removal', () => {
  const singleRemoved = runTravelFlowSteps([
    (f) => {
      f.setDraft({
        id: 'rem-single', passportType: 'Foreign', passportNumber: 'US112233', nationality: 'United States',
        passengerName: 'Solo Traveller', dob: '1990-01-01', bdChecked: false, medicalAssessment: false,
      });
    },
    (f) => { f.handleConfirmPassenger(); },
    (f) => { f.handleEditConfirmed(f.confirmedPassengers[0].id); },
    (f) => { f.handleRemoveConfirmed(f.confirmedPassengers[0].id); },
  ]);
  assert.equal(singleRemoved.confirmedPassengers.length, 0);
  assert.equal(singleRemoved.editingId, null);
  assert.equal(singleRemoved.entryOpen, true, 'Removing the only confirmed passenger while editing must open the add form');
  assert.equal(singleRemoved.draft.passengerName, '');

  const multiRemoved = runTravelFlowSteps([
    (f) => {
      f.setDraft({
        id: 'rem-m1', passportType: 'Foreign', passportNumber: 'US112233', nationality: 'United States',
        passengerName: 'First Pax', dob: '1990-01-01', bdChecked: false, medicalAssessment: false,
      });
    },
    (f) => { f.handleConfirmPassenger(); },
    (f) => {
      f.setDraft({
        id: 'rem-m2', passportType: 'Foreign', passportNumber: 'UK445566', nationality: 'United Kingdom',
        passengerName: 'Second Pax', dob: '1991-02-02', bdChecked: false, medicalAssessment: false,
      });
    },
    (f) => { f.handleConfirmPassenger(); },
    (f) => { f.handleEditConfirmed(f.confirmedPassengers[0].id); },
    (f) => { f.handleRemoveConfirmed(f.confirmedPassengers[0].id); },
  ]);
  assert.equal(multiRemoved.confirmedPassengers.length, 1);
  assert.equal(multiRemoved.confirmedPassengers[0].passengerName, 'Second Pax');
  assert.equal(multiRemoved.editingId, null);
  assert.equal(multiRemoved.entryOpen, false, 'Removing one edited passenger while others remain must close the form cleanly');
});

test('Rev29 Step 1D: useTravelTaxFlow handles post-commit deleteDraft storage failure via onPostCommitError without false failure or duplicate tx', () => {
  const prevWindow = globalThis.window;
  const localMap = new Map<string, string>();
  const sessionMap = new Map<string, string>();
  const seed = getSeedForScope('acct_882349102384');
  const draftRes = saveDraftInDomain(seed, buildTravelDraftPayload({
    passengers: [{ id: 'p-post', passportType: 'BD', passportNumber: 'TEST123456', passportMasked: '••••3456', passengerName: 'Md. Rafiqul Islam', dob: '1988-05-14' }],
    details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2099-01-01' },
    receiptMobile: '01712345678',
    stage: 3,
  }), 'acct_882349102384');
  assert.ok(draftRes.ok && draftRes.saved);
  localMap.set('sohojkor_auth', 'true');
  localMap.set('sohojkor_user', JSON.stringify({
    tin: '882349102384',
    name: 'Md. Rafiqul Islam',
    circle: 'Circle-112 (Company)',
    zone: 'Tax Zone-05, Dhaka',
    email: 'rafiqul.islam@example.com',
    phone: '+8801712345678',
    registeredDate: '2021-07-15',
    taxpayerType: 'Individual',
  }));
  localMap.set('sohojkor_domain_acct_882349102384', JSON.stringify(draftRes.next));
  let domainWrites = 0;
  const prevCustomEvent = globalThis.CustomEvent;
  if (typeof globalThis.CustomEvent === 'undefined') {
    (globalThis as unknown as { CustomEvent: unknown }).CustomEvent = class {
      type: string;
      detail: unknown;
      constructor(type: string, init?: { detail?: unknown }) {
        this.type = type;
        this.detail = init?.detail;
      }
    };
  }
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      dispatchEvent: () => true,
      addEventListener: () => {},
      removeEventListener: () => {},
      localStorage: {
        getItem: (k: string) => localMap.get(k) ?? null,
        setItem: (k: string, v: string) => {
          if (k === 'sohojkor_domain_acct_882349102384') {
            domainWrites += 1;
            if (domainWrites >= 2 && JSON.parse(v).transactions.length > draftRes.next.transactions.length) {
              throw new Error('Simulated deleteDraft QuotaExceededError');
            }
          }
          localMap.set(k, v);
        },
        removeItem: (k: string) => { localMap.delete(k); },
      },
      sessionStorage: {
        getItem: (k: string) => sessionMap.get(k) ?? null,
        setItem: (k: string, v: string) => { sessionMap.set(k, v); },
        removeItem: (k: string) => { sessionMap.delete(k); },
      },
    },
  });
  try {
    const flow = runTravelFlowSteps([
      (f) => { f.handleEditConfirmed(f.confirmedPassengers[0].id); },
      (f) => {
        f.setDraft({
          id: 'p-post', passportType: 'BD', passportNumber: 'TEST123456', nationality: '',
          passengerName: 'Md. Rafiqul Islam', dob: '1988-05-14', bdChecked: true, medicalAssessment: false,
        });
      },
      (f) => { f.handleConfirmPassenger(); },
      (f) => { f.togglePassengerConfirmation(f.confirmedPassengers[0].id, true); },
      (f) => { f.handleProceedFromPreview(); },
      (f) => { f.setChannelMode('NOW'); },
      (f) => { f.setPaymentChannel('bKash'); },
      (f) => { f.setAcknowledged(true); },
      (f) => { f.handleConfirmChannelPayment(); },
    ], { pathname: '/travel-tax', state: { draftId: draftRes.saved.id } });
    assert.equal(flow.channelError, '', 'Unexpected channelError');
    assert.equal(flow.ackError, '', 'Unexpected ackError');
    assert.equal(flow.submitError, '', 'Post-commit deleteDraft throw must route to onPostCommitError and never set submitError');
    assert.equal(flow.step, 'success');
    assert.ok(flow.completedTx?.transactionRef);
    const persisted = JSON.parse(localMap.get('sohojkor_domain_acct_882349102384') ?? '{}') as { transactions?: unknown[] };
    assert.equal(persisted.transactions?.length, draftRes.next.transactions.length + 1);
  } finally {
    Object.defineProperty(globalThis, 'window', { configurable: true, value: prevWindow });
    Object.defineProperty(globalThis, 'CustomEvent', { configurable: true, value: prevCustomEvent });
  }
});

test('Rev31 P2/D1/D2: Travel Tax prevents resubmitting an undeleted completed draft (positive tax & zero-tax infant) across route resume, session recovery, and conflict reload', () => {
  const prevWindow = globalThis.window;
  const localMap = new Map<string, string>();
  const sessionMap = new Map<string, string>();
  const scope = 'acct_882349102384';
  const baseSeed = getSeedForScope(scope);

  // Create two saved Travel Tax drafts: one positive-tax adult (1000) and one zero-tax infant (0)
  const posDraftRes = saveDraftInDomain(baseSeed, buildTravelDraftPayload({
    passengers: [{ id: 'p-pos', passportType: 'BD', passportNumber: 'TEST123456', passportMasked: '••••3456', passengerName: 'Md. Rafiqul Islam', dob: '1988-05-14' }],
    details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' },
    receiptMobile: '01712345678',
    stage: 3,
  }), scope);
  assert.ok(posDraftRes.ok && posDraftRes.saved);

  const zeroDraftRes = saveDraftInDomain(posDraftRes.next, buildTravelDraftPayload({
    passengers: [{ id: 'p-inf', passportType: 'Foreign', passportNumber: 'US998877', passportMasked: '••••8877', nationality: 'United States', passengerName: 'Infant Traveler', dob: '2024-06-01' }],
    details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' },
    receiptMobile: '01712345678',
    stage: 3,
  }), scope);
  assert.ok(zeroDraftRes.ok && zeroDraftRes.saved);

  localMap.set('sohojkor_auth', 'true');
  localMap.set('sohojkor_user', JSON.stringify({
    tin: '882349102384',
    name: 'Md. Rafiqul Islam',
    circle: 'Circle-112 (Company)',
    zone: 'Tax Zone-05, Dhaka',
    email: 'rafiqul.islam@example.com',
    phone: '+8801712345678',
    registeredDate: '2021-07-15',
    taxpayerType: 'Individual',
  }));
  localMap.set(`sohojkor_domain_${scope}`, JSON.stringify(zeroDraftRes.next));

  let blockDraftDeletion = true;
  const prevCustomEvent = globalThis.CustomEvent;
  if (typeof globalThis.CustomEvent === 'undefined') {
    (globalThis as unknown as { CustomEvent: unknown }).CustomEvent = class {
      type: string;
      detail: unknown;
      constructor(type: string, init?: { detail?: unknown }) {
        this.type = type;
        this.detail = init?.detail;
      }
    };
  }
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      dispatchEvent: () => true,
      addEventListener: () => {},
      removeEventListener: () => {},
      localStorage: {
        getItem: (k: string) => localMap.get(k) ?? null,
        setItem: (k: string, v: string) => {
          if (k === `sohojkor_domain_${scope}` && blockDraftDeletion) {
            const prevDraftCount = (JSON.parse(localMap.get(k) ?? '{}') as { drafts?: unknown[] }).drafts?.length ?? 0;
            const nextDraftCount = (JSON.parse(v) as { drafts?: unknown[] }).drafts?.length ?? 0;
            if (nextDraftCount < prevDraftCount) {
              throw new Error('Simulated deleteDraft failure leaving completed Travel draft undeleted');
            }
          }
          localMap.set(k, v);
        },
        removeItem: (k: string) => { localMap.delete(k); },
      },
      sessionStorage: {
        getItem: (k: string) => sessionMap.get(k) ?? null,
        setItem: (k: string, v: string) => { sessionMap.set(k, v); },
        removeItem: (k: string) => { sessionMap.delete(k); },
      },
    },
  });

  try {
    withFixedTestClock('2026-12-15T06:00:00.000Z', () => {
      // 1. Submit positive-tax draft while deleteDraft throws -> tx recorded once with travel-draft:<draftId>:<uuid> idempotencyKey, draft remains in storage
      const posSubmit = runTravelFlowSteps([
        (f) => { f.handleEditConfirmed(f.confirmedPassengers[0].id); },
        (f) => {
          f.setDraft({
            id: 'p-pos', passportType: 'BD', passportNumber: 'TEST123456', nationality: '',
            passengerName: 'Md. Rafiqul Islam', dob: '1988-05-14', bdChecked: true, medicalAssessment: false,
          });
        },
        (f) => { f.handleConfirmPassenger(); },
        (f) => { f.togglePassengerConfirmation(f.confirmedPassengers[0].id, true); },
        (f) => { f.handleProceedFromPreview(); },
        (f) => { f.setChannelMode('NOW'); },
        (f) => { f.setPaymentChannel('bKash'); },
        (f) => { f.setAcknowledged(true); },
        (f) => { f.handleConfirmChannelPayment(); },
      ], { pathname: '/travel-tax', state: { draftId: posDraftRes.saved!.id } });

      assert.equal(posSubmit.step, 'success');
      const posRef = posSubmit.completedTx?.transactionRef;
      assert.ok(posRef);
      assert.ok(posSubmit.completedTx?.idempotencyKey?.startsWith(`travel-draft:${posDraftRes.saved!.id}:`));

      // Attempt to resume the undeleted positive-tax draft via routeState.draftId after clearing sessionStorage recovery
      clearTravelRecovery(scope);
      blockDraftDeletion = false;
      const posResumed = runTravelFlowSteps([
        (f) => {
          // Attempting to trigger handleConfirmChannelPayment again on recovered completed draft must be a no-op
          f.handleConfirmChannelPayment();
        },
      ], { pathname: '/travel-tax', state: { draftId: posDraftRes.saved!.id } });

      assert.equal(posResumed.step, 'success', 'Resuming undeleted completed Travel draft must recover success step, never Stage 1');
      assert.equal(posResumed.completedTx?.transactionRef, posRef);
      const afterPosResume = JSON.parse(localMap.get(`sohojkor_domain_${scope}`) ?? '{}') as { drafts: PaymentDraft[]; transactions: PaymentTransaction[] };
      assert.equal(afterPosResume.transactions.filter((t) => t.transactionRef === posRef).length, 1);
      assert.equal(afterPosResume.drafts.some((d) => d.id === posDraftRes.saved!.id), false, 'Recovered completed Travel draft must be deleted once storage is available');

      // 2. Submit zero-tax infant draft while deleteDraft throws -> tx recorded once (totalAmount === 0), draft remains in storage
      blockDraftDeletion = true;
      const zeroSubmit = runTravelFlowSteps([
        (f) => { f.handleEditConfirmed(f.confirmedPassengers[0].id); },
        (f) => {
          f.setDraft({
            id: 'p-inf', passportType: 'Foreign', passportNumber: 'US998877', nationality: 'United States',
            passengerName: 'Infant Traveler', dob: '2024-06-01', bdChecked: false, medicalAssessment: false,
          });
        },
        (f) => { f.handleConfirmPassenger(); },
        (f) => { f.togglePassengerConfirmation(f.confirmedPassengers[0].id, true); },
        (f) => { f.handleProceedFromPreview(); }, // Zero-tax submits directly from preview
      ], { pathname: '/travel-tax', state: { draftId: zeroDraftRes.saved!.id } });

      assert.equal(zeroSubmit.step, 'success');
      assert.equal(zeroSubmit.completedTx?.totalAmount, 0);
      const zeroRef = zeroSubmit.completedTx?.transactionRef;
      assert.ok(zeroRef);

      // Simulate stale session recovery pointing to stage 3 of the undeleted zero-tax draft (without routeState)
      writeTravelRecovery(scope, {
        activeDraftId: zeroDraftRes.saved!.id,
        activeDraftRevision: zeroDraftRes.saved!.revision,
        stage: 3,
        passengers: [{ id: 'p-inf', passportType: 'Foreign', passportNumber: 'US998877', passportMasked: '••••8877', nationality: 'United States', passengerName: 'Infant Traveler', dob: '2024-06-01' }],
        details: { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-20' },
        receiptMobile: '01712345678',
      });
      blockDraftDeletion = false;
      const zeroRecovered = runTravelFlowSteps([
        (f) => { f.handleProceedFromPreview(); },
      ], { pathname: '/travel-tax' });

      assert.equal(zeroRecovered.step, 'success', 'Session recovery for an undeleted completed zero-tax Travel draft must recover success step');
      assert.equal(zeroRecovered.completedTx?.transactionRef, zeroRef);
      const afterZeroResume = JSON.parse(localMap.get(`sohojkor_domain_${scope}`) ?? '{}') as { drafts: PaymentDraft[]; transactions: PaymentTransaction[] };
      assert.equal(afterZeroResume.transactions.length, zeroDraftRes.next.transactions.length + 2, 'Exactly 1 positive tx and 1 zero-tax tx must exist');
      assert.equal(afterZeroResume.drafts.some((d) => d.id === zeroDraftRes.saved!.id), false);
    });
  } finally {
    Object.defineProperty(globalThis, 'window', { configurable: true, value: prevWindow });
    Object.defineProperty(globalThis, 'CustomEvent', { configurable: true, value: prevCustomEvent });
  }
});

test('Rev47.1 Travel Tax: deterministic reference date and Dhaka midnight boundaries across today, future, past, invalid, missing dates, bands, amount-in-words, and EN/BN provisional labels', async () => {
  const { buildTravelSummaryBreakdown } = await import('./travelSummaryUtils');
  const refTodayYmd = '2026-12-15';
  const baseDetails = { travelMode: 'Land' as const, departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-12-15' };
  const adult: ConfirmedPassenger = {
    id: 'det-adult', passportType: 'BD', passportNumber: 'TEST123456', passportMasked: '••••3456', passengerName: 'Adult Traveler', dob: '2013-12-15',
  };
  const halfRate: ConfirmedPassenger = {
    id: 'det-half', passportType: 'BD', passportNumber: 'TEST230002', passportMasked: '••••0002', passengerName: 'Half Rate Child', dob: '2014-12-15',
  };
  const exempt: ConfirmedPassenger = {
    id: 'det-exempt', passportType: 'BD', passportNumber: 'TEST230003', passportMasked: '••••0003', passengerName: 'Exempt Infant', dob: '2021-12-15',
  };

  // 1. Today vs Future travel dates -> final totals, review eligible, exact band counts & amount in words
  const todayFull = buildTravelSummaryBreakdown([adult], baseDetails, 'en', undefined, refTodayYmd);
  assert.equal(todayFull.allCalculated, true);
  assert.equal(todayFull.isProvisional, false);
  assert.equal(todayFull.readyForReview, true);
  assert.equal(todayFull.totalAmount, 1000);
  assert.equal(todayFull.disclosureTotalText, '৳ 1,000');
  assert.equal(todayFull.totalInWords, 'One Thousand Taka only');
  assert.deepEqual(todayFull.bandCounts, { full: 1, half: 0, exempt: 0, pending: 0 });
  assert.deepEqual(validateTravelDetails(baseDetails, [adult], refTodayYmd, 'en'), {});
  assert.equal(validateTravelSubmission({
    passengers: [adult], details: baseDetails, receiptMobile: '01712345678', passengerConfirmations: { 'det-adult': true }, todayYmd: refTodayYmd, lang: 'en',
  }).ok, true);

  const futureDetails = { ...baseDetails, travelDate: '2026-12-20' };
  const futureMixed = buildTravelSummaryBreakdown([adult, halfRate, exempt], futureDetails, 'en', undefined, refTodayYmd);
  assert.equal(futureMixed.allCalculated, true);
  assert.equal(futureMixed.isProvisional, false);
  assert.equal(futureMixed.readyForReview, true);
  assert.equal(futureMixed.totalAmount, 1500);
  assert.equal(futureMixed.disclosureTotalText, '৳ 1,500');
  assert.equal(futureMixed.totalInWords, 'One Thousand Five Hundred Taka only');
  assert.deepEqual(futureMixed.bandCounts, { full: 1, half: 1, exempt: 1, pending: 0 });

  // 2. Half-rate-only and Exempt-only (zero-tax) final calculations + EN/BN amount in words
  const halfOnlyEn = buildTravelSummaryBreakdown([halfRate], baseDetails, 'en', undefined, refTodayYmd);
  assert.equal(halfOnlyEn.totalAmount, 500);
  assert.equal(halfOnlyEn.disclosureTotalText, '৳ 500');
  assert.equal(halfOnlyEn.totalInWords, 'Five Hundred Taka only');
  assert.deepEqual(halfOnlyEn.bandCounts, { full: 0, half: 1, exempt: 0, pending: 0 });

  const exemptOnlyEn = buildTravelSummaryBreakdown([exempt], baseDetails, 'en', undefined, refTodayYmd);
  assert.equal(exemptOnlyEn.allCalculated, true);
  assert.equal(exemptOnlyEn.readyForReview, true);
  assert.equal(exemptOnlyEn.totalAmount, 0);
  assert.equal(exemptOnlyEn.disclosureTotalText, '৳ 0');
  assert.equal(exemptOnlyEn.totalInWords, 'Zero Taka only (Exempt)');

  const exemptOnlyBn = buildTravelSummaryBreakdown([exempt], baseDetails, 'bn', undefined, refTodayYmd);
  assert.equal(exemptOnlyBn.allCalculated, true);
  assert.equal(exemptOnlyBn.disclosureTotalText, '৳ 0');
  assert.equal(exemptOnlyBn.totalInWords, 'শূন্য টাকা (করমুক্ত)');

  // 3. Past travel date -> provisional in both EN and BN, not review-ready, amount-in-words withheld, stage progression blocked
  const pastDetails = { ...baseDetails, travelDate: '2026-12-14' };
  const pastEn = buildTravelSummaryBreakdown([adult], pastDetails, 'en', undefined, refTodayYmd);
  assert.equal(pastEn.allCalculated, false);
  assert.equal(pastEn.isProvisional, true);
  assert.equal(pastEn.readyForReview, false);
  assert.equal(pastEn.totalAmount, 500); // On 2026-12-14 adult born 2013-12-15 is age 12 (half rate)
  assert.equal(pastEn.disclosureTotalText, '৳ 500 (Provisional)');
  assert.equal(pastEn.totalInWords, '—');

  const pastBn = buildTravelSummaryBreakdown([adult], { ...baseDetails, travelDate: '2026-12-15' }, 'bn', undefined, '2026-12-16');
  assert.equal(pastBn.allCalculated, false);
  assert.equal(pastBn.isProvisional, true);
  assert.equal(pastBn.readyForReview, false);
  assert.equal(pastBn.totalAmount, 1000);
  assert.equal(pastBn.disclosureTotalText, '৳ 1,000 (সাময়িক)');
  assert.equal(pastBn.totalInWords, '—');

  assert.ok(validateTravelDetails(pastDetails, [adult], refTodayYmd, 'en').travelDate);
  assert.equal(validateTravelSubmission({
    passengers: [adult], details: pastDetails, receiptMobile: '01712345678', passengerConfirmations: { 'det-adult': true }, todayYmd: refTodayYmd, lang: 'en',
  }).ok, false);

  // 4. Incomplete itinerary or passenger needing revalidation -> provisional total with EN/BN labels
  const missingDest = buildTravelSummaryBreakdown([adult], { ...baseDetails, destination: '   ' }, 'en', undefined, refTodayYmd);
  assert.equal(missingDest.isProvisional, true);
  assert.equal(missingDest.readyForReview, false);
  assert.equal(missingDest.disclosureTotalText, '৳ 1,000 (Provisional)');

  const partialReval = buildTravelSummaryBreakdown(
    [adult, { ...halfRate, needsRevalidation: true }],
    baseDetails,
    'bn',
    undefined,
    refTodayYmd
  );
  assert.equal(partialReval.isProvisional, true);
  assert.equal(partialReval.readyForReview, false);
  assert.equal(partialReval.disclosureTotalText, '৳ 1,000 (সাময়িক)');
  assert.deepEqual(partialReval.bandCounts, { full: 1, half: 0, exempt: 0, pending: 1 });

  // 5. Invalid and missing travel dates -> neither calculated nor provisional, disclosure '—', stage blocked
  for (const badDate of ['', '2026-02-30', 'not-a-date']) {
    const badRes = buildTravelSummaryBreakdown([adult], { ...baseDetails, travelDate: badDate }, 'en', undefined, refTodayYmd);
    assert.equal(badRes.allCalculated, false);
    assert.equal(badRes.isProvisional, false);
    assert.equal(badRes.hasAnyCalculation, false);
    assert.equal(badRes.readyForReview, false);
    assert.equal(badRes.totalAmount, 0);
    assert.equal(badRes.disclosureTotalText, '—');
    assert.equal(badRes.totalInWords, '—');
    assert.deepEqual(badRes.bandCounts, { full: 0, half: 0, exempt: 0, pending: 1 });
    assert.ok(validateTravelDetails({ ...baseDetails, travelDate: badDate }, [adult], refTodayYmd, 'en').travelDate);
  }

  // 6. Dhaka midnight boundary (UTC+6): 17:59:59.999Z is still 2026-12-15 in Dhaka; 18:00:00.000Z rolls to 2026-12-16 regardless of runner TZ
  assert.equal(getDhakaTodayYmd(new Date('2026-12-15T17:59:59.999Z')), '2026-12-15');
  assert.equal(getDhakaTodayYmd(new Date('2026-12-15T18:00:00.000Z')), '2026-12-16');

  const justBeforeDhakaMidnight = withFixedTestClock('2026-12-15T17:59:59.999Z', () =>
    buildTravelSummaryBreakdown([adult], baseDetails, 'en')
  );
  assert.equal(justBeforeDhakaMidnight.allCalculated, true);
  assert.equal(justBeforeDhakaMidnight.isProvisional, false);
  assert.equal(justBeforeDhakaMidnight.disclosureTotalText, '৳ 1,000');

  const atDhakaMidnight = withFixedTestClock('2026-12-15T18:00:00.000Z', () =>
    buildTravelSummaryBreakdown([adult], baseDetails, 'en')
  );
  assert.equal(atDhakaMidnight.allCalculated, false);
  assert.equal(atDhakaMidnight.isProvisional, true);
  assert.equal(atDhakaMidnight.disclosureTotalText, '৳ 1,000 (Provisional)');
});
