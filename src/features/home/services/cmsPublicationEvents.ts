import { resetCmsRemoteRealtimeForTest, startCmsRemoteRealtimeTransport, stopCmsRemoteRealtimeTransport } from './cmsRemoteRealtimeTransport';

export type CmsPublicationResource = 'banners' | 'logos';
export interface CmsPublicationEvent { resource: CmsPublicationResource; version: string | number; eventId?: string; publishedAt?: string; source?: string; }
type PublicationListener = (event: CmsPublicationEvent) => void;

export const CMS_PUBLICATION_CHANNEL_NAME = 'sohojkor-cms-publication';
export const CMS_PUBLICATION_STORAGE_KEY = 'sohojkor_cms_publication_event';
export const MAX_SEEN_CMS_EVENT_IDS = 200;

interface ResourceWatermark {
  lastNumericVersion: number | null;
  lastVersionKey: string | null;
  seenEventIds: Set<string>;
}

const listenersByResource: Record<CmsPublicationResource, Set<PublicationListener>> = { banners: new Set(), logos: new Set() };
const watermarks: Record<CmsPublicationResource, ResourceWatermark> = {
  banners: { lastNumericVersion: null, lastVersionKey: null, seenEventIds: new Set() },
  logos: { lastNumericVersion: null, lastVersionKey: null, seenEventIds: new Set() },
};
const pendingWhileUnmounted: Record<CmsPublicationResource, boolean> = { banners: false, logos: false };
let activeChannel: BroadcastChannel | null = null;
let storageHandler: ((event: StorageEvent) => void) | null = null;

function isCmsPublicationResource(value: unknown): value is CmsPublicationResource {
  return value === 'banners' || value === 'logos';
}

function parseNumericVersion(version: string | number): number | null {
  if (typeof version === 'number') return Number.isFinite(version) ? version : null;
  const trimmed = version.trim();
  if (/^\d+(?:\.\d+)?$/.test(trimmed)) {
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : null;
  }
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
  const numeric = parseNumericVersion(event.version);
  if (numeric !== null && wm.lastNumericVersion !== null && numeric <= wm.lastNumericVersion) return false;
  if (numeric !== null) wm.lastNumericVersion = numeric;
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

function dispatchValidatedEvent(raw: unknown): boolean {
  const event = normalizeCmsPublicationEvent(raw);
  if (!event || !shouldAcceptCmsPublicationEvent(event)) return false;
  const listeners = listenersByResource[event.resource];
  if (listeners.size === 0) pendingWhileUnmounted[event.resource] = true;
  for (const listener of [...listeners]) listener(event);
  return true;
}

function totalSubscriberCount(): number {
  return listenersByResource.banners.size + listenersByResource.logos.size;
}

export function getCmsResourceStorageKey(resource: CmsPublicationResource): string {
  return `${CMS_PUBLICATION_STORAGE_KEY}_${resource}`;
}

function isRelevantStorageKey(key: string | null): boolean {
  return key === CMS_PUBLICATION_STORAGE_KEY || key === getCmsResourceStorageKey('banners') || key === getCmsResourceStorageKey('logos');
}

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
  startCmsRemoteRealtimeTransport((remoteEvent) => { dispatchValidatedEvent(remoteEvent); });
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

export function subscribeCmsPublicationEvent(
  resource: CmsPublicationResource,
  listener: PublicationListener
): () => void {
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

export function getCmsPublicationSubscriberCount(resource?: CmsPublicationResource): number {
  return resource ? listenersByResource[resource].size : totalSubscriberCount();
}

export function resetCmsPublicationEventsForTest(): void {
  listenersByResource.banners.clear();
  listenersByResource.logos.clear();
  watermarks.banners = { lastNumericVersion: null, lastVersionKey: null, seenEventIds: new Set() };
  watermarks.logos = { lastNumericVersion: null, lastVersionKey: null, seenEventIds: new Set() };
  pendingWhileUnmounted.banners = false;
  pendingWhileUnmounted.logos = false;
  teardownCrossTabTransportIfUnused();
  resetCmsRemoteRealtimeForTest();
}
