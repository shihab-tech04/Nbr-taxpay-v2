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
import { INITIAL_TRANSACTIONS } from '../../shared/mockData';
import { createExperimentalTransaction } from '../../shared/mockLedgerAdapter';
import { isTransactionReconciled } from '../../shared/certificateUtils';
import type { PaymentDraft, PaymentTransaction } from '../../types/tax';
import { TravelTaxView } from './TravelTaxView';
import { TravelDetailsStep } from './components/TravelDetailsStep';
import { TravelPassengerStep } from './components/TravelPassengerStep';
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
  validateTravelSubmission,
} from './travelTaxLogic';
import { buildTravelTransactionPayload, resolveTravelRouteSeed } from './travelTaxFlowUtils';
import { LAND_PORT_OPTIONS, WATER_PORT_MAX_LENGTH } from './travelTaxPorts';
import { BD_SAMPLE_PASSPORTS, FOREIGN_NATIONALITIES, type ConfirmedPassenger } from './travelTaxTypes';

function renderTravelWith(ui: React.ReactElement, mode: 'light' | 'dark' = 'light', lang: 'en' | 'bn' = 'en') {
  void i18n.changeLanguage(lang);
  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme(mode)}>
        <AppDateLocalizationProvider>
          <MemoryRouter>{ui}</MemoryRouter>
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

  // Free-text water port validation (EN & BN)
  assert.equal(isPortValidForMode('Sadarghat River Terminal', 'Water'), true);
  assert.equal(isPortValidForMode('Mongla Custom Jetty', 'Water'), true);
  assert.equal(isPortValidForMode('চট্টগ্রাম নদী বন্দর', 'Water'), true);
  assert.equal(isPortValidForMode('', 'Water'), false);
  assert.equal(isPortValidForMode('   ', 'Water'), false);
  assert.equal(isPortValidForMode('A', 'Water'), false);
  assert.equal(isPortValidForMode('12345', 'Water'), false);
  assert.equal(isPortValidForMode('•Port', 'Water'), false);
  assert.equal(isPortValidForMode('P'.repeat(WATER_PORT_MAX_LENGTH + 1), 'Water'), false);

  // Mode switching clears incompatible port values
  assert.equal(resolvePortForModeSwitch('Benapole', 'Water'), '');
  assert.equal(resolvePortForModeSwitch('Teknaf', 'Water'), '');
  assert.equal(resolvePortForModeSwitch('Sadarghat River Terminal', 'Land'), '');
  assert.equal(resolvePortForModeSwitch('Benapole', 'Land'), 'Benapole');
  assert.equal(resolvePortForModeSwitch('Sadarghat River Terminal', 'Water'), 'Sadarghat River Terminal');

  // Stage 2 UI: Land renders combobox, Water renders free-text input (no combobox options) and never infers tax zone
  const samplePassenger: ConfirmedPassenger = {
    id: 'p1', passportType: 'BD', passportNumber: 'TEST123456', passportMasked: '••••3456',
    passengerName: 'Md. Rafiqul Islam', dob: '1988-05-14',
  };
  const landHtml = renderTravelWith(
    <TravelDetailsStep passengers={[samplePassenger]} details={{ travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2099-01-01' }} errors={{}} isAuthenticated={false} onChangeDetails={() => {}} onBack={() => {}} onSaveDraft={() => {}} onProceed={() => {}} />
  );
  assert.match(landHtml, /role="combobox"/);
  assert.match(landHtml, /Land Port/);
  assert.match(landHtml, /without guessing official tax zones/);

  const waterHtml = renderTravelWith(
    <TravelDetailsStep passengers={[samplePassenger]} details={{ travelMode: 'Water', departurePort: 'Sadarghat Terminal', destination: 'Kolkata', travelDate: '2099-01-01' }} errors={{}} isAuthenticated={false} onChangeDetails={() => {}} onBack={() => {}} onSaveDraft={() => {}} onProceed={() => {}} />
  );
  assert.doesNotMatch(waterHtml, /role="combobox"/);
  assert.match(waterHtml, /Water Departure Port/);
  assert.match(waterHtml, /Sadarghat Terminal/);
  assert.match(waterHtml, /without guessing official tax zones/);
});

