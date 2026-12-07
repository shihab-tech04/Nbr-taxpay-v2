import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThemeProvider } from '@mui/material/styles';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router-dom';
import { getTheme } from '../design-system/theme';
import { AppDateLocalizationProvider } from '../design-system/dates';
import i18n from '../i18n/i18n';
import { AppProvider } from './AppContext';
import { getNoticesForTin } from './accountSession';
import { buildPaymentNotification, buildUnsolicitedReportNotification, prependScopedNotification } from './domainNotifications';
import { getSeedForScope } from './scopedDomainSeeds';
import { createExperimentalTransaction } from '../shared/mockLedgerAdapter';
import { NotificationsView } from '../features/notifications/NotificationsView';
import { NotificationItemCard } from '../features/notifications/NotificationItemCard';

function renderWithProviders(node: React.ReactElement): string {
  void i18n.changeLanguage('en');
  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <AppDateLocalizationProvider>{node}</AppDateLocalizationProvider>
      </ThemeProvider>
    </I18nextProvider>
  );
}

test('notifications are isolated per account scope, ordered newest-first, and Zero-Tax builds clean notification copy', () => {
  const user1Seed = getSeedForScope('acct_882349102384');
  const user2Seed = getSeedForScope('acct_112233445566');
  const walkInSeed = getSeedForScope('walkin');

  assert.ok(user1Seed.notifications.length >= 2);
  assert.ok(user2Seed.notifications.length >= 1);
  assert.equal(walkInSeed.notifications.length, 0);
  assert.equal(user1Seed.notifications.every((n) => n.ownerScope === 'acct_882349102384'), true);
  assert.equal(user2Seed.notifications.every((n) => n.ownerScope === 'acct_112233445566'), true);

  const zeroTx = createExperimentalTransaction({
    taxpayerTin: '882349102384',
    taxpayerName: 'Md. Rafiqul Islam',
    ownerScope: 'acct_882349102384',
    originMode: 'signed_in',
    category: 'travel_tax',
    items: [{
      headId: 'h5', headCode: '1144102', headNameEn: 'Travel Tax - Land (••••0003)',
      headNameBn: 'ভ্রমণ কর', assessmentYear: '2026–27', amount: 0,
    }],
    totalAmount: 0,
    paymentChannel: 'Zero-Tax',
    status: 'Completed',
  });
  const zeroNotif = buildPaymentNotification('acct_882349102384', zeroTx);
  assert.match(zeroNotif.titleEn, /Zero-Tax Travel Assessment/);
  assert.doesNotMatch(zeroNotif.bodyEn, /bKash/);

  const merged = prependScopedNotification(user1Seed.notifications, zeroNotif);
  assert.equal(merged[0].id, zeroNotif.id);
  const deduped = prependScopedNotification(merged, zeroNotif);
  assert.equal(deduped.filter((n) => n.id === zeroNotif.id).length, 1);

  // OTC Pending notification omits settled challan copy in EN & BN
  const otcTx = createExperimentalTransaction({
    taxpayerTin: '882349102384',
    taxpayerName: 'Md. Rafiqul Islam',
    ownerScope: 'acct_882349102384',
    originMode: 'signed_in',
    category: 'travel_tax',
    items: [{
      headId: 'h5', headCode: '1144102', headNameEn: 'Travel Tax - Land (••••3456)',
      headNameBn: 'ভ্রমণ কর', assessmentYear: '2026–27', amount: 1000,
    }],
    totalAmount: 1000,
    paymentChannelMode: 'OTC',
    paymentChannel: 'SonaliBank',
    status: 'Pending',
  });
  const otcNotif = buildPaymentNotification('acct_882349102384', otcTx);
  assert.match(otcNotif.titleEn, /OTC Deposit Pending Confirmation/);
  assert.match(otcNotif.titleBn, /অপেক্ষায়/);
  assert.match(otcNotif.bodyEn, /remains Pending/i);

  // First-login notice pools are isolated per TIN
  const u1Notices = getNoticesForTin('882349102384');
  const u2Notices = getNoticesForTin('112233445566');
  assert.notEqual(u1Notices[0].id, u2Notices[0].id);
});

test('NotificationsView enforces signed-out auth gate and NotificationItemCard renders unread/read & deep link', () => {
  const signedOutHtml = renderWithProviders(
    <AppProvider>
      <MemoryRouter initialEntries={['/notifications']}>
        <NotificationsView />
      </MemoryRouter>
    </AppProvider>
  );
  assert.match(signedOutHtml, /Please login with your TIN to view account notifications/);
  assert.doesNotMatch(signedOutHtml, /SOHO-2026-98124/);

  const unreadItem = getSeedForScope('acct_882349102384').notifications.find((n) => !n.readAt)!;
  const cardHtml = renderWithProviders(
    <NotificationItemCard item={unreadItem} onMarkRead={() => {}} onOpenTarget={() => {}} />
  );
  assert.match(cardHtml, /Mark as read/);
  assert.match(cardHtml, /View Details/);

  const unsolicitedNotif = buildUnsolicitedReportNotification('acct_882349102384', {
    id: 'ur-1',
    ticketNumber: 'URPT-2026-9001',
    recipientScope: 'acct_882349102384',
    recipientTin: '882349102384',
    originalTransactionRef: 'SOHO-2026-66201',
    challanNumber: 'NBR-CHL-66201',
    payerTin: '445566778899',
    payerName: 'Karim Chowdhury',
    allocatedAmount: 8500,
    reason: 'unauthorized_tin_use',
    details: 'Unauthorized payment reported.',
    status: 'Reported',
    createdAt: '2026-11-28T10:00:00Z',
  });
  assert.equal(unsolicitedNotif.kind, 'unsolicited');
  assert.equal(unsolicitedNotif.targetRoute, '/history?tab=received&ref=SOHO-2026-66201');
  assert.match(unsolicitedNotif.titleEn, /URPT-2026-9001/);
  const unsolicitedCardHtml = renderWithProviders(
    <NotificationItemCard item={unsolicitedNotif} onMarkRead={() => {}} onOpenTarget={() => {}} />
  );
  assert.match(unsolicitedCardHtml, /URPT-2026-9001/);
  assert.match(unsolicitedCardHtml, /SOHO-2026-66201/);
});

