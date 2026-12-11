import { readPublicBackendConfig, type PublicBackendConfig } from '../../../config/publicBackend';

export interface ParsedRemoteCmsEvent {
  resource: 'banners' | 'logos';
  version: string | number;
  eventId?: string;
  publishedAt?: string;
  source: string;
}

export const CMS_REALTIME_TOPIC = 'realtime:sohojkor-cms-publication';
export const CMS_REALTIME_BROADCAST_EVENT = 'cms_publication';
const TABLE_TO_RESOURCE: Record<string, 'banners' | 'logos'> = {
  taxpay_site_banners: 'banners',
  taxpay_site_logo: 'logos',
};

export const asRecord = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null;

export const cleanString = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;

export function parseRealtimeFrame(raw: unknown): Record<string, unknown> | null {
  if (typeof raw === 'string') {
    try { return asRecord(JSON.parse(raw)); } catch { return null; }
  }
  return asRecord(raw);
}

export function buildSupabaseCmsRealtimeUrl(config: PublicBackendConfig = readPublicBackendConfig()): string | null {
  if (!config.cmsRealtimeEnabled || !config.configured || !config.url || !config.publishableKey) return null;
  try {
    const parsed = new URL(config.url);
    const isSecure = parsed.protocol === 'https:';
    const isLocal = parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
    if (!isSecure && !isLocal) return null;
    const basePath = parsed.pathname.replace(/\/+$/, '');
    return `${isSecure ? 'wss:' : 'ws:'}//${parsed.host}${basePath}/realtime/v1/websocket?apikey=${encodeURIComponent(config.publishableKey)}&vsn=1.0.0`;
  } catch {
    return null;
  }
}

function parsePostgresChangePayload(payload: Record<string, unknown>): ParsedRemoteCmsEvent | null {
  const data = asRecord(payload.data) ?? payload;
  const schema = cleanString(data.schema);
  if (schema && schema !== 'public') return null;
  const table = cleanString(data.table);
  const resource = table ? TABLE_TO_RESOURCE[table] : undefined;
  if (!resource) return null;
  const record = asRecord(data.record) ?? asRecord(data.old_record);
  const rawVer = record?.version;
  const numVer = typeof rawVer === 'number' && Number.isFinite(rawVer) ? rawVer : null;
  const commitTs = cleanString(data.commit_timestamp) ?? cleanString(record?.updated_at) ?? cleanString(record?.published_at);
  const version: string | number | undefined = numVer ?? cleanString(rawVer) ?? commitTs;
  if (version === undefined) return null;
  const eventType = cleanString(data.type) ?? cleanString(data.eventType) ?? 'CHANGE';
  return {
    resource,
    version,
    eventId: `pg:${table}:${eventType}:${cleanString(record?.id) ?? 'primary'}:${String(version)}`,
    publishedAt: commitTs,
    source: 'supabase-realtime-postgres',
  };
}

export function parseSupabaseRealtimeCmsMessage(raw: unknown): ParsedRemoteCmsEvent | null {
  const frame = parseRealtimeFrame(raw);
  if (!frame) return null;
  const topic = cleanString(frame.topic);
  if (topic && topic !== CMS_REALTIME_TOPIC) return null;
  const eventName = cleanString(frame.event);
  const payload = asRecord(frame.payload);
  if (!eventName || !payload) return null;
  if (eventName === 'broadcast') {
    if (cleanString(payload.event) !== CMS_REALTIME_BROADCAST_EVENT) return null;
    const inner = asRecord(payload.payload);
    const resource = inner?.resource === 'banners' || inner?.resource === 'logos' ? inner.resource : null;
    const rawVer = inner?.version;
    if (!resource || !((typeof rawVer === 'number' && Number.isFinite(rawVer)) || cleanString(rawVer))) return null;
    return {
      resource,
      version: typeof rawVer === 'string' ? rawVer.trim() : (rawVer as number),
      eventId: cleanString(inner?.eventId),
      publishedAt: cleanString(inner?.publishedAt),
      source: cleanString(inner?.source) ?? 'supabase-realtime-broadcast',
    };
  }
  if (eventName === 'postgres_changes' || eventName === 'INSERT' || eventName === 'UPDATE' || eventName === 'DELETE') {
    return parsePostgresChangePayload(payload);
  }
  return null;
}

export function parseJoinReplyStatus(raw: unknown, expectedRef: string | null): 'ok' | 'error' | null {
  if (!expectedRef) return null;
  const frame = parseRealtimeFrame(raw);
  if (!frame || cleanString(frame.topic) !== CMS_REALTIME_TOPIC || cleanString(frame.event) !== 'phx_reply') return null;
  if (cleanString(frame.ref) !== expectedRef) return null;
  const status = cleanString(asRecord(frame.payload)?.status);
  return status === 'ok' || status === 'error' ? status : null;
}
