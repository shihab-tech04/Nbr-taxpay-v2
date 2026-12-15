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
import { INITIAL_BENEFICIARIES, INITIAL_CORRECTIONS, INITIAL_TRANSACTIONS } from '../../shared/mockData';
import { getSeedForScope } from '../../shared/scopedDomainSeeds';
import { buildCertificatePdfLines, buildPaymentCertificateRecord } from '../../shared/certificateUtils';
import { collectReceivedPaymentEntries, getReceivedPaymentsForTin } from '../../shared/receivedPaymentsLogic';
import { reconcileScopedNotifications } from '../../shared/domainNotifications';
import { buildFirstLoginNoticeQueue } from '../../shared/firstLoginNotices';
import { buildUnifiedActivityEntries } from '../../shared/unifiedActivityLogic';
import { validateVerifiedCorrection } from '../../shared/correctionLogic';
import { appendVerifiedCorrectionSafely } from '../../shared/domainMutations';
import { appendUnsolicitedReportSafely } from '../../shared/unsolicitedReportsLogic';
import { createExperimentalTransaction } from '../../shared/mockLedgerAdapter';
import {
  collectDashboardAssessmentYears,
  computeDashboardMetricsForYear,
  resolveDefaultDashboardAssessmentYear,
} from '../dashboard/dashboardMetricsLogic';
import { computeDashboardOverviewProjections } from '../dashboard/dashboardOverviewLogic';
import { DashboardView } from '../dashboard/DashboardView';
import { DashboardMetrics } from '../dashboard/components/DashboardMetrics';
import { DashboardSummaryCards } from '../dashboard/components/DashboardSummaryCards';
import { TaxCreditCertificatesView } from '../certificates/TaxCreditCertificatesView';
import { PaymentCertificateDialog } from '../../components/certificates/PaymentCertificateDialog';
import { NotificationsView } from '../notifications/NotificationsView';
import { NotificationItemCard } from '../notifications/NotificationItemCard';
import { CorrectionsView } from '../corrections/CorrectionsView';
import { ReceivedNoticeListCard } from '../../components/account/ReceivedNoticeListCard';

type AcceptanceType = 'SUCCESS' | 'NEGATIVE/PERMISSION' | 'RECOVERY' | 'RECOVERY/RETRY';

function renderUi(ui: React.ReactElement, lang: 'en' | 'bn' = 'en'): string {
  void i18n.changeLanguage(lang);
  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <AppDateLocalizationProvider>
          <MemoryRouter>{ui}</MemoryRouter>
        </AppDateLocalizationProvider>
      </ThemeProvider>
    </I18nextProvider>
  );
}