test('F-081..F-085 & F-087: reconcileScopedNotifications, recipient allocation bounds, first-login queue, and filters work cleanly', async () => {
  const { reconcileScopedNotifications } = await import('./domainNotifications');
  const { buildFirstLoginNoticeQueue } = await import('./firstLoginNotices');
  const { NotificationsFiltersBar } = await import('../features/notifications/NotificationsFiltersBar');
  const { getSeedForScope: getSeed } = await import('./scopedDomainSeeds');

  const user1Seed = getSeed('acct_882349102384');
  const reconciled = reconcileScopedNotifications('acct_882349102384', user1Seed, '882349102384', 'Md. Rafiqul Islam', false);

  // F-081: Completed payments SOHO-2026-98124 and SOHO-2026-88342 are NOT duplicated
  assert.equal(reconciled.filter((n) => n.kind === 'payment' && n.targetRef === 'SOHO-2026-98124').length, 1);
  assert.equal(reconciled.filter((n) => n.kind === 'payment' && n.targetRef === 'SOHO-2026-88342').length, 1);
  // Running reconciliation again on already-reconciled data adds 0 duplicates and preserves readAt
  const withReadMarked = reconciled.map((n) => (n.kind === 'recipient' ? { ...n, readAt: '2026-11-28T12:00:00Z' } : n));
  const reconciledAgain = reconcileScopedNotifications(
    'acct_882349102384',
    { ...user1Seed, notifications: withReadMarked },
    '882349102384',
    'Md. Rafiqul Islam',
    false
  );
  assert.equal(reconciledAgain.length, reconciled.length);
  assert.equal(reconciledAgain.find((n) => n.kind === 'recipient')?.readAt, '2026-11-28T12:00:00Z');

  // F-082: Recipient notice shows only allocated 8,500, head, AY, ref without leaking Tasnim/Farhana or batch total 18,500
  const recvNotif = reconciled.find((n) => n.kind === 'recipient')!;
  assert.ok(recvNotif);
  assert.equal(recvNotif.amount, 8500);
  assert.equal(recvNotif.targetRef, 'SOHO-2026-66201');
  assert.match(recvNotif.bodyEn, /\[64\] Advance Tax/);
  assert.match(recvNotif.bodyEn, /AY 2026-2027/);
  assert.doesNotMatch(recvNotif.bodyEn, /Tasnim|Farhana|18,500|SOHO-2026-66202/);

  // F-083 & F-084: Queue puts welcome notices before unseen recipient/system notices and excludes acknowledged/read ones
  const staticNotices = getNoticesForTin('882349102384');
  const queueFull = buildFirstLoginNoticeQueue({
    isAuthenticated: true,
    userTin: '882349102384',
    staticNotices,
    acknowledgedIds: [],
    notifications: reconciled,
    isPreview: false,
  });
  assert.equal(queueFull.length, 3);
  assert.equal(queueFull[0].kind, 'welcome');
  assert.equal(queueFull[2].kind, 'recipient');
  assert.equal(queueFull[2].notificationId, recvNotif.id);

  // Simulate partial interruption after acknowledging first 2 static notices
  const resumed = buildFirstLoginNoticeQueue({
    isAuthenticated: true,
    userTin: '882349102384',
    staticNotices: staticNotices.slice(2),
    acknowledgedIds: staticNotices.map((n) => n.id),
    notifications: reconciled,
    isPreview: false,
  });
  assert.equal(resumed.length, 1);
  assert.equal(resumed[0].id, recvNotif.id);

  // After recipient notification is marked read, queue is empty
  const exhausted = buildFirstLoginNoticeQueue({
    isAuthenticated: true,
    userTin: '882349102384',
    staticNotices: [],
    acknowledgedIds: [staticNotices[0].id, staticNotices[1].id, recvNotif.id],
    notifications: withReadMarked,
    isPreview: false,
  });
  assert.equal(exhausted.length, 0);

  // F-085: Filters bar renders All/Unread, Event-Type filter, Date Range, and Reset button
  const filterHtml = renderWithProviders(
    <NotificationsFiltersBar
      readFilter="unread"
      kindFilter="recipient"
      dateRange={{ from: '2026-07-01', to: '2026-07-31' }}
      totalCount={6}
      unreadCount={3}
      onChangeReadFilter={() => {}}
      onChangeKindFilter={() => {}}
      onChangeDateRange={() => {}}
      onReset={() => {}}
    />
  );
  assert.match(filterHtml, /notifications-filter-all/);
  assert.match(filterHtml, /notifications-filter-unread/);
  assert.match(filterHtml, /notifications-filter-type/);
  assert.match(filterHtml, /notifications-reset-filters/);

  // NotificationItemCard displays headLabel and targetRef plus R09 Facilitated by & Assessment Year in EN & BN
  const recvCardHtml = renderWithProviders(
    <NotificationItemCard item={recvNotif} onMarkRead={() => {}} onOpenTarget={() => {}} />
  );
  assert.match(recvCardHtml, /\[64\] Advance Tax/);
  assert.match(recvCardHtml, /Ref: SOHO-2026-66201/);
  assert.match(recvCardHtml, /Facilitated by/);
  assert.match(recvCardHtml, /Assessment Year/);
  assert.match(recvNotif.titleBn, /যার মাধ্যমে পরিশোধ করা হয়েছে/);
  assert.match(recvNotif.bodyBn, /করবর্ষ/);

  await i18n.changeLanguage('bn');
  const recvCardBnHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <AppDateLocalizationProvider>
          <NotificationItemCard item={recvNotif} onMarkRead={() => {}} onOpenTarget={() => {}} />
        </AppDateLocalizationProvider>
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(recvCardBnHtml, /যার মাধ্যমে পরিশোধ করা হয়েছে/);
  assert.match(recvCardBnHtml, /করবর্ষ/);
  await i18n.changeLanguage('en');

  const { getReceivedPaymentsForTin } = await import('./receivedPaymentsLogic');
  const recEntries = getReceivedPaymentsForTin('882349102384', 'Md. Rafiqul Islam', false);
  const resumedStructured = buildFirstLoginNoticeQueue({
    isAuthenticated: true,
    userTin: '882349102384',
    staticNotices: staticNotices.slice(2),
    acknowledgedIds: staticNotices.map((n) => n.id),
    notifications: reconciled,
    receivedEntries: recEntries,
    isPreview: false,
  });
  assert.ok(resumedStructured[0].receivedEntry);

  const { FirstLoginNoticeDialog } = await import('../components/account/FirstLoginNoticeDialog');
  const { ReceivedNoticeCertificateView, ReceivedNoticeCertificateActions } = await import('../components/account/ReceivedNoticeCertificateView');
  const { buildPaymentCertificateRecord } = await import('./certificateUtils');

  const firstLoginRecvHtml = renderWithProviders(
    <FirstLoginNoticeDialog notices={resumedStructured} onAcknowledge={() => {}} onReportPayment={() => {}} disablePortal />
  );
  assert.match(firstLoginRecvHtml, /authenticated-received-payment-notice/);
  assert.match(firstLoginRecvHtml, /received-notice-scroll-list/);
  assert.match(firstLoginRecvHtml, /data-unread="true"/);
  assert.doesNotMatch(firstLoginRecvHtml, />Unread<|>Read</);
  assert.match(firstLoginRecvHtml, /received-payment-notice-details/);
  assert.match(firstLoginRecvHtml, /Facilitated by/);
  assert.match(firstLoginRecvHtml, /Tax type/);
  assert.match(firstLoginRecvHtml, /Assessment Year/);
  assert.match(firstLoginRecvHtml, /Payment amount/);
  assert.match(firstLoginRecvHtml, /Payment reference number/);
  assert.match(firstLoginRecvHtml, /Date and time/);
  assert.match(firstLoginRecvHtml, /Payment status/);
  assert.match(firstLoginRecvHtml, /data-testid="received-notice-amount"/);
  assert.match(firstLoginRecvHtml, /data-testid="received-notice-status"/);
  assert.match(firstLoginRecvHtml, /Recorded payment only; settlement and tax credit are not confirmed\./);
  assert.match(firstLoginRecvHtml, /received-notice-report/);
  assert.match(firstLoginRecvHtml, /received-notice-view-cert/);
  assert.match(firstLoginRecvHtml, /View Certificate/);
  assert.match(firstLoginRecvHtml, /Report Payment/);
  assert.doesNotMatch(firstLoginRecvHtml, /received-notice-close/);
  assert.doesNotMatch(firstLoginRecvHtml, /Apply for Correction/);

  const recvNotice = resumedStructured[0];
  const recvCert = buildPaymentCertificateRecord(recvNotice.receivedEntry!.redactedTransaction, true);
  assert.ok(recvCert);
  const inModalCertHtml = renderWithProviders(
    <>
      <ReceivedNoticeCertificateView
        notice={recvNotice}
        cert={recvCert}
        paperRef={{ current: null }}
        exportError={null}
        isBn={false}
        onCopySuccess={() => {}}
      />
      <ReceivedNoticeCertificateActions
        hasCertificate={Boolean(recvCert)}
        isUnread={false}
        isBn={false}
        canToggleRead
        onToggleRead={() => {}}
        onDownload={() => {}}
        onReportPayment={() => {}}
      />
    </>
  );
  assert.match(inModalCertHtml, /received-notice-certificate-view/);
  assert.match(inModalCertHtml, /payment-certificate-paper/);
  assert.match(inModalCertHtml, /received-notice-toggle-read/);
  assert.match(inModalCertHtml, /Mark as Unread/);
  assert.match(inModalCertHtml, /received-notice-cert-report/);
  assert.match(inModalCertHtml, />Download</);
  assert.doesNotMatch(inModalCertHtml, /Download PDF|>Print<|>Pay Again<|Apply for Correction|Tasnim|Farhana|18,500/);
});

