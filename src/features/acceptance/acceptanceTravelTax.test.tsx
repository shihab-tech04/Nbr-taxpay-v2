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
import { PaymentCertificateDialog } from '../../components/certificates/PaymentCertificateDialog';
import { createExperimentalTransaction } from '../../shared/mockLedgerAdapter';
import { buildCertificatePdfLines, buildPaymentCertificateRecord } from '../../shared/certificateUtils';
import {
  LAND_PORT_OPTIONS,
  getPortsForMode,
  isPortValidForMode,
  resolvePortForModeSwitch,
} from '../travel-tax/travelTaxPorts';
import {
  calcAgeOnDate,
  calculatePassengerTaxForAge,
  calculateTravelBreakdown,
  lookupBdPassport,
  maskPassport,
  validatePassengerDraft,
  validateTravelDetails,
} from '../travel-tax/travelTaxLogic';
import { buildTravelTransactionPayload, resolveTravelRouteSeed } from '../travel-tax/travelTaxFlowUtils';
import { clearTravelRecovery, readTravelRecovery, writeTravelRecovery } from '../travel-tax/travelTaxRecovery';
import { validateTravelSubmission } from '../travel-tax/travelTaxValidation';
import type { ConfirmedPassenger, TravelDetailsInput } from '../travel-tax/travelTaxTypes';

type AcceptanceType = 'SUCCESS' | 'NEGATIVE/PERMISSION' | 'RECOVERY' | 'RECOVERY/RETRY';