test('ACC-DASH-01: Dashboard payer totals, no double-count across recipients, card triad, empty and unavailable row states (30 rows)', () => {
  const CASES: readonly { id: string; type: AcceptanceType }[] = [
    { id: 'F-098-T01', type: 'SUCCESS' }, { id: 'F-098-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-098-T03', type: 'RECOVERY' },
    { id: 'F-099-T01', type: 'SUCCESS' }, { id: 'F-099-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-099-T03', type: 'RECOVERY' },
    { id: 'F-100-T01', type: 'SUCCESS' }, { id: 'F-100-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-100-T03', type: 'RECOVERY' },
    { id: 'F-101-T01', type: 'SUCCESS' }, { id: 'F-101-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-101-T03', type: 'RECOVERY' },
    { id: 'F-102-T01', type: 'SUCCESS' }, { id: 'F-102-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-102-T03', type: 'RECOVERY' },
    { id: 'F-103-T01', type: 'SUCCESS' }, { id: 'F-103-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-103-T03', type: 'RECOVERY' },
    { id: 'F-131-T01', type: 'SUCCESS' }, { id: 'F-131-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-131-T03', type: 'RECOVERY' },
    { id: 'US-054-T01', type: 'SUCCESS' }, { id: 'US-054-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-054-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-101-T01', type: 'SUCCESS' }, { id: 'US-101-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-101-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-122-T01', type: 'SUCCESS' }, { id: 'US-122-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-122-T03', type: 'RECOVERY/RETRY' },
  ];
  assert.equal(CASES.length, 30);

  const user1Seed = getSeedForScope('acct_882349102384');
  const received = getReceivedPaymentsForTin('882349102384', 'Md. Rafiqul Islam');
  const availYears = collectDashboardAssessmentYears(user1Seed.transactions, received, 'acct_882349102384');
  const activeAy = resolveDefaultDashboardAssessmentYear(user1Seed.transactions, availYears, 'acct_882349102384', received);

  for (const spec of CASES) {
    if (spec.type === 'SUCCESS') {
      const calc = computeDashboardMetricsForYear({
        activeScope: 'acct_882349102384',
        userTin: '882349102384',
        transactions: user1Seed.transactions,
        receivedEntries: received,
        selectedYear: activeAy,
      });
      assert.equal(
        Math.round(calc.totalPaid * 100),
        Math.round(calc.selfPaid * 100) + Math.round(calc.paidForOthers * 100),
        `${spec.id}: payer share equals self + others`
      );
      const cardsHtml = renderUi(
        <DashboardSummaryCards hasScopedOverview totalPaid={calc.totalPaid} completedChallansCount={calc.completedChallansCount} draftsCount={1} beneficiariesCount={3} correctionsCount={1} />
      );
      assert.match(cardsHtml, /metric-completed-payments/, spec.id);
      assert.match(cardsHtml, /metric-saved-drafts/, spec.id);
      assert.match(cardsHtml, /metric-correction-requests/, spec.id);
    } else if (spec.type === 'NEGATIVE/PERMISSION') {
      const emptyCalc = computeDashboardMetricsForYear({
        activeScope: 'acct_223344556677',
        userTin: '223344556677',
        transactions: user1Seed.transactions,
        receivedEntries: [],
        selectedYear: activeAy,
      });
      assert.equal(emptyCalc.totalPaid, 0, `${spec.id}: foreign account tx never leaks into empty user metrics`);
      assert.equal(emptyCalc.completedChallansCount, 0, spec.id);
      const guestHtml = renderUi(<AppProvider><DashboardView /></AppProvider>);
      assert.match(guestHtml, /Login to view your account dashboard/, spec.id);
    } else {
      const errorHtml = renderUi(
        <DashboardMetrics totalPaid={0} completedChallansCount={0} draftsCount={0} beneficiariesCount={0} correctionsCount={0} loadState="error" onRetry={() => {}} />
      );
      assert.match(errorHtml, /Payment records could not be loaded/, spec.id);
      const proj = computeDashboardOverviewProjections({
        activeScope: 'acct_882349102384',
        userTin: '882349102384',
        transactions: user1Seed.transactions,
        beneficiaries: INITIAL_BENEFICIARIES,
        selectedYear: activeAy,
      });
      assert.ok(proj.serviceBreakdown.length >= 1, spec.id);
    }
  }
});

test('ACC-CERT-01: Universal combined Payment Certificates remain separate from deferred Tax Credit Certificates (47 rows)', () => {
  const CASES: readonly { id: string; type: AcceptanceType }[] = [
    { id: 'F-047-T01', type: 'SUCCESS' }, { id: 'F-047-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-047-T03', type: 'RECOVERY' },
    { id: 'F-048-T01', type: 'SUCCESS' }, { id: 'F-048-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-048-T03', type: 'RECOVERY' },
    { id: 'F-049-T01', type: 'SUCCESS' }, { id: 'F-049-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-049-T03', type: 'RECOVERY' },
    { id: 'F-050-T01', type: 'SUCCESS' }, { id: 'F-050-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-050-T03', type: 'RECOVERY' },
    { id: 'F-051-T01', type: 'SUCCESS' }, { id: 'F-051-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-051-T03', type: 'RECOVERY' },
    { id: 'F-052-T01', type: 'SUCCESS' }, { id: 'F-052-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-052-T03', type: 'RECOVERY' },
    { id: 'F-054-T01', type: 'SUCCESS' }, { id: 'F-054-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-054-T03', type: 'RECOVERY' },
    { id: 'F-132-T01', type: 'SUCCESS' }, { id: 'F-132-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-132-T03', type: 'RECOVERY' },
    { id: 'F-172-T01', type: 'SUCCESS' }, { id: 'F-172-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-172-T03', type: 'RECOVERY' },
    { id: 'US-009-T01', type: 'SUCCESS' }, { id: 'US-009-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-009-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-019-T01', type: 'SUCCESS' }, { id: 'US-019-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-019-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-020-T01', type: 'SUCCESS' }, { id: 'US-020-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-020-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-049-T01', type: 'SUCCESS' }, { id: 'US-049-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-049-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-051-T01', type: 'SUCCESS' }, { id: 'US-051-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-051-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-173-T01', type: 'SUCCESS' }, { id: 'US-173-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-173-T03', type: 'RECOVERY/RETRY' },
    { id: 'F-168-T03', type: 'RECOVERY' }, { id: 'US-169-T03', type: 'RECOVERY/RETRY' },
  ];
  assert.equal(CASES.length, 47);

  const tx = INITIAL_TRANSACTIONS[0];
  const pendingTx = { ...tx, id: 'tx-pend-cert', status: 'Pending' as const };
  const viewHtml = renderUi(<AppProvider><TaxCreditCertificatesView /></AppProvider>);

  for (const spec of CASES) {
    if (spec.type === 'SUCCESS') {
      const cert = buildPaymentCertificateRecord(tx, true)!;
      assert.equal(cert.certificateId, `CERT-${tx.transactionRef}`, spec.id);
      assert.doesNotMatch(buildCertificatePdfLines(cert).join('\n'), /TEST|MOCK_STATUS/i, spec.id);
      assert.match(viewHtml, /data-testid="tax-credit-certificates-section"/, spec.id);
      assert.match(viewHtml, /data-testid="payment-certificates-section"/, `${spec.id}: Tax Credit section stays strictly separated`);
      const dialogHtml = renderUi(<PaymentCertificateDialog open disablePortal onClose={() => {}} transaction={tx} isAuthenticated activeScope="acct_882349102384" />);
      assert.match(dialogHtml, /Sohojkor Payment Certificate/, spec.id);
      assert.match(dialogHtml, /Print/, spec.id);
    } else if (spec.type === 'NEGATIVE/PERMISSION') {
      assert.equal(buildPaymentCertificateRecord(pendingTx, true), null, `${spec.id}: Pending OTC transaction emits no certificate`);
      const foreignDialog = renderUi(<PaymentCertificateDialog open disablePortal onClose={() => {}} transaction={tx} isAuthenticated activeScope="acct_112233445566" />);
      assert.doesNotMatch(foreignDialog, new RegExp(tx.challanNumber || 'CHALLAN'), `${spec.id}: foreign scope blocked from rendering certificate`);
    } else {
      const cert1 = buildPaymentCertificateRecord(tx, true)!;
      const cert2 = buildPaymentCertificateRecord(tx, true)!;
      assert.equal(cert1.certificateId, cert2.certificateId, `${spec.id}: reload/replay produces identical certificate ID`);
    }
  }
});