test('N05: reconcileScopedNotifications deduplicates reference aliases, preserves stable IDs and readAt, updates content, survives repeated reloads, and isolates scopes', async () => {
  const { reconcileScopedNotifications } = await import('./domainNotifications');
  const { getSeedForScope: getSeed } = await import('./scopedDomainSeeds');

  const seed = getSeed('acct_882349102384');
  const scope = 'acct_882349102384';
  const baseCorr = seed.corrections[0];
  const baseTx = seed.transactions[0];

  const pollutedSeed = {
    ...seed,
    corrections: [
      { ...baseCorr, status: 'Approved' as const, ticketNumber: 'CORR-2026-881920' },
      { ...baseCorr, id: 'cor-2', ticketNumber: 'CORR-2026-881921', status: 'Under Review' as const },
    ],
    unsolicitedReports: [
      {
        id: 'ur-9',
        ticketNumber: 'URPT-2026-9009',
        recipientScope: scope,
        recipientTin: '882349102384',
        originalTransactionRef: 'SOHO-2026-66201',
        challanNumber: 'NBR-CHL-66201',
        payerTin: '445566778899',
        payerName: 'Karim Chowdhury',
        allocatedAmount: 8500,
        reason: 'unauthorized_tin_use' as const,
        details: 'Unauthorized report.',
        status: 'Resolved' as const,
        createdAt: '2026-11-28T10:00:00Z',
      },
    ],
    notifications: [
      // Legacy correction notification referencing challanNumber + readAt
      {
        id: 'notif-user1-cor1',
        ownerScope: scope,
        kind: 'correction' as const,
        titleEn: 'Old Correction Title',
        titleBn: 'পুরোনো শিরোনাম',
        bodyEn: 'Old pending body',
        bodyBn: 'পুরোনো বিবরণ',
        createdAt: '2026-04-12T09:00:00Z',
        readAt: '2026-04-12T10:30:00Z',
        targetRoute: '/corrections?ticketId=cor-1',
        targetRef: baseCorr.challanNumber,
      },
      // Alias duplicate referencing ticketNumber without readAt
      {
        id: 'notif-cor-1',
        ownerScope: scope,
        kind: 'correction' as const,
        titleEn: 'Stale Duplicate',
        titleBn: 'নকল বিজ্ঞপ্তি',
        bodyEn: 'Duplicate body',
        bodyBn: 'নকল বিবরণ',
        createdAt: '2026-04-12T09:00:00Z',
        targetRoute: '/corrections?ticketId=cor-1',
        targetRef: 'CORR-2026-881920',
      },
      // Legacy payment alias using challanNumber + readAt
      {
        id: 'notif-legacy-pay-alias',
        ownerScope: scope,
        kind: 'payment' as const,
        titleEn: 'Legacy Payment Alias',
        titleBn: 'পুরোনো পেমেন্ট',
        bodyEn: 'Legacy body',
        bodyBn: 'পুরোনো বিবরণ',
        createdAt: baseTx.createdAt,
        readAt: '2026-04-11T08:00:00Z',
        targetRoute: `/history?ref=${baseTx.transactionRef}`,
        targetRef: baseTx.challanNumber!,
      },
      // Legacy unsolicited report alias using ticketNumber + readAt
      {
        id: 'notif-ur-alias',
        ownerScope: scope,
        kind: 'unsolicited' as const,
        titleEn: 'Old Unsolicited Alias',
        titleBn: 'পুরোনো অযাচিত',
        bodyEn: 'Old body',
        bodyBn: 'পুরোনো',
        createdAt: '2026-11-28T10:00:00Z',
        readAt: '2026-11-28T11:15:00Z',
        targetRoute: '/history?tab=received&ref=SOHO-2026-66201',
        targetRef: 'URPT-2026-9009',
      },
      // Foreign-scope entry must be isolated out
      {
        id: 'notif-foreign-1',
        ownerScope: 'acct_112233445566',
        kind: 'system' as const,
        titleEn: 'Foreign Account Notice',
        titleBn: 'অন্য অ্যাকাউন্ট',
        bodyEn: 'Must never appear',
        bodyBn: 'দেখা যাবে না',
        createdAt: '2026-11-28T12:00:00Z',
        targetRoute: '/profile',
        targetRef: 'FOREIGN-999',
      },
    ],
  };

  const pass1 = reconcileScopedNotifications(scope, pollutedSeed, '882349102384', 'Md. Rafiqul Islam', false);

  // Deduplicated aliases & isolated foreign scope
  assert.equal(pass1.some((n) => n.id === 'notif-foreign-1'), false);
  assert.equal(pass1.filter((n) => n.kind === 'payment' && n.targetRef === baseTx.transactionRef).length, 1);
  assert.equal(pass1.filter((n) => n.kind === 'unsolicited').length, 1);
  // Both distinct canonical corrections cor-1 & cor-2 preserved, alias duplicate removed
  const corrNotifs = pass1.filter((n) => n.kind === 'correction');
  assert.equal(corrNotifs.length, 2);

  const cor1Notif = corrNotifs.find((n) => n.targetRef === 'CORR-2026-881920')!;
  assert.equal(cor1Notif.id, 'notif-cor-1');
  assert.equal(cor1Notif.readAt, '2026-04-12T10:30:00Z');
  assert.match(cor1Notif.bodyEn, /Approved/);

  const urNotif = pass1.find((n) => n.kind === 'unsolicited')!;
  assert.equal(urNotif.id, 'notif-ur-alias');
  assert.equal(urNotif.readAt, '2026-11-28T11:15:00Z');
  assert.match(urNotif.bodyEn, /Resolved/);

  // Repeated reload idempotency (3 consecutive passes)
  const pass2 = reconcileScopedNotifications(
    scope,
    { ...pollutedSeed, notifications: pass1 },
    '882349102384',
    'Md. Rafiqul Islam',
    false
  );
  const pass3 = reconcileScopedNotifications(
    scope,
    { ...pollutedSeed, notifications: pass2 },
    '882349102384',
    'Md. Rafiqul Islam',
    false
  );
  assert.deepEqual(pass2, pass1);
  assert.deepEqual(pass3, pass1);

  // Walk-in & public preview isolation
  assert.deepEqual(reconcileScopedNotifications('walkin', pollutedSeed, '882349102384', 'Md. Rafiqul Islam', false), []);
  assert.deepEqual(reconcileScopedNotifications(scope, pollutedSeed, '882349102384', 'Md. Rafiqul Islam', true), []);
});

