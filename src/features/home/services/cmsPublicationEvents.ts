import { resetCmsRemoteRealtimeForTest, startCmsRemoteRealtimeTransport, stopCmsRemoteRealtimeTransport } from './cmsRemoteRealtimeTransport';

export type CmsPublicationResource = 'banners' | 'logos';
export interface CmsPublicationEvent { resource: CmsPublicationResource; version: string | number; eventId?: string; publishedAt?: string; source?: string; }
type PublicationListener = (event: CmsPublicationEvent) => void;

export const CMS_PUBLICATION_CHANNEL_NAME = 'sohojkor-cms-publication';
export const CMS_PUBLICATION_STORAGE_KEY = 'sohojkor_cms_publication_event';
export const MAX_SEEN_CMS_EVENT_IDS = 200;

interface ResourceWatermark {
  lastNumericVersion: number | null;
  lastTimestampVersion: number | null;
  lastVersionKey: string | null;
  seenEventIds: Set<string>;
}

const listenersByResource: Record<CmsPublicationResource, Set<PublicationListener>> = { banners: new Set(), logos: new Set() };
const createWatermark = (): ResourceWatermark => ({ lastNumericVersion: null, lastTimestampVersion: null, lastVersionKey: null, seenEventIds: new Set() });
const watermarks: Record<CmsPublicationResource, ResourceWatermark> = { banners: createWatermark(), logos: createWatermark() };
const remoteRevisions: Record<CmsPublicationResource, number | null> = { banners: null, logos: null };
const pendingWhileUnmounted: Record<CmsPublicationResource, boolean> = { banners: false, logos: false };
let activeChannel: BroadcastChannel | null = null;
let storageHandler: ((event: StorageEvent) => void) | null = null;

const isCmsPublicationResource = (value: unknown): value is CmsPublicationResource => value === 'banners' || value === 'logos';

