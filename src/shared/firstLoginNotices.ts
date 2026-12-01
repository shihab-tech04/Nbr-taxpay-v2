import type { AppNotification } from '../types/tax';
import type { FirstLoginNotice } from './accountSession';
import { PUBLIC_PREVIEW } from './previewMode';
import type { ReceivedPaymentEntry } from './receivedPaymentsLogic';

export interface QueuedFirstLoginNotice extends FirstLoginNotice {
  notificationId?: string;
  kind?: 'welcome' | 'recipient' | 'system';
  badgeEn?: string;
  badgeBn?: string;
  targetRoute?: string;
  isUnread?: boolean;
  receivedEntry?: ReceivedPaymentEntry;
}

export function buildFirstLoginNoticeQueue(params: {
  isAuthenticated: boolean;
  userTin: string;
  staticNotices: readonly FirstLoginNotice[];
  acknowledgedIds: readonly string[];
  notifications: readonly AppNotification[];
  receivedEntries?: readonly ReceivedPaymentEntry[];
  isPreview?: boolean;
}): QueuedFirstLoginNotice[] {
  const {
    isAuthenticated,
    userTin,
    staticNotices,
    acknowledgedIds,
    notifications,
    receivedEntries = [],
    isPreview = PUBLIC_PREVIEW,
  } = params;

  if (!isAuthenticated || isPreview || !/^\d{12,13}$/.test(userTin.trim())) {
    return [];
  }

  const ackSet = new Set(acknowledgedIds);
  const queue: QueuedFirstLoginNotice[] = [];
  const seenIds = new Set<string>();

  for (const notice of staticNotices) {
    if (ackSet.has(notice.id) || seenIds.has(notice.id)) continue;
    seenIds.add(notice.id);
    queue.push({
      ...notice,
      kind: 'welcome',
      badgeEn: 'Account Notice',
      badgeBn: 'অ্যাকাউন্ট বিজ্ঞপ্তি',
    });
  }

  const backlogNotifications = notifications
    .filter(
      (n) =>
        (n.kind === 'recipient' || n.kind === 'system') &&
        !n.readAt &&
        !ackSet.has(n.id) &&
        !seenIds.has(n.id)
    )
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  for (const n of backlogNotifications) {
    seenIds.add(n.id);
    const matchedEntry =
      n.kind === 'recipient' && n.targetRef
        ? receivedEntries.find((entry) => entry.originalTransactionRef === n.targetRef)
        : undefined;
    queue.push({
      id: n.id,
      notificationId: n.id,
      kind: n.kind === 'recipient' ? 'recipient' : 'system',
      badgeEn: n.kind === 'recipient' ? 'Received Payment Notice' : 'Verified Account Event',
      badgeBn: n.kind === 'recipient' ? 'প্রাপ্ত পেমেন্ট বিজ্ঞপ্তি' : 'যাচাইকৃত অ্যাকাউন্ট তথ্য',
      titleEn: n.titleEn,
      titleBn: n.titleBn,
      bodyEn: n.bodyEn,
      bodyBn: n.bodyBn,
      issuedAt: n.createdAt.slice(0, 10),
      targetRoute: n.targetRoute,
      isUnread: !n.readAt,
      ...(matchedEntry ? { receivedEntry: matchedEntry } : {}),
    });
  }

  return queue;
}