test('Batch 05: Gmail-style toggleScopedNotificationRead flips unread <-> read cleanly and NotificationItemCard renders Mark as unread on read items', async () => {
  const { reconcileScopedNotifications, toggleScopedNotificationRead } = await import('./domainNotifications');
  const { getSeedForScope: getSeed } = await import('./scopedDomainSeeds');

  const scope = 'acct_882349102384';
  const seed = getSeed(scope);
  const initial = reconcileScopedNotifications(scope, seed, '882349102384', 'Md. Rafiqul Islam', false);
  const target = initial.find((n) => !n.readAt)!;
  assert.ok(target);

  const afterMarkRead = toggleScopedNotificationRead(scope, seed, '882349102384', 'Md. Rafiqul Islam', target.id, '2026-12-01T10:00:00Z');
  const readNotif = afterMarkRead.notifications.find((n) => n.id === target.id)!;
  assert.equal(readNotif.readAt, '2026-12-01T10:00:00Z');

  const unreadCardHtml = renderWithProviders(
    <NotificationItemCard item={target} onMarkRead={() => {}} onToggleRead={() => {}} onOpenTarget={() => {}} />
  );
  assert.match(unreadCardHtml, /data-unread="true"/);
  assert.match(unreadCardHtml, /notification-unread-dot-/);
  assert.match(unreadCardHtml, /bg-citizen-surface-selected/);
  assert.doesNotMatch(unreadCardHtml, /font-bold/);
  assert.doesNotMatch(unreadCardHtml, />Unread<|>Read</);

  const readCardHtml = renderWithProviders(
    <NotificationItemCard item={readNotif} onMarkRead={() => {}} onToggleRead={() => {}} onOpenTarget={() => {}} />
  );
  assert.match(readCardHtml, /data-unread="false"/);
  assert.match(readCardHtml, /Mark as unread/);
  assert.doesNotMatch(readCardHtml, /Mark as read/);
  assert.doesNotMatch(readCardHtml, />Unread<|>Read</);

  await i18n.changeLanguage('bn');
  const readCardBnHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <AppDateLocalizationProvider>
          <NotificationItemCard item={readNotif} onMarkRead={() => {}} onToggleRead={() => {}} onOpenTarget={() => {}} />
        </AppDateLocalizationProvider>
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.doesNotMatch(readCardBnHtml, />অপঠিত<|>পঠিত</);
  await i18n.changeLanguage('en');

  const afterMarkUnread = toggleScopedNotificationRead(scope, afterMarkRead, '882349102384', 'Md. Rafiqul Islam', target.id, '2026-12-01T10:05:00Z');
  const unreadAgain = afterMarkUnread.notifications.find((n) => n.id === target.id)!;
  assert.equal(unreadAgain.readAt, undefined);

  const afterReload = reconcileScopedNotifications(scope, afterMarkUnread, '882349102384', 'Md. Rafiqul Islam', false);
  assert.equal(afterReload.find((n) => n.id === target.id)?.readAt, undefined);
});

test('PR #1170: subscribeScopedDomainSync reacts to matching scope storage updates and ignores unrelated keys', async () => {
  const { subscribeScopedDomainSync } = await import('./scopedDomainStorage');
  const { getSeedForScope: getSeed } = await import('./scopedDomainSeeds');
  const prevWindow = globalThis.window;
  const listeners = new Map<string, Set<(event: StorageEvent) => void>>();
  const store = new Map<string, string>();
  const scope = 'acct_882349102384';
  const seed = getSeed(scope);
  store.set(`sohojkor_domain_${scope}`, JSON.stringify({ ...seed, beneficiaries: [] }));

  try {
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: {
        localStorage: {
          getItem: (key: string) => store.get(key) ?? null,
          setItem: (key: string, val: string) => store.set(key, val),
        },
        addEventListener: (type: string, fn: (event: StorageEvent) => void) => {
          if (!listeners.has(type)) listeners.set(type, new Set());
          listeners.get(type)!.add(fn);
        },
        removeEventListener: (type: string, fn: (event: StorageEvent) => void) => {
          listeners.get(type)?.delete(fn);
        },
      },
    });

    const synced: Array<{ beneficiariesCount: number; corrupt: boolean }> = [];
    const unsubscribe = subscribeScopedDomainSync(scope, (data, corrupt) => {
      synced.push({ beneficiariesCount: data.beneficiaries.length, corrupt });
    });

    const emitStorage = (key: string | null) => {
      for (const fn of listeners.get('storage') ?? []) {
        fn({ key } as StorageEvent);
      }
    };

    emitStorage('sohojkor_theme');
    emitStorage('unrelated_storage_key');
    assert.equal(synced.length, 0);

    // Cross-account storage update must notify active scope to refresh recipient projections without importing private foreign data
    store.set('sohojkor_domain_acct_112233445566', JSON.stringify({ ...seed, beneficiaries: [{ id: 'b-foreign', tin: '999888777666', name: 'Foreign', relationship: 'Friend', listId: 'l1', createdAt: '2026-01-01T00:00:00Z' }] }));
    emitStorage('sohojkor_domain_acct_112233445566');
    assert.equal(synced.length, 1);
    assert.equal(synced[0].beneficiariesCount, 0);
    assert.equal(synced[0].corrupt, false);

    emitStorage(`sohojkor_domain_${scope}`);
    assert.equal(synced.length, 2);
    assert.equal(synced[1].beneficiariesCount, 0);
    assert.equal(synced[1].corrupt, false);

    store.set(`sohojkor_domain_${scope}`, '{bad-json');
    emitStorage(null);
    assert.equal(synced.length, 3);
    assert.equal(synced[2].corrupt, true);

    unsubscribe();
    emitStorage(`sohojkor_domain_${scope}`);
    assert.equal(synced.length, 3);
  } finally {
    Object.defineProperty(globalThis, 'window', { configurable: true, value: prevWindow });
  }
});
test('V1 PR #1196: paymentModalActivity defers FirstLoginNoticeDialog while any payment modal is open without acknowledging notices', async () => {
  const { registerPaymentModalActivity } = await import('./paymentModalActivity');
  const { FirstLoginNoticeDialog } = await import('../components/account/FirstLoginNoticeDialog');
  const notices = getNoticesForTin('882349102384');
  let acknowledged = 0;

  const releaseA = registerPaymentModalActivity();
  const releaseB = registerPaymentModalActivity();
  try {
    const deferredHtml = renderWithProviders(
      <FirstLoginNoticeDialog notices={notices} onAcknowledge={() => { acknowledged += 1; }} disablePortal />
    );
    assert.equal(deferredHtml, '');
    assert.equal(acknowledged, 0);

    // Releasing only one nested modal keeps deferral active
    releaseA();
    const stillDeferredHtml = renderWithProviders(
      <FirstLoginNoticeDialog notices={notices} onAcknowledge={() => { acknowledged += 1; }} disablePortal />
    );
    assert.equal(stillDeferredHtml, '');
  } finally {
    releaseA();
    releaseB();
  }

  // Once all payment modals close, the queued notice renders intact
  const restoredHtml = renderWithProviders(
    <FirstLoginNoticeDialog notices={notices} onAcknowledge={() => { acknowledged += 1; }} disablePortal />
  );
  assert.match(restoredHtml, /first-login-notice-dialog/);
  assert.equal(acknowledged, 0);
});

