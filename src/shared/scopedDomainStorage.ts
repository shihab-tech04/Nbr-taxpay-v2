import { readAppStorage, readJsonStorage, removeAppStorageStrict, writeAppStorage, writeAppStorageStrict } from './storageAdapter';
import { getActiveWalkInSessionId } from './accountSession';
import { PUBLIC_PREVIEW } from './previewMode';
import {
  EMPTY_WALKIN_DATA,
  getSeedForScope,
  type ScopedDomainData,
} from './scopedDomainSeeds';

export type { ScopedDomainData };

function getScopedDomainStorageKey(scope: string): string {
  return `sohojkor_domain_${scope}`;
}

export function hasCorruptScopedDomainStorage(scope: string): boolean {
  const saved = readAppStorage(getScopedDomainStorageKey(scope));
  if (!saved) return false;
  try {
    const parsed = JSON.parse(saved);
    return !parsed || typeof parsed !== 'object' || Array.isArray(parsed);
  } catch {
    return true;
  }
}

export function readScopedDomainData(
  scope: string,
  options: { includeAllSessions?: boolean; isPreview?: boolean } = {}
): ScopedDomainData {
  const isPreview = options.isPreview ?? PUBLIC_PREVIEW;
  if (isPreview && scope !== 'walkin') {
    return { ...EMPTY_WALKIN_DATA };
  }
  const seed = getSeedForScope(scope, isPreview);
  const raw = readJsonStorage<ScopedDomainData>(getScopedDomainStorageKey(scope), seed);
  const lists = Array.isArray(raw.beneficiaryLists) ? raw.beneficiaryLists : seed.beneficiaryLists;
  const notifications = Array.isArray(raw.notifications) ? raw.notifications : seed.notifications;
  const inquiries = Array.isArray(raw.unverifiedInquiries) ? raw.unverifiedInquiries : seed.unverifiedInquiries;
  const unsolicitedReports = Array.isArray(raw.unsolicitedReports) ? raw.unsolicitedReports : seed.unsolicitedReports;
  const accountEvents = Array.isArray(raw.accountEvents) ? raw.accountEvents : (seed.accountEvents ?? []);
  if (scope !== 'walkin' || options.includeAllSessions) {
    return {
      ...seed,
      ...raw,
      beneficiaryLists: lists,
      unverifiedInquiries: inquiries,
      unsolicitedReports: scope === 'walkin' ? [] : unsolicitedReports,
      notifications: scope === 'walkin' ? [] : notifications,
      accountEvents: scope === 'walkin' ? [] : accountEvents,
    };
  }
  const activeGuestSession = getActiveWalkInSessionId();
  return {
    ...EMPTY_WALKIN_DATA,
    ...raw,
    beneficiaryLists: [],
    drafts: [],
    beneficiaries: [],
    notifications: [],
    unsolicitedReports: [],
    accountEvents: [],
    unverifiedInquiries: inquiries.filter(
      (inq) => !inq.walkInSessionId || inq.walkInSessionId === activeGuestSession
    ),
    transactions: (raw.transactions ?? []).filter(
      (tx) => !tx.walkInSessionId || tx.walkInSessionId === activeGuestSession
    ),
  };
}

export function writeScopedDomainData(scope: string, data: ScopedDomainData): void {
  writeAppStorage(getScopedDomainStorageKey(scope), JSON.stringify(data));
}

export function writeScopedDomainDataStrict(scope: string, data: ScopedDomainData): void {
  writeAppStorageStrict(getScopedDomainStorageKey(scope), JSON.stringify(data));
}

export function readScopedDomainStorageRaw(scope: string): string | null {
  return scope ? readAppStorage(getScopedDomainStorageKey(scope)) : null;
}

export function restoreScopedDomainStorageRaw(scope: string, previousRaw: string | null): void {
  if (!scope) return;
  const key = getScopedDomainStorageKey(scope);
  if (previousRaw === null) {
    removeAppStorageStrict(key);
  } else {
    writeAppStorageStrict(key, previousRaw);
  }
}

export function readDurableScopedDomainData(scope: string): {
  exists: boolean;
  corrupt: boolean;
  data: ScopedDomainData;
} {
  if (!scope) {
    return { exists: false, corrupt: false, data: { ...EMPTY_WALKIN_DATA } };
  }
  const corrupt = hasCorruptScopedDomainStorage(scope);
  const raw = readAppStorage(getScopedDomainStorageKey(scope));
  return {
    exists: Boolean(raw && !corrupt),
    corrupt,
    data: readScopedDomainData(scope),
  };
}

export function subscribeScopedDomainSync(
  scope: string,
  onSync: (data: ScopedDomainData, corrupt: boolean) => void
): () => void {
  if (typeof window === 'undefined' || !scope) return () => {};
  const targetKey = getScopedDomainStorageKey(scope);
  const handleStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== targetKey) return;
    onSync(readScopedDomainData(scope), hasCorruptScopedDomainStorage(scope));
  };
  window.addEventListener('storage', handleStorage);
  return () => window.removeEventListener('storage', handleStorage);
}
