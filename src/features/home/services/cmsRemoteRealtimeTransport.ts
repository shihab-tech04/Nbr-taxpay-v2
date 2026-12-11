import { readPublicBackendConfig, type PublicBackendConfig } from '../../../config/publicBackend';
import { brandingReadsAllowed } from './brandingCmsHealth';

export interface ParsedRemoteCmsEvent {
  resource: 'banners' | 'logos';
  version: string | number;
  eventId?: string;
  publishedAt?: string;
  source: string;
}

export interface RealtimeSocketLike {
  readyState: number;
  onopen: ((ev?: unknown) => void) | null;
  onmessage: ((ev: { data: unknown }) => void) | null;
  onerror: ((ev?: unknown) => void) | null;
  onclose: ((ev?: unknown) => void) | null;
  send(data: string): void;
  close(code?: number, reason?: string): void;
}

export type RealtimeSocketFactory = (url: string) => RealtimeSocketLike;

export const CMS_REALTIME_TOPIC = 'realtime:sohojkor-cms-publication';
export const CMS_REALTIME_BROADCAST_EVENT = 'cms_publication';
const HEARTBEAT_DELAY_MS = 25_000;
const BASE_RECONNECT_DELAY_MS = 1_500;
const MAX_RECONNECT_DELAY_MS = 30_000;
const MAX_RECONNECT_ATTEMPTS = 8;
const TABLE_TO_RESOURCE: Record<string, 'banners' | 'logos'> = { taxpay_site_banners: 'banners', taxpay_site_logo: 'logos' };

let activeSocket: RealtimeSocketLike | null = null;
let heartbeatTimer: ReturnType<typeof setTimeout> | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let reconnectAttempts = 0;
let msgRefSeq = 0;
let shouldKeepAlive = false;
let activeHandler: ((event: ParsedRemoteCmsEvent) => void) | null = null;
let activeConfigOverride: PublicBackendConfig | undefined;
let activeSocketFactory: RealtimeSocketFactory | undefined;

export function buildSupabaseCmsRealtimeUrl(config: PublicBackendConfig = readPublicBackendConfig()): string | null {
  if (!config.cmsRealtimeEnabled || !config.configured || !config.url || !config.publishableKey) return null;
  try {
    const parsed = new URL(config.url);
    const isSecure = parsed.protocol === 'https:';
    const isLocal = parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
    if (!isSecure && !isLocal) return null;
    const basePath = parsed.pathname.replace(/\/+$/, '');
    return `${isSecure ? 'wss:' : 'ws:'}//${parsed.host}${basePath}/realtime/v1/websocket?apikey=${encodeURIComponent(config.publishableKey)}&vsn=1.0.0`;
  } catch { return null; }
}

const asRec = (v: unknown): Record<string, unknown> | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null);
const cleanStr = (v: unknown): string | undefined => (typeof v === 'string' && v.trim().length > 0 ? v.trim() : undefined);

function parsePostgresChangePayload(payload: Record<string, unknown>): ParsedRemoteCmsEvent | null {
  const data = asRec(payload.data) ?? payload;
  const schema = cleanStr(data.schema);
  if (schema && schema !== 'public') return null;
  const table = cleanStr(data.table);
  const resource = table ? TABLE_TO_RESOURCE[table] : undefined;
  if (!resource) return null;
  const record = asRec(data.record) ?? asRec(data.old_record);
  const rawVer = record?.version;
  const numVer = typeof rawVer === 'number' && Number.isFinite(rawVer) ? rawVer : null;
  const commitTs = cleanStr(data.commit_timestamp) ?? cleanStr(record?.updated_at) ?? cleanStr(record?.published_at);
  const version: string | number | undefined = numVer ?? cleanStr(rawVer) ?? commitTs;
  if (version === undefined) return null;
  const eventType = cleanStr(data.type) ?? cleanStr(data.eventType) ?? 'CHANGE';
  return { resource, version, eventId: `pg:${table}:${eventType}:${cleanStr(record?.id) ?? 'primary'}:${String(version)}`, publishedAt: commitTs, source: 'supabase-realtime-postgres' };
}

export function parseSupabaseRealtimeCmsMessage(raw: unknown): ParsedRemoteCmsEvent | null {
  let frame: Record<string, unknown> | null;
  if (typeof raw === 'string') { try { frame = asRec(JSON.parse(raw)); } catch { return null; } }
  else frame = asRec(raw);
  if (!frame) return null;
  const topic = cleanStr(frame.topic);
  if (topic && topic !== CMS_REALTIME_TOPIC) return null;
  const eventName = cleanStr(frame.event);
  const payload = asRec(frame.payload);
  if (!eventName || !payload) return null;
  if (eventName === 'broadcast') {
    if (cleanStr(payload.event) !== CMS_REALTIME_BROADCAST_EVENT) return null;
    const inner = asRec(payload.payload);
    const resource = inner?.resource === 'banners' || inner?.resource === 'logos' ? inner.resource : null;
    const rawVer = inner?.version;
    if (!resource || !((typeof rawVer === 'number' && Number.isFinite(rawVer)) || cleanStr(rawVer))) return null;
    return { resource, version: typeof rawVer === 'string' ? rawVer.trim() : (rawVer as number), eventId: cleanStr(inner?.eventId), publishedAt: cleanStr(inner?.publishedAt), source: cleanStr(inner?.source) ?? 'supabase-realtime-broadcast' };
  }
  if (eventName === 'postgres_changes' || eventName === 'INSERT' || eventName === 'UPDATE' || eventName === 'DELETE') {
    return parsePostgresChangePayload(payload);
  }
  return null;
}