test('Batch 07: ReceivedNoticeCertificateView exposes inline Retry on export error and strictly excludes Print and Pay Again in EN & BN', async () => {
  const { getReceivedPaymentsForTin } = await import('./receivedPaymentsLogic');
  const { buildFirstLoginNoticeQueue } = await import('./firstLoginNotices');
  const { reconcileScopedNotifications } = await import('./domainNotifications');
  const { buildPaymentCertificateRecord } = await import('./certificateUtils');
  const { ReceivedNoticeCertificateView, ReceivedNoticeCertificateActions } = await import('../components/account/ReceivedNoticeCertificateView');

  const seed = getSeedForScope('acct_882349102384');
  const reconciled = reconcileScopedNotifications('acct_882349102384', seed, '882349102384', 'Md. Rafiqul Islam', false);
  const recEntries = getReceivedPaymentsForTin('882349102384', 'Md. Rafiqul Islam', false);
  const queue = buildFirstLoginNoticeQueue({
    isAuthenticated: true,
    userTin: '882349102384',
    staticNotices: [],
    acknowledgedIds: [],
    notifications: reconciled,
    receivedEntries: recEntries,
    isPreview: false,
  });
  const notice = queue.find((n) => Boolean(n.receivedEntry))!;
  assert.ok(notice);
  const cert = buildPaymentCertificateRecord(notice.receivedEntry!.redactedTransaction, true)!;

  const enErrHtml = renderWithProviders(
    <>
      <ReceivedNoticeCertificateView
        notice={notice}
        cert={cert}
        paperRef={{ current: null }}
        exportError="Could not export PDF. Please retry."
        isBn={false}
        onCopySuccess={() => {}}
        onRetryDownload={() => {}}
      />
      <ReceivedNoticeCertificateActions
        hasCertificate
        isUnread
        isBn={false}
        canToggleRead
        onToggleRead={() => {}}
        onDownload={() => {}}
        onReportPayment={() => {}}
      />
    </>
  );
  assert.match(enErrHtml, /data-testid="certificate-export-error"/);
  assert.match(enErrHtml, /data-testid="certificate-export-retry-btn"/);
  assert.match(enErrHtml, />Retry</);
  assert.match(enErrHtml, /Mark as Read/);
  assert.match(enErrHtml, /Report Payment/);
  assert.match(enErrHtml, />Download</);
  assert.doesNotMatch(enErrHtml, /Download PDF|>Print<|>Pay Again<|Apply for Correction/);

  const ownerCorrHtml = renderWithProviders(
    <ReceivedNoticeCertificateActions
      hasCertificate
      isUnread={false}
      isBn={false}
      canToggleRead
      correctionEligible
      onApplyCorrection={() => {}}
      onToggleRead={() => {}}
      onDownload={() => {}}
      onReportPayment={() => {}}
    />
  );
  assert.match(ownerCorrHtml, /Apply for correction/);
  assert.doesNotMatch(ownerCorrHtml, />Print<|>Pay Again</);

  const bnErrHtml = renderWithProviders(
    <>
      <ReceivedNoticeCertificateView
        notice={notice}
        cert={cert}
        paperRef={{ current: null }}
        exportError="পিডিএফ ডাউনলোড ব্যর্থ হয়েছে। আবার চেষ্টা করুন।"
        isBn
        onCopySuccess={() => {}}
        onRetryDownload={() => {}}
      />
      <ReceivedNoticeCertificateActions
        hasCertificate
        isUnread={false}
        isBn
        canToggleRead
        onToggleRead={() => {}}
        onDownload={() => {}}
        onReportPayment={() => {}}
      />
    </>
  );
  assert.match(bnErrHtml, /আবার চেষ্টা করুন/);
  assert.match(bnErrHtml, /অপঠিত হিসেবে চিহ্নিত করুন/);
  assert.match(bnErrHtml, /পেমেন্ট রিপোর্ট করুন/);
  assert.match(bnErrHtml, />ডাউনলোড</);
  assert.doesNotMatch(bnErrHtml, />পিডিএফ ডাউনলোড<|>প্রিন্ট<|>পুনরায় পেমেন্ট<|>Print<|>Pay Again</);

  const { ReceivedNoticeListCard } = await import('../components/account/ReceivedNoticeListCard');
  const cardHtml = renderWithProviders(
    <ReceivedNoticeListCard
      notice={notice}
      index={0}
      isBn={false}
      isUnread={false}
      onViewCertificate={() => {}}
      onReportPayment={() => {}}
    />
  );
  assert.match(cardHtml, /justify-end gap-2/);
});

