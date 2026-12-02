import type { AppNotification } from '../types/tax';
import { PUBLIC_PREVIEW } from './previewMode';
import { getReceivedPaymentsForTin } from './receivedPaymentsLogic';
import type { ScopedDomainData } from './scopedDomainSeeds';
import {
  buildAccountEventNotification,
  buildCorrectionNotification,
  buildPaymentNotification,
  buildRecipientNotification,
  buildUnsolicitedReportNotification,
  sortNotificationsNewest,
} from './notificationBuilders';

function findStoredMatches(
  stored: AppNotification[],
  id: string,
  key: string,
  altKey: string
): AppNotification[] {
  const matches: AppNotification[] = [];
  for (const candidate of stored) {
    const cKey = candidate.targetRef ? `${candidate.kind}:${candidate.targetRef}` : '';
    if (
      candidate.id === id ||
      (key !== '' && cKey === key) ||
      (altKey !== '' && cKey === altKey)
    ) {
      matches.push(candidate);
    }
  }
  return matches;
}

function pickPrimaryMatch(
  matches: AppNotification[],
  preferredId: string
): AppNotification | undefined {
  return matches.find((m) => m.id === preferredId) ?? matches[0];
}

export function reconcileScopedNotifications(
  scope: string,
  data: ScopedDomainData,
  userTin: string,
  userName: string,
  isPreview = PUBLIC_PREVIEW
): AppNotification[] {
  if (isPreview || scope === 'walkin' || !/^\d{12,13}$/.test(userTin.trim())) return [];

  const storedScoped = data.notifications.filter((n) => n.ownerScope === scope);
  const results: AppNotification[] = [];
  const emittedIds = new Set<string>();
  const emittedPrimaryKeys = new Set<string>();
  const consumedStoredIds = new Set<string>();
  const consumedStoredRefKeys = new Set<string>();

  const processCanonical = (notif: AppNotification, altRef?: string) => {
    const key = notif.targetRef ? `${notif.kind}:${notif.targetRef}` : '';
    const altKey = altRef ? `${notif.kind}:${altRef}` : '';

    if (emittedIds.has(notif.id)) return;
    if (key && emittedPrimaryKeys.has(key)) return;

    const candidates = findStoredMatches(
      storedScoped.filter((c) => !consumedStoredIds.has(c.id)),
      notif.id,
      key,
      altKey
    );
    const primary = pickPrimaryMatch(candidates, notif.id);
    const preservedReadAt = primary?.readAt ?? candidates.map((c) => c.readAt).find(Boolean);

    const merged: AppNotification = primary
      ? {
          ...notif,
          id: primary.id,
          ...(preservedReadAt ? { readAt: preservedReadAt } : {}),
        }
      : notif;

    results.push(merged);
    emittedIds.add(notif.id);
    emittedIds.add(merged.id);
    if (key) emittedPrimaryKeys.add(key);

    consumedStoredIds.add(notif.id);
    consumedStoredIds.add(merged.id);
    if (key) consumedStoredRefKeys.add(key);
    if (altKey) consumedStoredRefKeys.add(altKey);

    for (const candidate of candidates) {
      consumedStoredIds.add(candidate.id);
      if (candidate.targetRef) {
        consumedStoredRefKeys.add(`${candidate.kind}:${candidate.targetRef}`);
      }
    }
  };

  for (const tx of data.transactions) {
    if (tx.status === 'Completed') {
      const altRef =
        tx.challanNumber && /^NBR-CHL-/.test(tx.challanNumber) ? tx.challanNumber : undefined;
      processCanonical(buildPaymentNotification(scope, tx), altRef);
    }
  }
  for (const entry of getReceivedPaymentsForTin(userTin, userName, isPreview)) {
    processCanonical(buildRecipientNotification(scope, entry));
  }
  for (const corr of data.corrections) {
    processCanonical(buildCorrectionNotification(scope, corr), corr.challanNumber);
  }
  for (const rep of data.unsolicitedReports ?? []) {
    processCanonical(buildUnsolicitedReportNotification(scope, rep), rep.ticketNumber);
  }
  for (const evt of data.accountEvents ?? []) {
    processCanonical(buildAccountEventNotification(scope, evt));
  }

  for (const n of storedScoped) {
    const nKey = n.targetRef ? `${n.kind}:${n.targetRef}` : '';
    if (consumedStoredIds.has(n.id)) continue;
    if (nKey && consumedStoredRefKeys.has(nKey)) continue;

    const sameStored = storedScoped.filter(
      (other) =>
        other.id === n.id ||
        (nKey !== '' && other.targetRef !== undefined && `${other.kind}:${other.targetRef}` === nKey)
    );
    const preservedReadAt = n.readAt ?? sameStored.map((c) => c.readAt).find(Boolean);
    results.push(preservedReadAt && preservedReadAt !== n.readAt ? { ...n, readAt: preservedReadAt } : n);

    for (const duplicate of sameStored) {
      consumedStoredIds.add(duplicate.id);
      if (duplicate.targetRef) {
        consumedStoredRefKeys.add(`${duplicate.kind}:${duplicate.targetRef}`);
      }
    }
  }

  return sortNotificationsNewest(results);
}

export function markScopedNotificationRead(scope: string, curr: ScopedDomainData, userTin: string, userName: string, id: string, now: string): ScopedDomainData {
  const reconciled = reconcileScopedNotifications(scope, curr, userTin, userName);
  return { ...curr, notifications: reconciled.map((n) => (n.id === id && !n.readAt ? { ...n, readAt: now } : n)) };
}

export function toggleScopedNotificationRead(scope: string, curr: ScopedDomainData, userTin: string, userName: string, id: string, now: string): ScopedDomainData {
  const reconciled = reconcileScopedNotifications(scope, curr, userTin, userName);
  return {
    ...curr,
    notifications: reconciled.map((n) => {
      if (n.id !== id) return n;
      if (n.readAt) {
        const next = { ...n };
        delete next.readAt;
        return next;
      }
      return { ...n, readAt: now };
    }),
  };
}

export function markAllScopedNotificationsRead(scope: string, curr: ScopedDomainData, userTin: string, userName: string, now: string): ScopedDomainData {
  const reconciled = reconcileScopedNotifications(scope, curr, userTin, userName);
  return { ...curr, notifications: reconciled.map((n) => (n.readAt ? n : { ...n, readAt: now })) };
}