function clearTimers(): void {
  if (heartbeatTimer !== null) { clearTimeout(heartbeatTimer); heartbeatTimer = null; }
  if (reconnectTimer !== null) { clearTimeout(reconnectTimer); reconnectTimer = null; }
}

function scheduleHeartbeat(socket: RealtimeSocketLike): void {
  if (heartbeatTimer !== null) clearTimeout(heartbeatTimer);
  heartbeatTimer = setTimeout(() => {
    if (!shouldKeepAlive || activeSocket !== socket || socket.readyState !== 1) return;
    try {
      socket.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++msgRefSeq) }));
      scheduleHeartbeat(socket);
    } catch { /* socket close handler will reconcile */ }
  }, HEARTBEAT_DELAY_MS);
}

function connectSocket(): void {
  if (!shouldKeepAlive || activeSocket || !brandingReadsAllowed()) return;
  const wsUrl = buildSupabaseCmsRealtimeUrl(activeConfigOverride ?? readPublicBackendConfig());
  if (!wsUrl) return;
  const factory: RealtimeSocketFactory | null =
    activeSocketFactory ?? (typeof WebSocket !== 'undefined' ? (url: string) => new WebSocket(url) as unknown as RealtimeSocketLike : null);
  if (!factory) return;
  let socket: RealtimeSocketLike;
  try { socket = factory(wsUrl); } catch { return; }
  activeSocket = socket;

  socket.onopen = () => {
    if (activeSocket !== socket || !shouldKeepAlive) return;
    reconnectAttempts = 0;
    try {
      socket.send(JSON.stringify({
        topic: CMS_REALTIME_TOPIC,
        event: 'phx_join',
        payload: { config: { broadcast: { self: false, ack: false }, postgres_changes: [{ event: '*', schema: 'public', table: 'taxpay_site_banners' }, { event: '*', schema: 'public', table: 'taxpay_site_logo' }] } },
        ref: String(++msgRefSeq),
      }));
      scheduleHeartbeat(socket);
    } catch { /* ignore send errors on abrupt close */ }
  };
  socket.onmessage = (msg: { data: unknown }) => {
    if (activeSocket !== socket) return;
    const parsed = parseSupabaseRealtimeCmsMessage(msg.data);
    if (parsed && activeHandler) activeHandler(parsed);
  };
  socket.onerror = () => { /* fail-closed without noisy rethrows */ };
  socket.onclose = () => {
    if (activeSocket === socket) activeSocket = null;
    clearTimers();
    if (!shouldKeepAlive || !brandingReadsAllowed() || reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) return;
    const delay = Math.min(BASE_RECONNECT_DELAY_MS * 2 ** reconnectAttempts, MAX_RECONNECT_DELAY_MS);
    reconnectAttempts += 1;
    reconnectTimer = setTimeout(() => { reconnectTimer = null; connectSocket(); }, delay);
  };
}

export function startCmsRemoteRealtimeTransport(
  onEvent: (event: ParsedRemoteCmsEvent) => void,
  options?: { config?: PublicBackendConfig; socketFactory?: RealtimeSocketFactory }
): boolean {
  activeHandler = onEvent;
  if (options?.config) activeConfigOverride = options.config;
  if (options?.socketFactory) activeSocketFactory = options.socketFactory;
  if (!buildSupabaseCmsRealtimeUrl(activeConfigOverride ?? readPublicBackendConfig())) return false;
  shouldKeepAlive = true;
  if (!activeSocket && reconnectTimer === null) connectSocket();
  return true;
}

export function stopCmsRemoteRealtimeTransport(): void {
  shouldKeepAlive = false;
  reconnectAttempts = 0;
  clearTimers();
  const socket = activeSocket;
  activeSocket = null;
  if (!socket) return;
  socket.onopen = null;
  socket.onmessage = null;
  socket.onerror = null;
  socket.onclose = null;
  try {
    if (socket.readyState === 1) socket.send(JSON.stringify({ topic: CMS_REALTIME_TOPIC, event: 'phx_leave', payload: {}, ref: String(++msgRefSeq) }));
    socket.close(1000, 'no-subscribers');
  } catch { /* ignore */ }
}

export const isCmsRemoteRealtimeActive = (): boolean => activeSocket !== null;

export function resetCmsRemoteRealtimeForTest(): void {
  stopCmsRemoteRealtimeTransport();
  activeHandler = null;
  activeConfigOverride = undefined;
  activeSocketFactory = undefined;
  msgRefSeq = 0;
}