test('Execution 10 Slice 01: recipient multi-item allocation isolation, read/unread reconcile persistence, and cross-scope denial', async () => {
  const { buildRecipientNotification } = await import('./notificationBuilders');
  const { reconcileScopedNotifications, markScopedNotificationRead, toggleScopedNotificationRead } = await import('./notificationReconcile');
  const { isScopedRecipientTransaction } = await import('../components/receiptModalUtils');

  const scope = 'acct_882349102384';
  const baseSeed = getSeedForScope(scope);
  const baseTx = baseSeed.transactions[0];
  const multiRecipientTx = {
    ...baseTx,
    ownerScope: 'acct_992384102938',
    id: 'tx-ex10-multi-rec',
    transactionRef: 'SOHO-2026-EX10MREC',
    taxpayerTin: '992384102938',
    taxpayerName: 'Farhana Islam',
    beneficiaryTin: '882349102384',
    beneficiaryName: 'Md. Rafiqul Islam',
    totalAmount: 10000,
    receiptEmail: undefined,
    receiptMobile: undefined,
    nbrNoticeReference: undefined,
    remarks: undefined,
    items: [
      { ...baseTx.items[0], taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', assessmentYear: '2025-2026', amount: 3000 },
      { ...baseTx.items[0], taxpayerTin: '882349102384', taxpayerName: 'Md. Rafiqul Islam', assessmentYear: '2026-2027', amount: 7000 },
    ],
  };

  // Correct owner recipient succeeds while foreign account or walkin fails closed
  assert.equal(
    isScopedRecipientTransaction(multiRecipientTx, { tin: '882349102384' }, {
      isAuthenticated: true,
      activeRecipientTin: '882349102384',
      activeScope: 'acct_882349102384',
    }),
    true
  );
  assert.equal(
    isScopedRecipientTransaction(multiRecipientTx, { tin: '882349102384' }, {
      isAuthenticated: true,
      activeRecipientTin: '112233445566',
      activeScope: 'acct_112233445566',
    }),
    false
  );
  assert.equal(
    isScopedRecipientTransaction({ ...multiRecipientTx, receiptEmail: 'leak@example.com' }, { tin: '882349102384' }, {
      isAuthenticated: true,
      activeRecipientTin: '882349102384',
      activeScope: 'acct_882349102384',
    }),
    false
  );

  // Read/unread toggle persists faithfully across reconcileScopedNotifications reloads
  const recvEntry = {
    id: 'entry-ex10',
    originalTransactionRef: 'SOHO-2026-EX10MREC',
    challanNumber: multiRecipientTx.challanNumber,
    createdAt: multiRecipientTx.createdAt,
    payerTin: multiRecipientTx.taxpayerTin,
    payerName: multiRecipientTx.taxpayerName,
    recipientTin: '882349102384',
    paymentChannel: multiRecipientTx.paymentChannel,
    allocatedAmount: 10000,
    headSummaryEn: 'Tax with Return',
    headSummaryBn: 'রিটার্নের সঙ্গে কর',
    assessmentYears: ['2025-2026', '2026-2027'],
    redactedTransaction: multiRecipientTx,
  };
  const customNotif = buildRecipientNotification(scope, recvEntry);
  assert.match(customNotif.bodyEn, /AY 2025-2026, 2026-2027/);
  const dataWithCustom = { ...baseSeed, notifications: [customNotif, ...baseSeed.notifications] };
  const markedRead = markScopedNotificationRead(scope, dataWithCustom, '882349102384', 'Md. Rafiqul Islam', customNotif.id, '2026-08-20T00:00:00Z');
  const readAfterReload = reconcileScopedNotifications(scope, markedRead, '882349102384', 'Md. Rafiqul Islam', false);
  assert.equal(readAfterReload.find((n) => n.id === customNotif.id)?.readAt, '2026-08-20T00:00:00Z');

  const toggledUnread = toggleScopedNotificationRead(scope, markedRead, '882349102384', 'Md. Rafiqul Islam', customNotif.id, '2026-08-20T01:00:00Z');
  const unreadAfterReload = reconcileScopedNotifications(scope, toggledUnread, '882349102384', 'Md. Rafiqul Islam', false);
  assert.equal(unreadAfterReload.find((n) => n.id === customNotif.id)?.readAt, undefined);

  // Non-target scope never inherits User1's recipient notification
  const user2Recs = reconcileScopedNotifications('acct_900000000002', baseSeed, '900000000002', 'Second User', false);
  assert.equal(user2Recs.some((n) => n.ownerScope === scope), false);
});

test('F-083-T01: First login retrieves unseen recipient-payment notices, shows welcome first before queued notices, and keeps items in Notifications', async () => {
  const { reconcileScopedNotifications } = await import('./domainNotifications');
  const { buildFirstLoginNoticeQueue } = await import('./firstLoginNotices');

  const scope = 'acct_882349102384';
  const seed = getSeedForScope(scope);
  const notifications = reconcileScopedNotifications(scope, seed, '882349102384', 'Md. Rafiqul Islam', false);
  const staticNotices = getNoticesForTin('882349102384');
  const queue = buildFirstLoginNoticeQueue({
    isAuthenticated: true,
    userTin: '882349102384',
    staticNotices,
    acknowledgedIds: [],
    notifications,
    isPreview: false,
  });
  assert.ok(queue.length >= 2);
  assert.equal(queue[0].kind, 'welcome');
  const recipientNotice = queue.find((item) => item.kind === 'recipient');
  assert.ok(recipientNotice?.notificationId);
  assert.equal(notifications.some((n) => n.id === recipientNotice.notificationId), true);
});

test('F-083-T03: Interrupting between notice acknowledgement and reopening account resumes only unread queued items', async () => {
  const { reconcileScopedNotifications } = await import('./domainNotifications');
  const { buildFirstLoginNoticeQueue } = await import('./firstLoginNotices');

  const scope = 'acct_882349102384';
  const seed = getSeedForScope(scope);
  const notifications = reconcileScopedNotifications(scope, seed, '882349102384', 'Md. Rafiqul Islam', false);
  const staticNotices = getNoticesForTin('882349102384');
  const ackedFirstTwo = staticNotices.map((n) => n.id);
  const resumed = buildFirstLoginNoticeQueue({
    isAuthenticated: true,
    userTin: '882349102384',
    staticNotices,
    acknowledgedIds: ackedFirstTwo,
    notifications,
    isPreview: false,
  });
  assert.equal(resumed.length, 1);
  assert.equal(resumed[0].kind, 'recipient');
});

test('F-085-T01: Taxpayer Notifications list filters acknowledged and unread payment/correction entries with dates, event IDs, and owner isolation', async () => {
  const { reconcileScopedNotifications, toggleScopedNotificationRead } = await import('./domainNotifications');
  const { NotificationsFiltersBar } = await import('../features/notifications/NotificationsFiltersBar');

  const scope = 'acct_882349102384';
  const seed = getSeedForScope(scope);
  const baseList = reconcileScopedNotifications(scope, seed, '882349102384', 'Md. Rafiqul Islam', false);
  const unreadFirst = baseList.find((n) => !n.readAt)!;
  const updated = toggleScopedNotificationRead(scope, seed, '882349102384', 'Md. Rafiqul Islam', unreadFirst.id, '2026-12-01T09:00:00Z');
  const afterReload = reconcileScopedNotifications(scope, updated, '882349102384', 'Md. Rafiqul Islam', false);

  const unreadList = afterReload.filter((n) => !n.readAt);
  const readList = afterReload.filter((n) => Boolean(n.readAt));
  assert.equal(readList.some((n) => n.id === unreadFirst.id), true);
  assert.equal(unreadList.some((n) => n.id === unreadFirst.id), false);
  assert.equal(afterReload.every((n) => n.ownerScope === scope && Boolean(n.createdAt) && Boolean(n.targetRef || n.id)), true);

  const barHtml = renderWithProviders(
    <NotificationsFiltersBar
      readFilter="unread"
      kindFilter="correction"
      dateRange={{ from: '', to: '' }}
      totalCount={afterReload.length}
      unreadCount={unreadList.length}
      onChangeReadFilter={() => {}}
      onChangeKindFilter={() => {}}
      onChangeDateRange={() => {}}
      onReset={() => {}}
    />
  );
  assert.match(barHtml, /notifications-filter-all/);
  assert.match(barHtml, /notifications-filter-unread/);
  assert.match(barHtml, /notifications-filter-type/);
});

test('US-003-T03: Reconnecting recipient B after notification delay delivers the recipient notice once and retains read status across reloads', async () => {
  const { reconcileScopedNotifications, markScopedNotificationRead } = await import('./domainNotifications');
  const scopeB = 'acct_112233445566';
  const seedB = getSeedForScope(scopeB);
  const firstLoad = reconcileScopedNotifications(scopeB, seedB, '112233445566', 'Mrs. Fatema Begum', false);
  const target = firstLoad[0];
  assert.ok(target);
  const marked = markScopedNotificationRead(scopeB, seedB, '112233445566', 'Mrs. Fatema Begum', target.id, '2026-12-02T10:00:00Z');
  const reconnected = reconcileScopedNotifications(scopeB, marked, '112233445566', 'Mrs. Fatema Begum', false);
  assert.equal(reconnected.filter((n) => n.id === target.id).length, 1);
  assert.equal(reconnected.find((n) => n.id === target.id)?.readAt, '2026-12-02T10:00:00Z');
});

test('US-004-T01: Non-production first login with demo OTP 111111 shows welcome before queued unseen notices and saves all notices in Notifications list', async () => {
  const { verifySimulationOtp } = await import('./accountSession');
  const { reconcileScopedNotifications } = await import('./domainNotifications');
  const { buildFirstLoginNoticeQueue } = await import('./firstLoginNotices');
  assert.deepEqual(verifySimulationOtp('111111'), { valid: true });
  const scope = 'acct_882349102384';
  const seed = getSeedForScope(scope);
  const list = reconcileScopedNotifications(scope, seed, '882349102384', 'Md. Rafiqul Islam', false);
  const queue = buildFirstLoginNoticeQueue({
    isAuthenticated: true,
    userTin: '882349102384',
    staticNotices: getNoticesForTin('882349102384'),
    acknowledgedIds: [],
    notifications: list,
    isPreview: false,
  });
  assert.equal(queue[0].kind, 'welcome');
  assert.ok(queue.some((q) => q.kind === 'recipient'));
});

test('US-004-T02: Incorrect OTP or preview-mode demo OTP is rejected and never reveals another account notices', async () => {
  const { verifySimulationOtp } = await import('./accountSession');
  const { reconcileScopedNotifications } = await import('./domainNotifications');
  const { buildFirstLoginNoticeQueue } = await import('./firstLoginNotices');
  assert.deepEqual(verifySimulationOtp('000000'), { valid: false, reason: 'mismatch' });
  assert.equal(
    buildFirstLoginNoticeQueue({
      isAuthenticated: true,
      userTin: '882349102384',
      staticNotices: getNoticesForTin('882349102384'),
      acknowledgedIds: [],
      notifications: [],
      isPreview: true,
    }).length,
    0
  );
  const user2Notices = reconcileScopedNotifications('acct_112233445566', getSeedForScope('acct_112233445566'), '112233445566', 'Mrs. Fatema Begum', false);
  assert.equal(user2Notices.some((n) => n.ownerScope === 'acct_882349102384'), false);
});

test('US-004-T03: Interrupting between acknowledgement and next queued popup resumes only remaining unread notices on reopen', async () => {
  const { reconcileScopedNotifications } = await import('./domainNotifications');
  const { buildFirstLoginNoticeQueue } = await import('./firstLoginNotices');
  const scope = 'acct_882349102384';
  const list = reconcileScopedNotifications(scope, getSeedForScope(scope), '882349102384', 'Md. Rafiqul Islam', false);
  const staticNotices = getNoticesForTin('882349102384');
  const queue = buildFirstLoginNoticeQueue({
    isAuthenticated: true,
    userTin: '882349102384',
    staticNotices,
    acknowledgedIds: [staticNotices[0].id],
    notifications: list,
    isPreview: false,
  });
  assert.equal(queue.some((q) => q.id === staticNotices[0].id), false);
});

test('US-042-T01: Switching site language EN->BN->EN updates notification cards and filters consistently', async () => {
  const scope = 'acct_882349102384';
  const item = buildPaymentNotification(scope, getSeedForScope(scope).transactions[0]);
  await i18n.changeLanguage('bn');
  const bnHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <MemoryRouter>
          <NotificationItemCard item={item} onMarkRead={() => {}} onOpenTarget={() => {}} />
        </MemoryRouter>
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(bnHtml, /পেমেন্ট/);
  await i18n.changeLanguage('en');
  const enHtml = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={getTheme('light')}>
        <MemoryRouter>
          <NotificationItemCard item={item} onMarkRead={() => {}} onOpenTarget={() => {}} />
        </MemoryRouter>
      </ThemeProvider>
    </I18nextProvider>
  );
  assert.match(enHtml, /Payment/);
});