test('F-041, F-042, F-144, F-147..F-149: Guest/Signed-in access, BD lookup/unknown rejection, foreign fields, destination/date, and Water draft/reuse recovery', () => {
  const guestHtml = renderTravelWith(
    <AppProvider><TravelTaxView /></AppProvider>
  );
  assert.match(guestHtml, /Guest \/ Walk-In Entry/);
  assert.match(guestHtml, /progressive-modal-summary-rail/);
  assert.match(guestHtml, /progressive-modal-mobile-footer/);

  // BD sample lookup & unknown rejection
  assert.equal(BD_SAMPLE_PASSPORTS.length, 10);
  assert.equal(lookupBdPassport('TEST230001')?.passengerName, 'Nusrat Jahan Chowdhury');
  assert.equal(lookupBdPassport('A0123456'), null);
  const uncatalogued = validatePassengerDraft({
    id: 'bd1', passportType: 'BD', passportNumber: 'A0123456', passengerName: '', dob: '', nationality: '', bdChecked: false, medicalAssessment: false,
  }, [], null, '2026-11-28', 'en');
  assert.equal(uncatalogued.lookupUnavailable, true);
  assert.match(uncatalogued.passport ?? '', /Passport lookup unavailable/);

  // Foreign passport validation & non-Bangladesh nationality
  assert.equal(FOREIGN_NATIONALITIES.includes('Bangladesh'), false);
  const foreignInvalid = validatePassengerDraft({
    id: 'fg1', passportType: 'Foreign', passportNumber: 'ABCDEF', passengerName: ' ', dob: '2026-12-01', nationality: 'Bangladesh', bdChecked: false, medicalAssessment: false,
  }, [], null, '2026-11-28', 'en');
  assert.ok(foreignInvalid.passport && foreignInvalid.passengerName && foreignInvalid.dob && foreignInvalid.nationality);

  // Water draft persistence & recovery + incompatible port clearing on recovery
  const waterTxPayload = buildTravelTransactionPayload({
    breakdownItems: [{
      id: 'p1', passportType: 'BD', passportNumber: 'TEST123456', passportMasked: '••••3456',
      passengerName: 'Md. Rafiqul Islam', dob: '1988-05-14', ageOnTravelDate: 38, amount: 1000,
    }],
    totalAmount: 1000,
    details: { travelMode: 'Water', departurePort: '  Sadarghat River Terminal  ', destination: '  Kolkata  ', travelDate: '2026-12-15' },
    channel: 'bKash',
    mobileNormalized: '01712345678',
    isAuthenticated: true,
    userTin: '882349102384',
    userName: 'Md. Rafiqul Islam',
    activeScope: 'acct_882349102384',
  });
  assert.equal(waterTxPayload.travelDetails?.travelMode, 'Water');
  assert.equal(waterTxPayload.travelDetails?.departurePort, 'Sadarghat River Terminal');
  assert.equal(waterTxPayload.travelDetails?.destination, 'Kolkata');

  const storedWaterTx: PaymentTransaction = createExperimentalTransaction(waterTxPayload);
  assert.equal(isTransactionReconciled(storedWaterTx), true);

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
  assert.equal(resumedWater.passengers[0].needsRevalidation, true);

  // Corrupted/incompatible draft port (e.g. Land port inside Water mode) is cleared on recovery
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

  // Cross-account draft recovery is rejected
  const crossAccount = resolveTravelRouteSeed({
    routeState: { draftId: 'td-water-1' },
    activeScope: 'acct_882349102384',
    isAuthenticated: false,
    drafts: [waterDraft],
    transactions: [INITIAL_TRANSACTIONS[0]],
  });
  assert.equal(crossAccount.rejected, true);
});