function parseStrictNumericVersion(version: string | number): number | null {
  if (typeof version === 'number') return Number.isFinite(version) ? version : null;
  const trimmed = version.trim();
  if (!/^\d+(?:\.\d+)?$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseTimestampVersion(version: string | number): number | null {
  if (typeof version !== 'string') return null;
  const trimmed = version.trim();
  if (/^\d+(?:\.\d+)?$/.test(trimmed)) return null;
  const parsedDate = Date.parse(trimmed);
  return Number.isFinite(parsedDate) ? parsedDate : null;
}

export function normalizeCmsPublicationEvent(raw: unknown): CmsPublicationEvent | null {
  if (!raw || typeof raw !== 'object') return null;
  const record = raw as Record<string, unknown>;
  if (!isCmsPublicationResource(record.resource)) return null;
  const rawVersion = record.version;
  if (typeof rawVersion !== 'number' && typeof rawVersion !== 'string') return null;
  if (typeof rawVersion === 'number' && !Number.isFinite(rawVersion)) return null;
  if (typeof rawVersion === 'string' && rawVersion.trim().length === 0) return null;
  const trimOpt = (v: unknown) => (typeof v === 'string' && v.trim().length > 0 ? v.trim() : undefined);
  return {
    resource: record.resource,
    version: typeof rawVersion === 'string' ? rawVersion.trim() : rawVersion,
    eventId: trimOpt(record.eventId),
    publishedAt: trimOpt(record.publishedAt),
    source: trimOpt(record.source),
  };
}

export function shouldAcceptCmsPublicationEvent(event: CmsPublicationEvent): boolean {
  const wm = watermarks[event.resource];
  if (event.eventId && wm.seenEventIds.has(event.eventId)) return false;
  const versionKey = String(event.version);
  if (wm.lastVersionKey !== null && wm.lastVersionKey === versionKey) return false;
  const numeric = parseStrictNumericVersion(event.version);
  if (numeric !== null && wm.lastNumericVersion !== null && numeric <= wm.lastNumericVersion) return false;
  const ts = numeric === null ? parseTimestampVersion(event.version) : null;
  if (ts !== null && wm.lastTimestampVersion !== null && ts <= wm.lastTimestampVersion) return false;
  if (numeric !== null) wm.lastNumericVersion = numeric;
  if (ts !== null) wm.lastTimestampVersion = ts;
  wm.lastVersionKey = versionKey;
  if (event.eventId) {
    if (wm.seenEventIds.size >= MAX_SEEN_CMS_EVENT_IDS) {
      const oldest = wm.seenEventIds.values().next().value;
      if (oldest !== undefined) wm.seenEventIds.delete(oldest);
    }
    wm.seenEventIds.add(event.eventId);
  }
  return true;
}

function dispatchValidatedEvent(raw: unknown, authoritative = false): boolean {
  const event = normalizeCmsPublicationEvent(raw);
  if (!event) return false;
  if (authoritative) {
    const revision = event.version;
    const previous = remoteRevisions[event.resource];
    if (typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 0 || (previous !== null && revision <= previous)) return false;
    remoteRevisions[event.resource] = revision;
  } else if (!shouldAcceptCmsPublicationEvent(event)) return false;
  const listeners = listenersByResource[event.resource];
  if (listeners.size === 0) pendingWhileUnmounted[event.resource] = true;
  for (const listener of [...listeners]) listener(event);
  return true;
}

function dispatchReconnectRecovery(): void {
  for (const resource of ['banners', 'logos'] as const) {
    const listeners = listenersByResource[resource];
    if (listeners.size === 0) continue;
    const evt: CmsPublicationEvent = { resource, version: 'reconnect', source: 'supabase-realtime-reconnect' };
    for (const listener of [...listeners]) listener(evt);
  }
}

const totalSubscriberCount = (): number => listenersByResource.banners.size + listenersByResource.logos.size;
export const getCmsResourceStorageKey = (resource: CmsPublicationResource): string => `${CMS_PUBLICATION_STORAGE_KEY}_${resource}`;
const isRelevantStorageKey = (key: string | null): boolean =>
  key === CMS_PUBLICATION_STORAGE_KEY || key === getCmsResourceStorageKey('banners') || key === getCmsResourceStorageKey('logos');

function ensureCrossTabTransport(): void {
  if (!activeChannel && typeof BroadcastChannel !== 'undefined') {
    try {
      activeChannel = new BroadcastChannel(CMS_PUBLICATION_CHANNEL_NAME);
      activeChannel.onmessage = (msg: MessageEvent) => { dispatchValidatedEvent(msg.data); };
    } catch { activeChannel = null; }
  }
  if (!storageHandler && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    storageHandler = (event: StorageEvent) => {
      if (!isRelevantStorageKey(event.key) || !event.newValue) return;
      try { dispatchValidatedEvent(JSON.parse(event.newValue)); } catch { /* ignore malformed */ }
    };
    window.addEventListener('storage', storageHandler);
  }
  startCmsRemoteRealtimeTransport((remoteEvent) => { dispatchValidatedEvent(remoteEvent, true); }, { onReconnect: dispatchReconnectRecovery });
}

function teardownCrossTabTransportIfUnused(): void {
  if (totalSubscriberCount() > 0) return;
  if (activeChannel) {
    try { activeChannel.close(); } catch { /* ignore */ }
    activeChannel = null;
  }
  if (storageHandler && typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
    window.removeEventListener('storage', storageHandler);
    storageHandler = null;
  }
  stopCmsRemoteRealtimeTransport();
}

export function subscribeCmsPublicationEvent(resource: CmsPublicationResource, listener: PublicationListener): () => void {
  listenersByResource[resource].add(listener);
  ensureCrossTabTransport();
  return () => {
    listenersByResource[resource].delete(listener);
    teardownCrossTabTransportIfUnused();
  };
}

export function publishCmsPublicationEvent(raw: unknown, options?: { broadcast?: boolean }): boolean {
  const event = normalizeCmsPublicationEvent(raw);
  if (!event || !shouldAcceptCmsPublicationEvent(event)) return false;
  const listeners = listenersByResource[event.resource];
  if (listeners.size === 0) pendingWhileUnmounted[event.resource] = true;
  for (const listener of [...listeners]) listener(event);
  if (options?.broadcast !== false) {
    if (activeChannel) {
      try { activeChannel.postMessage(event); } catch { /* ignore */ }
    }
    try {
      const storage = typeof window !== 'undefined' ? window.localStorage : null;
      const serialized = JSON.stringify(event);
      storage?.setItem(getCmsResourceStorageKey(event.resource), serialized);
      storage?.setItem(CMS_PUBLICATION_STORAGE_KEY, serialized);
    } catch { /* ignore quota/SecurityError */ }
  }
  return true;
}

export function consumeMissedCmsPublication(resource: CmsPublicationResource): boolean {
  let missed = pendingWhileUnmounted[resource];
  pendingWhileUnmounted[resource] = false;
  try {
    const storage = typeof window !== 'undefined' ? window.localStorage : null;
    const raw = storage?.getItem(getCmsResourceStorageKey(resource)) ?? storage?.getItem(CMS_PUBLICATION_STORAGE_KEY) ?? null;
    if (raw) {
      const parsed = normalizeCmsPublicationEvent(JSON.parse(raw));
      if (parsed && parsed.resource === resource && shouldAcceptCmsPublicationEvent(parsed)) missed = true;
    }
  } catch { /* ignore SecurityError or malformed JSON */ }
  return missed;
}

export const getCmsPublicationSubscriberCount = (resource?: CmsPublicationResource): number =>
  (resource ? listenersByResource[resource].size : totalSubscriberCount());

export function resetCmsPublicationEventsForTest(): void {
  listenersByResource.banners.clear();
  listenersByResource.logos.clear();
  watermarks.banners = createWatermark();
  watermarks.logos = createWatermark();
  remoteRevisions.banners = remoteRevisions.logos = null;
  pendingWhileUnmounted.banners = false;
  pendingWhileUnmounted.logos = false;
  teardownCrossTabTransportIfUnused();
  resetCmsRemoteRealtimeForTest();
}