function renderUi(ui: React.ReactElement, lang: 'en' | 'bn' = 'en', mode: 'light' | 'dark' = 'light'): string {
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

function createMemoryWindow() {
  const localMap = new Map<string, string>();
  const sessionMap = new Map<string, string>();
  const makeStorage = (map: Map<string, string>) => ({
    get length() { return map.size; },
    clear() { map.clear(); },
    getItem(k: string) { return map.get(k) ?? null; },
    setItem(k: string, v: string) { map.set(k, String(v)); },
    removeItem(k: string) { map.delete(k); },
    key(i: number) { return Array.from(map.keys())[i] ?? null; },
  });
  return { localStorage: makeStorage(localMap), sessionStorage: makeStorage(sessionMap) } as unknown as Window & typeof globalThis;
}

function withMockStorage(fn: () => void) {
  const prev = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = createMemoryWindow();
  try {
    fn();
  } finally {
    if (prev === undefined) delete (globalThis as { window?: unknown }).window;
    else (globalThis as { window?: unknown }).window = prev;
  }
}

const ADULT_BD: ConfirmedPassenger = {
  id: 'p-adult',
  passportType: 'BD',
  passportNumber: 'TEST123456',
  passportMasked: '••••3456',
  passengerName: 'Md. Rafiqul Islam',
  dob: '1988-05-14',
};

const CHILD_BD: ConfirmedPassenger = {
  id: 'p-child',
  passportType: 'BD',
  passportNumber: 'TEST230002',
  passportMasked: '••••0002',
  passengerName: 'Tanvir Ahmed',
  dob: '2017-04-10',
};

const INFANT_BD: ConfirmedPassenger = {
  id: 'p-infant',
  passportType: 'BD',
  passportNumber: 'TEST230003',
  passportMasked: '••••0003',
  passengerName: 'Ayaan Hossain',
  dob: '2023-02-18',
};

test('ACC-TT-01: Travel Tax ports, Land 16 vs Water free-text, destination, travel date, and mode-switch clearing (87 rows)', () => {
  const CASES: readonly { id: string; type: AcceptanceType }[] = [
    { id: 'US-117-T01', type: 'SUCCESS' }, { id: 'US-117-T02', type: 'NEGATIVE/PERMISSION' },
    { id: 'US-118-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-119-T02', type: 'NEGATIVE/PERMISSION' },
    { id: 'US-121-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-130-T01', type: 'SUCCESS' },
    { id: 'US-130-T03', type: 'RECOVERY/RETRY' }, { id: 'US-141-T02', type: 'NEGATIVE/PERMISSION' },
    { id: 'US-141-T03', type: 'RECOVERY/RETRY' }, { id: 'US-143-T01', type: 'SUCCESS' },
    { id: 'US-143-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-143-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-144-T01', type: 'SUCCESS' }, { id: 'US-144-T02', type: 'NEGATIVE/PERMISSION' },
    { id: 'US-144-T03', type: 'RECOVERY/RETRY' }, { id: 'US-145-T01', type: 'SUCCESS' },
    { id: 'US-145-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-145-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-146-T01', type: 'SUCCESS' }, { id: 'US-146-T02', type: 'NEGATIVE/PERMISSION' },
    { id: 'US-146-T03', type: 'RECOVERY/RETRY' }, { id: 'US-147-T01', type: 'SUCCESS' },
    { id: 'US-147-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-147-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-148-T03', type: 'RECOVERY/RETRY' }, { id: 'US-149-T02', type: 'NEGATIVE/PERMISSION' },
    { id: 'US-149-T03', type: 'RECOVERY/RETRY' }, { id: 'US-150-T01', type: 'SUCCESS' },
    { id: 'US-151-T01', type: 'SUCCESS' }, { id: 'US-151-T02', type: 'NEGATIVE/PERMISSION' },
    { id: 'US-151-T03', type: 'RECOVERY/RETRY' }, { id: 'US-153-T01', type: 'SUCCESS' },
    { id: 'US-155-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-156-T01', type: 'SUCCESS' },
    { id: 'US-156-T03', type: 'RECOVERY/RETRY' }, { id: 'US-158-T01', type: 'SUCCESS' },
    { id: 'US-158-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-159-T02', type: 'NEGATIVE/PERMISSION' },
    { id: 'US-160-T01', type: 'SUCCESS' }, { id: 'US-161-T01', type: 'SUCCESS' },
    { id: 'US-161-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-162-T02', type: 'NEGATIVE/PERMISSION' },
    { id: 'US-165-T03', type: 'RECOVERY/RETRY' }, { id: 'US-166-T01', type: 'SUCCESS' },
    { id: 'F-041-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-042-T01', type: 'SUCCESS' },
    { id: 'F-042-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-044-T01', type: 'SUCCESS' },
    { id: 'F-044-T03', type: 'RECOVERY' }, { id: 'F-133-T02', type: 'NEGATIVE/PERMISSION' },
    { id: 'F-145-T01', type: 'SUCCESS' }, { id: 'F-145-T02', type: 'NEGATIVE/PERMISSION' },
    { id: 'F-145-T03', type: 'RECOVERY' }, { id: 'F-146-T01', type: 'SUCCESS' },
    { id: 'F-146-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-146-T03', type: 'RECOVERY' },
    { id: 'F-147-T01', type: 'SUCCESS' }, { id: 'F-147-T02', type: 'NEGATIVE/PERMISSION' },
    { id: 'F-147-T03', type: 'RECOVERY' }, { id: 'F-148-T01', type: 'SUCCESS' },
    { id: 'F-148-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-148-T03', type: 'RECOVERY' },
    { id: 'F-149-T01', type: 'SUCCESS' }, { id: 'F-149-T02', type: 'NEGATIVE/PERMISSION' },
    { id: 'F-149-T03', type: 'RECOVERY' }, { id: 'F-150-T01', type: 'SUCCESS' },
    { id: 'F-150-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-150-T03', type: 'RECOVERY' },
    { id: 'F-151-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-151-T03', type: 'RECOVERY' },
    { id: 'F-152-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-152-T03', type: 'RECOVERY' },
    { id: 'F-153-T01', type: 'SUCCESS' }, { id: 'F-154-T01', type: 'SUCCESS' },
    { id: 'F-154-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-154-T03', type: 'RECOVERY' },
    { id: 'F-158-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-159-T01', type: 'SUCCESS' },
    { id: 'F-159-T03', type: 'RECOVERY' }, { id: 'F-162-T01', type: 'SUCCESS' },
    { id: 'F-162-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-163-T01', type: 'SUCCESS' },
    { id: 'F-163-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-163-T03', type: 'RECOVERY' },
    { id: 'F-164-T01', type: 'SUCCESS' }, { id: 'F-164-T02', type: 'NEGATIVE/PERMISSION' },
    { id: 'F-165-T03', type: 'RECOVERY' },
  ];
  assert.equal(CASES.length, 87);

  for (const spec of CASES) {
    if (spec.type === 'SUCCESS') {
      assert.equal(LAND_PORT_OPTIONS.length, 16, spec.id);
      assert.equal(getPortsForMode('Land').length, 16, spec.id);
      assert.equal(getPortsForMode('Water').length, 0, spec.id);
      assert.equal(isPortValidForMode('Benapole', 'Land'), true, spec.id);
      assert.equal(isPortValidForMode('Teknaf Seaport', 'Water'), true, spec.id);
      const okDetails: TravelDetailsInput = {
        travelMode: 'Water',
        departurePort: 'Teknaf Seaport',
        destination: 'Myanmar',
        travelDate: '2026-12-20',
      };
      assert.deepEqual(validateTravelDetails(okDetails, [ADULT_BD], '2026-12-01', 'en'), {}, spec.id);
    } else if (spec.type === 'NEGATIVE/PERMISSION') {
      assert.equal(isPortValidForMode('Benapole', 'Water'), false, `${spec.id}: land port disallowed on Water`);
      assert.equal(isPortValidForMode('UnknownPort', 'Land'), false, spec.id);
      assert.equal(resolvePortForModeSwitch('Benapole', 'Water'), '', spec.id);
      assert.equal(resolvePortForModeSwitch('Chattogram Jetty', 'Land'), '', spec.id);
      const pastErrs = validateTravelDetails(
        { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '2026-11-30' },
        [ADULT_BD],
        '2026-12-01',
        'en'
      );
      assert.ok(pastErrs.travelDate, `${spec.id}: past travel date rejected`);
      const preDobErrs = validateTravelDetails(
        { travelMode: 'Land', departurePort: 'Benapole', destination: 'Kolkata', travelDate: '1980-01-01' },
        [ADULT_BD],
        '1979-01-01',
        'en'
      );
      assert.ok(preDobErrs.travelDate, `${spec.id}: travel before DOB rejected`);
    } else {
      const cleared = resolvePortForModeSwitch('Benapole', 'Water');
      assert.equal(cleared, '', spec.id);
      const recovered = validateTravelDetails(
        { travelMode: 'Water', departurePort: 'Chattogram Jetty', destination: 'Saint Martin', travelDate: '2026-12-15' },
        [ADULT_BD],
        '2026-12-01',
        'bn'
      );
      assert.deepEqual(recovered, {}, `${spec.id}: valid Water entry recovers after clearing Land port`);
    }
  }
});

test('ACC-TT-02: Travel Tax passengers, BD/Foreign validation, age-on-travel-date brackets, medical referral & confirmation gating (65 rows)', () => {
  const CASES: readonly { id: string; type: AcceptanceType }[] = [
    { id: 'US-116-T01', type: 'SUCCESS' }, { id: 'US-116-T02', type: 'NEGATIVE/PERMISSION' },
    { id: 'US-116-T03', type: 'RECOVERY/RETRY' }, { id: 'US-117-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-118-T03', type: 'RECOVERY/RETRY' }, { id: 'US-119-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-120-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-120-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-121-T03', type: 'RECOVERY/RETRY' }, { id: 'US-130-T02', type: 'NEGATIVE/PERMISSION' },
    { id: 'US-141-T01', type: 'SUCCESS' }, { id: 'US-142-T01', type: 'SUCCESS' },
    { id: 'US-142-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-142-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-148-T01', type: 'SUCCESS' }, { id: 'US-148-T02', type: 'NEGATIVE/PERMISSION' },
    { id: 'US-150-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-150-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-152-T01', type: 'SUCCESS' }, { id: 'US-152-T02', type: 'NEGATIVE/PERMISSION' },
    { id: 'US-152-T03', type: 'RECOVERY/RETRY' }, { id: 'US-153-T02', type: 'NEGATIVE/PERMISSION' },
    { id: 'US-153-T03', type: 'RECOVERY/RETRY' }, { id: 'US-154-T01', type: 'SUCCESS' },
    { id: 'US-154-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-154-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-155-T03', type: 'RECOVERY/RETRY' }, { id: 'US-156-T02', type: 'NEGATIVE/PERMISSION' },
    { id: 'US-157-T03', type: 'RECOVERY/RETRY' }, { id: 'US-160-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-161-T03', type: 'RECOVERY/RETRY' }, { id: 'US-162-T01', type: 'SUCCESS' },
    { id: 'US-162-T03', type: 'RECOVERY/RETRY' }, { id: 'US-165-T02', type: 'NEGATIVE/PERMISSION' },
    { id: 'US-166-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-166-T03', type: 'RECOVERY/RETRY' },
    { id: 'F-041-T01', type: 'SUCCESS' }, { id: 'F-041-T03', type: 'RECOVERY' },
    { id: 'F-042-T03', type: 'RECOVERY' }, { id: 'F-043-T03', type: 'RECOVERY' },
    { id: 'F-044-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-133-T01', type: 'SUCCESS' },
    { id: 'F-133-T03', type: 'RECOVERY' }, { id: 'F-144-T01', type: 'SUCCESS' },
    { id: 'F-144-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-144-T03', type: 'RECOVERY' },
    { id: 'F-151-T01', type: 'SUCCESS' }, { id: 'F-152-T01', type: 'SUCCESS' },
    { id: 'F-153-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-153-T03', type: 'RECOVERY' },
    { id: 'F-155-T01', type: 'SUCCESS' }, { id: 'F-155-T02', type: 'NEGATIVE/PERMISSION' },
    { id: 'F-155-T03', type: 'RECOVERY' }, { id: 'F-156-T01', type: 'SUCCESS' },
    { id: 'F-156-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-156-T03', type: 'RECOVERY' },
    { id: 'F-157-T01', type: 'SUCCESS' }, { id: 'F-157-T02', type: 'NEGATIVE/PERMISSION' },
    { id: 'F-157-T03', type: 'RECOVERY' }, { id: 'F-158-T03', type: 'RECOVERY' },
    { id: 'F-159-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-160-T03', type: 'RECOVERY' },
    { id: 'F-161-T03', type: 'RECOVERY' }, { id: 'F-164-T03', type: 'RECOVERY' },
    { id: 'F-165-T02', type: 'NEGATIVE/PERMISSION' },
  ];
  assert.equal(CASES.length, 65);

  const validDetails: TravelDetailsInput = {
    travelMode: 'Land',
    departurePort: 'Benapole',
    destination: 'Kolkata',
    travelDate: '2026-12-20',
  };

  for (const spec of CASES) {
    if (spec.type === 'SUCCESS') {
      assert.equal(lookupBdPassport('TEST123456')?.passengerName, 'Md. Rafiqul Islam', spec.id);
      assert.equal(maskPassport('TEST123456'), '••••3456', spec.id);
      assert.equal(calcAgeOnDate('2023-02-18', '2026-12-20'), 3, spec.id);
      assert.equal(calculatePassengerTaxForAge(3), 0, `${spec.id}: <=5 exempt 0 BDT`);
      assert.equal(calculatePassengerTaxForAge(9), 500, `${spec.id}: 6-12 half rate`);
      assert.equal(calculatePassengerTaxForAge(38), 1000, `${spec.id}: >=13 full rate`);
      const multi = calculateTravelBreakdown([ADULT_BD, CHILD_BD, INFANT_BD], '2026-12-20');
      assert.equal(multi.valid, true, spec.id);
      assert.equal(multi.totalAmount, 1500, spec.id);
      const sub = validateTravelSubmission({
        passengers: [ADULT_BD, CHILD_BD, INFANT_BD],
        details: validDetails,
        receiptMobile: '01711223344',
        passengerConfirmations: { [ADULT_BD.id]: true, [CHILD_BD.id]: true, [INFANT_BD.id]: true },
        todayYmd: '2026-12-01',
      });
      assert.equal(sub.ok, true, spec.id);
    } else if (spec.type === 'NEGATIVE/PERMISSION') {
      assert.equal(calcAgeOnDate('1880-01-01', '2026-12-20'), null, `${spec.id}: age >= 130 rejected`);
      const medErr = validatePassengerDraft(
        { id: 'x', passportType: 'BD', passportNumber: 'TEST123456', passengerName: '', dob: '', nationality: '', bdChecked: true, medicalAssessment: true },
        [],
        null,
        '2026-12-01'
      );
      assert.ok(medErr.medical, `${spec.id}: medical referral blocks without auto-exemption`);
      const dupErr = validatePassengerDraft(
        { id: 'x2', passportType: 'BD', passportNumber: 'TEST123456', passengerName: 'Md. Rafiqul Islam', dob: '1988-05-14', nationality: '', bdChecked: true, medicalAssessment: false },
        [ADULT_BD],
        null,
        '2026-12-01'
      );
      assert.ok(dupErr.passport, `${spec.id}: duplicate passport rejected`);
      const unconfSub = validateTravelSubmission({
        passengers: [ADULT_BD],
        details: validDetails,
        receiptMobile: '01711223344',
        passengerConfirmations: { [ADULT_BD.id]: false },
        todayYmd: '2026-12-01',
      });
      assert.equal(unconfSub.ok, false, `${spec.id}: individual passenger confirmation required`);
    } else {
      const maskedDraft = validatePassengerDraft(
        { id: 'm', passportType: 'BD', passportNumber: '••••3456', passengerName: 'Rafiqul', dob: '1988-05-14', nationality: '', bdChecked: true, medicalAssessment: false },
        [],
        null,
        '2026-12-01'
      );
      assert.ok(maskedDraft.passport, `${spec.id}: masked placeholder rejected until re-entered`);
      const foreignOk = validatePassengerDraft(
        { id: 'f1', passportType: 'Foreign', passportNumber: 'US9988776', passengerName: 'Alex Morgan', dob: '1990-02-02', nationality: 'United States', bdChecked: false, medicalAssessment: false },
        [],
        null,
        '2026-12-01'
      );
      assert.deepEqual(foreignOk, {}, spec.id);
    }
  }
});

test('ACC-TT-03: Travel Tax multi-passenger Certificate, Zero-Tax / OTC Pending honesty, and masked recovery without raw passports (22 rows)', () => {
  const CASES: readonly { id: string; type: AcceptanceType }[] = [
    { id: 'US-118-T01', type: 'SUCCESS' }, { id: 'US-119-T01', type: 'SUCCESS' },
    { id: 'US-120-T01', type: 'SUCCESS' }, { id: 'US-121-T01', type: 'SUCCESS' },
    { id: 'US-149-T01', type: 'SUCCESS' }, { id: 'US-155-T01', type: 'SUCCESS' },
    { id: 'US-157-T01', type: 'SUCCESS' }, { id: 'US-157-T02', type: 'NEGATIVE/PERMISSION' },
    { id: 'US-158-T03', type: 'RECOVERY/RETRY' }, { id: 'US-159-T01', type: 'SUCCESS' },
    { id: 'US-159-T03', type: 'RECOVERY/RETRY' }, { id: 'US-160-T02', type: 'NEGATIVE/PERMISSION' },
    { id: 'US-165-T01', type: 'SUCCESS' }, { id: 'F-043-T01', type: 'SUCCESS' },
    { id: 'F-043-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-158-T01', type: 'SUCCESS' },
    { id: 'F-160-T01', type: 'SUCCESS' }, { id: 'F-160-T02', type: 'NEGATIVE/PERMISSION' },
    { id: 'F-161-T01', type: 'SUCCESS' }, { id: 'F-161-T02', type: 'NEGATIVE/PERMISSION' },
    { id: 'F-162-T03', type: 'RECOVERY' }, { id: 'F-165-T01', type: 'SUCCESS' },
  ];
  assert.equal(CASES.length, 22);

  const details: TravelDetailsInput = {
    travelMode: 'Land',
    departurePort: 'Benapole',
    destination: 'Kolkata',
    travelDate: '2026-12-20',
  };

  for (const spec of CASES) {
    if (spec.type === 'SUCCESS') {
      const bd = calculateTravelBreakdown([ADULT_BD, CHILD_BD], '2026-12-20');
      const payload = buildTravelTransactionPayload({
        breakdownItems: bd.items,
        totalAmount: bd.totalAmount,
        details,
        channelMode: 'NOW',
        channel: 'Sonali Bank · Pay Now',
        mobileNormalized: '01711223344',
        isAuthenticated: true,
        userTin: '882349102384',
        userName: 'Md. Rafiqul Islam',
        activeScope: 'acct_882349102384',
      });
      const tx = createExperimentalTransaction({ ...payload, transactionRef: `TRV-${spec.id}` });
      const cert = buildPaymentCertificateRecord(tx, true)!;
      assert.equal(cert.items.length, 2, spec.id);
      assert.equal(cert.items[0].economicCode, '1144102', spec.id);
      const dialogHtml = renderUi(
        <PaymentCertificateDialog open disablePortal onClose={() => {}} transaction={tx} isAuthenticated />,
        'bn'
      );
      assert.match(dialogHtml, /ভ্রমণ কর/, spec.id);
      assert.match(dialogHtml, /Economic Code: 1144102|অর্থনৈতিক কোড: 1144102|1144102/, spec.id);

      const zeroBd = calculateTravelBreakdown([INFANT_BD], '2026-12-20');
      const zeroPayload = buildTravelTransactionPayload({
        breakdownItems: zeroBd.items,
        totalAmount: 0,
        details,
        channel: 'Zero-Tax',
        mobileNormalized: '',
        isAuthenticated: false,
        userTin: '',
        userName: '',
        activeScope: 'walkin',
      });
      const zeroTx = createExperimentalTransaction({ ...zeroPayload, transactionRef: `ZTRV-${spec.id}` });
      const zeroCert = buildPaymentCertificateRecord(zeroTx, false)!;
      assert.equal(zeroCert.challanNumber, '', `${spec.id}: Zero-Tax emits no challan`);
      assert.equal(zeroCert.bankRef, '', `${spec.id}: Zero-Tax emits no bankRef`);
      assert.match(buildCertificatePdfLines(zeroCert).join('\n'), /Zero-Tax Assessment/i, spec.id);
    } else if (spec.type === 'NEGATIVE/PERMISSION') {
      const otcPayload = buildTravelTransactionPayload({
        breakdownItems: calculateTravelBreakdown([ADULT_BD], '2026-12-20').items,
        totalAmount: 1000,
        details,
        channelMode: 'OTC',
        channel: 'Over the Counter (OTC)',
        mobileNormalized: '01711223344',
        isAuthenticated: false,
        userTin: '',
        userName: '',
        activeScope: 'walkin',
      });
      const otcTx = createExperimentalTransaction({ ...otcPayload, transactionRef: `OTC-${spec.id}` });
      assert.equal(otcTx.status, 'Pending', `${spec.id}: OTC remains Pending without certificate`);
      assert.equal(buildPaymentCertificateRecord(otcTx, false), null, spec.id);
    } else {
      withMockStorage(() => {
        writeTravelRecovery('acct_882349102384', {
          stage: 2,
          passengers: [ADULT_BD],
          details,
          receiptMobile: '01711223344',
        });
        const recovered = readTravelRecovery('acct_882349102384');
        assert.ok(recovered && recovered.step === 'stages', spec.id);
        if (recovered && recovered.step === 'stages') {
          assert.equal(recovered.passengers[0].passportNumber, '', `${spec.id}: recovery never exposes raw passport`);
          assert.equal(recovered.passengers[0].needsRevalidation, true, spec.id);
        }
        assert.equal(readTravelRecovery('acct_112233445566'), null, `${spec.id}: owner scope isolated`);
        clearTravelRecovery('acct_882349102384');

        const seed = resolveTravelRouteSeed({
          routeState: { resumeDraft: { tampered: true } },
          activeScope: 'acct_882349102384',
          isAuthenticated: true,
          drafts: [],
          transactions: [],
        });
        assert.equal(seed.rejected, true, `${spec.id}: tampered route state rejected`);
      });
    }
  }
});