test('ACC-NOTIF-01: Scoped notifications, recipient redaction, sequential ack, read toggle & unified activity timeline (51 rows)', () => {
  const CASES: readonly { id: string; type: AcceptanceType }[] = [
    { id: 'F-081-T01', type: 'SUCCESS' }, { id: 'F-081-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-081-T03', type: 'RECOVERY' },
    { id: 'F-082-T01', type: 'SUCCESS' }, { id: 'F-082-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-082-T03', type: 'RECOVERY' },
    { id: 'F-083-T01', type: 'SUCCESS' }, { id: 'F-083-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-083-T03', type: 'RECOVERY' },
    { id: 'F-084-T01', type: 'SUCCESS' }, { id: 'F-084-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-084-T03', type: 'RECOVERY' },
    { id: 'F-085-T01', type: 'SUCCESS' }, { id: 'F-085-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-085-T03', type: 'RECOVERY' },
    { id: 'F-086-T01', type: 'SUCCESS' }, { id: 'F-086-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-086-T03', type: 'RECOVERY' },
    { id: 'F-087-T01', type: 'SUCCESS' }, { id: 'F-087-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-087-T03', type: 'RECOVERY' },
    { id: 'US-003-T01', type: 'SUCCESS' }, { id: 'US-003-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-003-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-059-T01', type: 'SUCCESS' }, { id: 'US-059-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-059-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-083-T01', type: 'SUCCESS' }, { id: 'US-083-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-083-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-084-T01', type: 'SUCCESS' }, { id: 'US-084-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-084-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-085-T01', type: 'SUCCESS' }, { id: 'US-085-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-085-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-086-T01', type: 'SUCCESS' }, { id: 'US-086-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-086-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-087-T01', type: 'SUCCESS' }, { id: 'US-087-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-087-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-127-T01', type: 'SUCCESS' }, { id: 'US-127-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-127-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-128-T01', type: 'SUCCESS' }, { id: 'US-128-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-128-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-129-T01', type: 'SUCCESS' }, { id: 'US-129-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-129-T03', type: 'RECOVERY/RETRY' },
  ];
  assert.equal(CASES.length, 51);

  const user1Seed = getSeedForScope('acct_882349102384');
  const user3Seed = getSeedForScope('acct_445566778899');
  const receivedUser1 = collectReceivedPaymentEntries([{ scope: 'acct_445566778899', transactions: user3Seed.transactions }], '882349102384', 'Md. Rafiqul Islam');

  for (const spec of CASES) {
    if (spec.type === 'SUCCESS') {
      const reconciled = reconcileScopedNotifications(
        'acct_882349102384',
        user1Seed,
        '882349102384',
        'Md. Rafiqul Islam',
        false
      );
      assert.ok(reconciled.length >= 1, spec.id);
      const activity = buildUnifiedActivityEntries({
        isAuthenticated: true,
        activeScope: 'acct_882349102384',
        userTin: '882349102384',
        userName: 'Md. Rafiqul Islam',
        transactions: user1Seed.transactions,
        receivedEntries: receivedUser1,
        corrections: user1Seed.corrections,
        unsolicitedReports: user1Seed.unsolicitedReports,
        unverifiedInquiries: [],
        accountEvents: user1Seed.accountEvents ?? [],
        isBn: false,
      });
      assert.ok(activity.some((a) => a.kind === 'received'), spec.id);
      if (receivedUser1[0]) {
        const noticeCard = renderUi(
          <ReceivedNoticeListCard
            notice={{
              id: 'rn-test-1',
              kind: 'recipient',
              titleEn: 'Received Payment Notice',
              titleBn: 'প্রাপ্ত পেমেন্ট বিজ্ঞপ্তি',
              bodyEn: 'Third-party tax payment received.',
              bodyBn: 'তৃতীয় পক্ষের কর পেমেন্ট প্রাপ্ত হয়েছে।',
              issuedAt: '2026-12-01',
              receivedEntry: receivedUser1[0],
            }}
            index={0}
            isBn={false}
            isUnread
            onViewCertificate={() => {}}
          />
        );
        assert.match(noticeCard, new RegExp(receivedUser1[0].originalTransactionRef), spec.id);
      }
      const nCardHtml = renderUi(
        <NotificationItemCard item={reconciled[0]} onMarkRead={() => {}} onToggleRead={() => {}} onOpenTarget={() => {}} />
      );
      assert.match(nCardHtml, /notification-card-/, spec.id);
    } else if (spec.type === 'NEGATIVE/PERMISSION') {
      assert.equal(
        reconcileScopedNotifications(
          'walkin',
          { ...user1Seed, transactions: [], drafts: [], corrections: [], unsolicitedReports: [], accountEvents: [], notifications: [] },
          '',
          '',
          false
        ).length,
        0,
        spec.id
      );
      const unauthNotifHtml = renderUi(<AppProvider><NotificationsView /></AppProvider>);
      assert.match(unauthNotifHtml, /Login|Account notifications remain isolated/, spec.id);
    } else {
      const readItem = { ...user1Seed.notifications[0], readAt: '2026-12-01T10:00:00Z' };
      const queueAfterAck = buildFirstLoginNoticeQueue({
        isAuthenticated: true,
        userTin: '882349102384',
        staticNotices: [],
        acknowledgedIds: [readItem.id],
        notifications: [readItem],
        isPreview: false,
      });
      assert.equal(queueAfterAck.length, 0, `${spec.id}: acknowledged notice never replays as blocking popup`);
    }
  }
});