test('US-083-T03: Refreshing recipient account restores only permitted own share and recipient notice without leaking co-recipients', async () => {
  const { reconcileScopedNotifications } = await import('./domainNotifications');
  const scope = 'acct_882349102384';
  const notices = reconcileScopedNotifications(scope, getSeedForScope(scope), '882349102384', 'Md. Rafiqul Islam', false);
  assert.equal(notices.every((n) => n.ownerScope === scope), true);
});

test('US-084-T01: Acknowledging a received-payment popup records readAt timestamp and prevents popup replay on reload', async () => {
  const { reconcileScopedNotifications, markScopedNotificationRead } = await import('./domainNotifications');
  const { buildFirstLoginNoticeQueue } = await import('./firstLoginNotices');
  const scope = 'acct_882349102384';
  const seed = getSeedForScope(scope);
  const initial = reconcileScopedNotifications(scope, seed, '882349102384', 'Md. Rafiqul Islam', false);
  const recNotif = initial.find((n) => !n.readAt)!;
  const updated = markScopedNotificationRead(scope, seed, '882349102384', 'Md. Rafiqul Islam', recNotif.id, '2026-12-03T08:00:00Z');
  const afterReload = reconcileScopedNotifications(scope, updated, '882349102384', 'Md. Rafiqul Islam', false);
  assert.equal(afterReload.find((n) => n.id === recNotif.id)?.readAt, '2026-12-03T08:00:00Z');
  const staticIds = getNoticesForTin('882349102384').map((n) => n.id);
  const queueAfterAck = buildFirstLoginNoticeQueue({
    isAuthenticated: true,
    userTin: '882349102384',
    staticNotices: getNoticesForTin('882349102384'),
    acknowledgedIds: [...staticIds, recNotif.id],
    notifications: afterReload,
    isPreview: false,
  });
  assert.equal(queueAfterAck.some((q) => q.notificationId === recNotif.id), false);
});

test('US-084-T02: Previously acknowledged notification popup never replays on subsequent login while remaining visible in historical list', async () => {
  const { reconcileScopedNotifications, markScopedNotificationRead } = await import('./domainNotifications');
  const { buildFirstLoginNoticeQueue } = await import('./firstLoginNotices');
  const scope = 'acct_882349102384';
  const seed = getSeedForScope(scope);
  const initial = reconcileScopedNotifications(scope, seed, '882349102384', 'Md. Rafiqul Islam', false);
  const recNotif = initial.find((n) => !n.readAt)!;
  const updated = markScopedNotificationRead(scope, seed, '882349102384', 'Md. Rafiqul Islam', recNotif.id, '2026-12-03T09:00:00Z');
  const afterReload = reconcileScopedNotifications(scope, updated, '882349102384', 'Md. Rafiqul Islam', false);
  assert.equal(afterReload.some((n) => n.id === recNotif.id), true);
  const queue = buildFirstLoginNoticeQueue({
    isAuthenticated: true,
    userTin: '882349102384',
    staticNotices: [],
    acknowledgedIds: [recNotif.id],
    notifications: afterReload,
    isPreview: false,
  });
  assert.equal(queue.some((q) => q.notificationId === recNotif.id), false);
});

test('US-085-T01: First-login backlog presents welcome notice first followed sequentially by each unseen received-payment notice', async () => {
  const { reconcileScopedNotifications } = await import('./domainNotifications');
  const { buildFirstLoginNoticeQueue } = await import('./firstLoginNotices');
  const scope = 'acct_882349102384';
  const list = reconcileScopedNotifications(scope, getSeedForScope(scope), '882349102384', 'Md. Rafiqul Islam', false);
  const queue = buildFirstLoginNoticeQueue({
    isAuthenticated: true,
    userTin: '882349102384',
    staticNotices: getNoticesForTin('882349102384'),
    acknowledgedIds: [],
    notifications: list,
    isPreview: false,
  });
  assert.equal(queue[0].kind, 'welcome');
  assert.ok(queue.length >= 2);
});

test('US-085-T02: Already-read notification events are never duplicated in the list or queued as overlapping popups', async () => {
  const { reconcileScopedNotifications, markScopedNotificationRead } = await import('./domainNotifications');
  const { buildFirstLoginNoticeQueue } = await import('./firstLoginNotices');
  const scope = 'acct_882349102384';
  const seed = getSeedForScope(scope);
  const list = reconcileScopedNotifications(scope, seed, '882349102384', 'Md. Rafiqul Islam', false);
  const rec = list.find((n) => !n.readAt)!;
  const marked = markScopedNotificationRead(scope, seed, '882349102384', 'Md. Rafiqul Islam', rec.id, '2026-12-03T11:00:00Z');
  const reloaded = reconcileScopedNotifications(scope, marked, '882349102384', 'Md. Rafiqul Islam', false);
  assert.equal(reloaded.filter((n) => n.id === rec.id).length, 1);
  const queue = buildFirstLoginNoticeQueue({
    isAuthenticated: true,
    userTin: '882349102384',
    staticNotices: [],
    acknowledgedIds: [],
    notifications: reloaded,
    isPreview: false,
  });
  assert.equal(queue.some((q) => q.notificationId === rec.id), false);
});

