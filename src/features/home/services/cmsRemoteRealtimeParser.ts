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
const CMS_NOTICE_TABLE = 'taxpay_cms_publication_notices';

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
  if (cleanString(data.schema) !== 'public' || cleanString(data.table) !== CMS_NOTICE_TABLE) return null;
  const eventType = cleanString(data.type) ?? cleanString(data.eventType);
  if (eventType !== 'UPDATE' && eventType !== 'INSERT') return null;
  const record = asRecord(data.record);
  const resource = record?.resource === 'banner' ? 'banners' : record?.resource === 'logo' ? 'logos' : null;
  const raw = record?.revision;
  const version = typeof raw === 'number' ? raw : typeof raw === 'string' && /^\d+$/.test(raw) ? Number(raw) : NaN;
  if (!resource || !Number.isSafeInteger(version) || version < 0) return null;
  return {
    resource,
    version,
    eventId: `pg:${CMS_NOTICE_TABLE}:${resource}:${version}`,
    publishedAt: cleanString(data.commit_timestamp),
    source: 'supabase-realtime-publication-notice',
  };
}

export function parseSupabaseRealtimeCmsMessage(raw: unknown): ParsedRemoteCmsEvent | null {
  const frame = parseRealtimeFrame(raw);
  if (!frame || cleanString(frame.topic) !== CMS_REALTIME_TOPIC) return null;
  const eventName = cleanString(frame.event);
  const payload = asRecord(frame.payload);
  if (!payload || (eventName !== 'postgres_changes' && eventName !== 'INSERT' && eventName !== 'UPDATE')) return null;
  // Public broadcast payloads and raw CMS row updates are not authoritative publications.
  return parsePostgresChangePayload(payload);
}

export function parseJoinReplyStatus(raw: unknown, expectedRef: string | null): 'ok' | 'error' | null {
  if (!expectedRef) return null;
  const frame = parseRealtimeFrame(raw);
  if (!frame || cleanString(frame.topic) !== CMS_REALTIME_TOPIC || cleanString(frame.event) !== 'phx_reply') return null;
  if (cleanString(frame.ref) !== expectedRef) return null;
  const status = cleanString(asRecord(frame.payload)?.status);
  return status === 'ok' || status === 'error' ? status : null;
}

const AUTH_REASON_RE = /unauthori[sz]ed|forbidden|invalid.*token|jwt|api.?key|permission|denied/i;

export function parseChannelControlStatus(raw: unknown): 'auth_error' | 'channel_error' | null {
  const frame = parseRealtimeFrame(raw);
  if (!frame || cleanString(frame.topic) !== CMS_REALTIME_TOPIC) return null;
  const event = cleanString(frame.event);
  if (event !== 'phx_error' && event !== 'phx_close' && event !== 'phx_reply') return null;
  const payload = asRecord(frame.payload);
  if (event === 'phx_reply' && cleanString(payload?.status) !== 'error') return null;
  const nested = asRecord(payload?.response);
  const reason = [payload?.reason, nested?.reason, payload?.message, payload?.error]
    .map((v) => cleanString(v) ?? '')
    .join(' ');
  if (AUTH_REASON_RE.test(reason)) return 'auth_error';
  return event === 'phx_error' || event === 'phx_close' ? 'channel_error' : null;
}

export const buildCmsJoinFrame = (publishableKey: string, ref: string): string =>
  JSON.stringify({
    topic: CMS_REALTIME_TOPIC,
    event: 'phx_join',
    payload: {
      access_token: publishableKey,
      config: {
        broadcast: { self: false, ack: false },
        postgres_changes: [
          { event: '*', schema: 'public', table: CMS_NOTICE_TABLE },
        ],
      },
    },
    ref,
  });

export const buildCmsHeartbeatFrame = (ref: string): string =>
  JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref });

export const buildCmsLeaveFrame = (ref: string): string =>
  JSON.stringify({ topic: CMS_REALTIME_TOPIC, event: 'phx_leave', payload: {}, ref });