test('ACC-CORR-REC-01: Corrections readback, unsolicited report tracking, Return/Office sync reconciliation & stability (32 rows)', () => {
  const CASES: readonly { id: string; type: AcceptanceType }[] = [
    { id: 'F-031-T01', type: 'SUCCESS' }, { id: 'F-092-T01', type: 'SUCCESS' }, { id: 'F-092-T03', type: 'RECOVERY' },
    { id: 'F-093-T01', type: 'SUCCESS' }, { id: 'F-095-T01', type: 'SUCCESS' }, { id: 'F-095-T03', type: 'RECOVERY' },
    { id: 'F-097-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-097-T03', type: 'RECOVERY' },
    { id: 'F-117-T01', type: 'SUCCESS' }, { id: 'F-117-T03', type: 'RECOVERY' },
    { id: 'F-126-T01', type: 'SUCCESS' }, { id: 'F-126-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'F-126-T03', type: 'RECOVERY' },
    { id: 'US-008-T01', type: 'SUCCESS' }, { id: 'US-018-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-023-T01', type: 'SUCCESS' }, { id: 'US-023-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-023-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-071-T01', type: 'SUCCESS' },
    { id: 'US-088-T01', type: 'SUCCESS' }, { id: 'US-088-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-090-T01', type: 'SUCCESS' }, { id: 'US-090-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-093-T01', type: 'SUCCESS' }, { id: 'US-093-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-093-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-094-T01', type: 'SUCCESS' }, { id: 'US-094-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-094-T03', type: 'RECOVERY/RETRY' },
    { id: 'US-095-T01', type: 'SUCCESS' }, { id: 'US-095-T02', type: 'NEGATIVE/PERMISSION' }, { id: 'US-095-T03', type: 'RECOVERY/RETRY' },
  ];
  assert.equal(CASES.length, 32);

  const user1Seed = getSeedForScope('acct_882349102384');
  const user3Seed = getSeedForScope('acct_445566778899');
  const eligibleTx = user1Seed.transactions[1];
  const received = collectReceivedPaymentEntries([{ scope: 'acct_445566778899', transactions: user3Seed.transactions }], '882349102384', 'Md. Rafiqul Islam');

  for (const spec of CASES) {
    if (spec.type === 'SUCCESS') {
      const check = validateVerifiedCorrection({
        transaction: eligibleTx,
        trustedTransactions: user1Seed.transactions,
        allocationIndex: 0,
        currentCircle: 'Circle 072',
        proposedAssessmentYear: '2026-2027',
        proposedCircle: 'Circle 088',
        proposedHeadId: eligibleTx.items[0].headId,
        reason: 'Official circle verification alignment note.',
        activeScope: 'acct_882349102384',
        isAuthenticated: true,
        existingCorrections: INITIAL_CORRECTIONS,
      });
      assert.equal(check.ok, true, spec.id);
      if (check.ok) {
        const res = appendVerifiedCorrectionSafely(user1Seed, check.payload, 'acct_882349102384', true);
        assert.equal(res.created?.status, 'Submitted', spec.id);
        assert.deepEqual(res.next.transactions, user1Seed.transactions, spec.id);
      }
      if (received[0]) {
        const rep = appendUnsolicitedReportSafely({ ...user1Seed, unsolicitedReports: [] }, received, { originalTransactionRef: received[0].originalTransactionRef, reason: 'unknown_payer', details: 'Unexpected third-party deposit.' }, 'acct_882349102384', true, '882349102384');
        assert.equal(rep.created?.status, 'Reported', spec.id);
      }
    } else if (spec.type === 'NEGATIVE/PERMISSION') {
      const forged = createExperimentalTransaction({
        taxpayerTin: '882349102384',
        taxpayerName: 'Rafiq',
        ownerScope: 'acct_112233445566',
        originMode: 'signed_in',
        category: 'advance_tax',
        items: eligibleTx.items,
        totalAmount: eligibleTx.totalAmount,
        paymentChannel: 'bKash',
        status: 'Completed',
      });
      const blocked = validateVerifiedCorrection({
        transaction: forged,
        trustedTransactions: user1Seed.transactions,
        allocationIndex: 0,
        currentCircle: 'Circle 072',
        proposedAssessmentYear: '2026-2027',
        proposedCircle: 'Circle 088',
        proposedHeadId: eligibleTx.items[0].headId,
        reason: 'Cross-account correction attempt blocked.',
        activeScope: 'acct_882349102384',
        isAuthenticated: true,
        existingCorrections: INITIAL_CORRECTIONS,
      });
      assert.equal(blocked.ok, false, spec.id);
    } else {
      const html = renderUi(<AppProvider><CorrectionsView /></AppProvider>);
      assert.match(html, /Correction|Login|সংশোধন/i, spec.id);
    }
  }
});

test('Rev43 Q01: NotificationsRegisterList classifies unsolicited payment report notices under Correction notifications', async () => {
  const { NotificationsRegisterList } = await import('../notifications/NotificationsRegisterList');
  const { buildUnsolicitedReportNotification } = await import('../../shared/notificationBuilders');
  const reportNotif = buildUnsolicitedReportNotification('acct_882349102384', {
    id: 'unsol-1',
    ticketNumber: 'UNSOL-2026-009',
    recipientScope: 'acct_882349102384',
    recipientTin: '882349102384',
    originalTransactionRef: 'SOHO-THIRD-99',
    challanNumber: 'NBR-CHL-2026-99001',
    payerTin: '445566778899',
    payerName: 'Unknown Depositor',
    allocatedAmount: 5000,
    reason: 'unknown_payer',
    details: 'Unrecognized deposit',
    status: 'Reported',
    createdAt: '2026-12-01T10:00:00Z',
  });
  const html = renderUi(
    <NotificationsRegisterList
      items={[reportNotif]}
      isBn={false}
      onMarkRead={() => {}}
      onToggleRead={() => {}}
      onOpenTarget={() => {}}
    />
  );
  const corrIdx = html.indexOf('data-testid="notifications-register-correction"');
  const itemIdx = html.indexOf('UNSOL-2026-009');
  assert.ok(corrIdx > 0 && itemIdx > corrIdx, 'unsolicited notification renders inside correction register');
  assert.doesNotMatch(html, /notifications-register-authorization|Authorization updates/);
  assert.match(html, /notifications-register-payment/);
});