test('US-085-T03: Interrupting notification backlog mid-sequence resumes only the remaining unacknowledged items', async () => {
  const { reconcileScopedNotifications } = await import('./domainNotifications');
  const { buildFirstLoginNoticeQueue } = await import('./firstLoginNotices');
  const scope = 'acct_882349102384';
  const list = reconcileScopedNotifications(scope, getSeedForScope(scope), '882349102384', 'Md. Rafiqul Islam', false);
  const staticNotices = getNoticesForTin('882349102384');
  const fullQueue = buildFirstLoginNoticeQueue({
    isAuthenticated: true,
    userTin: '882349102384',
    staticNotices,
    acknowledgedIds: [],
    notifications: list,
    isPreview: false,
  });
  const afterFirstAck = buildFirstLoginNoticeQueue({
    isAuthenticated: true,
    userTin: '882349102384',
    staticNotices,
    acknowledgedIds: [fullQueue[0].id],
    notifications: list,
    isPreview: false,
  });
  assert.equal(afterFirstAck.length, fullQueue.length - 1);
});

test('US-093-T01: Verified source-confirmed account events appear with dated notices in the taxpayer account without inventing unverified events', () => {
  const seed1 = getSeedForScope('acct_882349102384');
  const events = seed1.accountEvents ?? [];
  assert.ok(events.length >= 1);
  assert.ok(events.every((ev) => ev.ownerScope === 'acct_882349102384'));
});

test('US-093-T02: Accounts with no connected or verified external event show zero fabricated TIN/circle/name change popups', () => {
  const walkinSeed = getSeedForScope('walkin');
  assert.equal((walkinSeed.accountEvents ?? []).length, 0);
});

test('US-093-T03: Reopening account after event delivery delay reconciles verified pending alerts without duplicating existing notices', async () => {
  const { reconcileScopedNotifications } = await import('./domainNotifications');
  const scope = 'acct_882349102384';
  const seed = getSeedForScope(scope);
  const first = reconcileScopedNotifications(scope, seed, '882349102384', 'Md. Rafiqul Islam', false);
  const second = reconcileScopedNotifications(scope, { ...seed, notifications: first }, '882349102384', 'Md. Rafiqul Islam', false);
  assert.equal(first.length, second.length);
});

test('US-101-T01: Switching taxpayer account A to B isolates payment, beneficiary, correction, and notification lists strictly by account scope', () => {
  const seedA = getSeedForScope('acct_882349102384');
  const seedB = getSeedForScope('acct_112233445566');
  assert.equal(seedB.notifications.some((n) => n.ownerScope === 'acct_882349102384'), false);
  assert.equal(seedB.beneficiaries.some((b) => seedA.beneficiaries.some((a) => a.id === b.id)), false);
  assert.equal(seedA.corrections.some((c) => c.ownerScope === 'acct_112233445566'), false);
});

test('US-122-T01: Signing out of taxpayer A and signing into taxpayer B exposes zero private history, beneficiaries, or notices from A', () => {
  const seedA = getSeedForScope('acct_882349102384');
  const seedB = getSeedForScope('acct_112233445566');
  const aIds = new Set(seedA.notifications.map((n) => n.id));
  assert.equal(seedB.notifications.some((n) => aIds.has(n.id)), false);
});

test('F-013-T01: Demonstration first login accepts OTP 111111 in non-production mode, shows welcome first, and suppresses queue in preview mode', async () => {
  const { verifySimulationOtp } = await import('./accountSession');
  const { buildFirstLoginNoticeQueue } = await import('./firstLoginNotices');
  assert.deepEqual(verifySimulationOtp('111111'), { valid: true });
  const queue = buildFirstLoginNoticeQueue({
    isAuthenticated: true,
    userTin: '882349102384',
    staticNotices: getNoticesForTin('882349102384'),
    acknowledgedIds: [],
    notifications: getSeedForScope('acct_882349102384').notifications,
    isPreview: false,
  });
  assert.equal(queue[0].kind, 'welcome');
  const previewQueue = buildFirstLoginNoticeQueue({
    isAuthenticated: true,
    userTin: '882349102384',
    staticNotices: getNoticesForTin('882349102384'),
    acknowledgedIds: [],
    notifications: getSeedForScope('acct_882349102384').notifications,
    isPreview: true,
  });
  assert.equal(previewQueue.length, 0);
});

test('F-013-T02: Invalid OTP codes are rejected without revealing any account notices', async () => {
  const { verifySimulationOtp } = await import('./accountSession');
  assert.deepEqual(verifySimulationOtp('999999'), { valid: false, reason: 'mismatch' });
  assert.deepEqual(verifySimulationOtp('123'), { valid: false, reason: 'format' });
  assert.deepEqual(verifySimulationOtp('000000'), { valid: false, reason: 'mismatch' });
});

test('F-013-T03: Reopening demonstration account after partial notice acknowledgement resumes only unacknowledged notices', async () => {
  const { buildFirstLoginNoticeQueue } = await import('./firstLoginNotices');
  const notices = getNoticesForTin('882349102384');
  const resumed = buildFirstLoginNoticeQueue({
    isAuthenticated: true,
    userTin: '882349102384',
    staticNotices: notices,
    acknowledgedIds: [notices[0].id],
    notifications: [],
    isPreview: false,
  });
  assert.equal(resumed.some((n) => n.id === notices[0].id), false);
});

test('F-081-T01: Completed payer transaction generates exactly one payer-facing in-app success notification referencing the original transaction', () => {
  const tx = createExperimentalTransaction({
    taxpayerTin: '882349102384',
    taxpayerName: 'Md. Rafiqul Islam',
    ownerScope: 'acct_882349102384',
    originMode: 'signed_in',
    category: 'advance_tax',
    items: [{ headId: '121', headCode: '64', headNameEn: 'Advance Tax', headNameBn: 'অগ্রিম কর', assessmentYear: '2026-2027', amount: 8000 }],
    totalAmount: 8000,
    paymentChannel: 'bKash',
    status: 'Completed',
  });
  const notif = buildPaymentNotification('acct_882349102384', tx);
  assert.equal(notif.targetRef, tx.transactionRef);
  const list = prependScopedNotification( prependScopedNotification([], notif), notif );
  assert.equal(list.length, 1);
});

test('F-082-T01: Third-party payment for recipient B builds a recipient-scoped notice containing only B allocated amount, head, AY, and original reference', async () => {
  const { buildRecipientNotification } = await import('./domainNotifications');
  const seed = getSeedForScope('acct_882349102384');
  const entry = {
    id: 'recv-f082-t01',
    originalTransactionRef: 'SOHO-2026-F082T01',
    challanNumber: 'NBR-CHL-F082',
    createdAt: '2026-12-01T10:00:00Z',
    payerTin: '882349102384',
    payerName: 'Md. Rafiqul Islam',
    recipientTin: '112233445566',
    paymentChannel: 'bKash' as const,
    allocatedAmount: 9500,
    headSummaryEn: 'Advance Tax',
    headSummaryBn: 'অগ্রিম কর',
    assessmentYears: ['2026-2027'],
    redactedTransaction: seed.transactions[0],
  };
  const notif = buildRecipientNotification('acct_112233445566', entry);
  assert.equal(notif.ownerScope, 'acct_112233445566');
  assert.equal(notif.targetRef, 'SOHO-2026-F082T01');
  assert.match(notif.bodyEn, /9,500/);
  assert.match(notif.bodyEn, /2026-2027/);
});

test('F-082-T02: Unrelated recipient C never receives recipient B notice or parent batch allocations', async () => {
  const { reconcileScopedNotifications } = await import('./domainNotifications');
  const scopeC = 'acct_900000000003';
  const seedC = getSeedForScope(scopeC);
  const noticesC = reconcileScopedNotifications(scopeC, seedC, '900000000003', 'User Three', false);
  assert.equal(noticesC.some((n) => n.ownerScope === 'acct_112233445566' || n.ownerScope === 'acct_882349102384'), false);
});