test('F-150..F-154: Age on travel date, reject age >= 130, multi-passenger calculations, duplicate prevention, EN/BN and Light/Dark parity', () => {
  // Boundary ages including leap-day and age >= 130 rejection
  assert.equal(calcAgeOnDate('2020-02-29', '2026-02-28'), 5);
  assert.equal(calcAgeOnDate('2020-02-29', '2026-03-01'), 6);
  assert.equal(calcAgeOnDate('1897-11-28', '2026-11-28'), 129);
  assert.equal(calcAgeOnDate('1896-11-28', '2026-11-28'), null);
  assert.equal(calcAgeOnDate('1890-01-01', '2026-11-28'), null);

  // Stage 1 rejects foreign passenger aged >= 130 on today's date
  const oldForeignErrs = validatePassengerDraft({
    id: 'old-fg', passportType: 'Foreign', passportNumber: 'US123456', passengerName: 'Ancient Traveller',
    dob: '1896-01-01', nationality: 'United States', bdChecked: false, medicalAssessment: false,
  }, [], null, '2026-11-28', 'en');
  assert.match(oldForeignErrs.dob ?? '', /130/);

  // Stage 2 rejects passenger turning 130 on future travel date without losing passenger
  const boundaryElder: ConfirmedPassenger = {
    id: 'e129', passportType: 'Foreign', passportNumber: 'UK998877', passportMasked: '••••8877',
    passengerName: 'Elder Traveller', dob: '1897-06-01', nationality: 'United Kingdom',
  };
  const stage2AgeLimit = validateTravelDetails(
    { travelMode: 'Water', departurePort: 'Chattogram Port', destination: 'Kolkata', travelDate: '2027-07-01' },
    [boundaryElder],
    '2026-11-28',
    'en'
  );
  assert.match(stage2AgeLimit.travelDate ?? '', /130/);
  assert.equal(calculateTravelBreakdown([boundaryElder], '2027-07-01').valid, false);
  assert.equal(calculateTravelBreakdown([boundaryElder], '2026-11-28').valid, true);

  // Multi-passenger breakdown (Infant 0 + Child 500 + Adult 1000 = 1500)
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

  // Changing travelDate recalculates all dependent ages/amounts without losing passengers (F-150-T03)
  const bdLater = calculateTravelBreakdown(multi, '2029-05-01');
  assert.equal(bdLater.valid, true);
  assert.equal(bdLater.items.length, 3);
  assert.deepEqual(bdLater.items.map((p) => p.ageOnTravelDate), [6, 12, 37]);
  assert.equal(bdLater.totalAmount, 2000); // 500 + 500 + 1000

  // Editing passenger preserves non-duplicate self, rejects colliding with another passenger
  const dupEdit = validatePassengerDraft({
    id: 'm3', passportType: 'Foreign', passportNumber: 'TEST230002', passengerName: 'Elena Vance',
    dob: '1992-03-10', nationality: 'United States', bdChecked: false, medicalAssessment: false,
  }, multi, 'm3', '2026-11-28', 'en');
  assert.match(dupEdit.passport ?? '', /Duplicate passport/);

  const validSelfEdit = validatePassengerDraft({
    id: 'm3', passportType: 'Foreign', passportNumber: 'US991122', passengerName: 'Elena Vance Updated',
    dob: '1992-03-10', nationality: 'United States', bdChecked: false, medicalAssessment: false,
  }, multi, 'm3', '2026-11-28', 'en');
  assert.deepEqual(validSelfEdit, {});

  // Submission enforces reconciliation & blocks duplicates
  const dupSubmission = validateTravelSubmission({
    passengers: [multi[0], { ...multi[0], id: 'm1-dup' }],
    details: { travelMode: 'Water', departurePort: 'Mongla Jetty', destination: 'Kolkata', travelDate: '2026-11-28' },
    receiptMobile: '01712345678',
    todayYmd: '2026-11-28',
  });
  assert.equal(dupSubmission.ok, false);

  const okSubmission = validateTravelSubmission({
    passengers: multi,
    details: { travelMode: 'Water', departurePort: 'Mongla Jetty', destination: 'Kolkata', travelDate: '2026-11-28' },
    receiptMobile: '01712345678',
    todayYmd: '2026-11-28',
  });
  assert.equal(okSubmission.ok, true);
  assert.equal(okSubmission.breakdown.totalAmount, 1500);

  // EN/BN and Light/Dark SSR checks for Stage 1, Stage 2, and Stage 3
  const bnDarkStage1 = renderTravelWith(
    <TravelPassengerStep confirmedPassengers={multi} draft={{ id: 'd', passportType: 'BD', passportNumber: '', passengerName: '', dob: '', nationality: '', bdChecked: false, medicalAssessment: false }} entryOpen={false} editingId={null} errors={{}} isAuthenticated={false} onChangeDraft={() => {}} onCheckBdPassport={() => {}} onConfirmPassenger={() => {}} onOpenAddAnother={() => {}} onCancelEntry={() => {}} onEditConfirmed={() => {}} onRemoveConfirmed={() => {}} onSaveDraft={() => {}} onProceed={() => {}} />,
    'dark',
    'bn'
  );
  assert.match(bnDarkStage1, /নিশ্চিত যাত্রী \(3\)/);

  const todayDhaka = getDhakaTodayYmd();
  const todayYear = Number(todayDhaka.slice(0, 4));
  const stage2Multi: ConfirmedPassenger[] = [
    { id: 'm1', passportType: 'BD', passportNumber: 'TEST230003', passportMasked: '••••0003', passengerName: 'Ayaan Hossain', dob: `${todayYear - 3}-01-01` },
    { id: 'm2', passportType: 'BD', passportNumber: 'TEST230002', passportMasked: '••••0002', passengerName: 'Tanvir Ahmed', dob: `${todayYear - 9}-01-01` },
    { id: 'm3', passportType: 'Foreign', passportNumber: 'US991122', passportMasked: '••••1122', passengerName: 'Elena Vance', dob: `${todayYear - 34}-01-01`, nationality: 'United States' },
  ];
  const stage2Breakdown = calculateTravelBreakdown(stage2Multi, todayDhaka);
  const bnDarkStage2 = renderTravelWith(
    <TravelDetailsStep passengers={stage2Multi} details={{ travelMode: 'Water', departurePort: 'চট্টগ্রাম বন্দর', destination: 'কলকাতা', travelDate: todayDhaka }} errors={{}} isAuthenticated={false} onChangeDetails={() => {}} onBack={() => {}} onSaveDraft={() => {}} onProceed={() => {}} />,
    'dark',
    'bn'
  );
  assert.match(bnDarkStage2, /জলপথ বহির্গমন বন্দর/);
  assert.match(bnDarkStage2, /চট্টগ্রাম বন্দর/);
  assert.match(bnDarkStage2, /১,৫০০|1,500/);

  const bnDarkStage3 = renderTravelWith(
    <TravelTaxPreviewStep passengers={stage2Breakdown.items} details={{ travelMode: 'Water', departurePort: 'চট্টগ্রাম বন্দর', destination: 'কলকাতা', travelDate: todayDhaka }} totalAmount={1500} receiptMobile="01712345678" passengersConfirmed isAuthenticated={false} onChangePassengersConfirmed={() => {}} onChangeReceiptMobile={() => {}} onEditPassengers={() => {}} onEditDetails={() => {}} onSaveDraft={() => {}} onProceed={() => {}} />,
    'dark',
    'bn'
  );
  assert.match(bnDarkStage3, /মাধ্যম:/);
  assert.match(bnDarkStage3, /বন্দর:/);
  assert.match(bnDarkStage3, /জলপথ \(Water\)/);
  assert.match(bnDarkStage3, /০–৫ বছর · অব্যাহতি/);
});
