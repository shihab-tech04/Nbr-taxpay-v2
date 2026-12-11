import { readPublicBackendConfig, type PublicBackendConfig } from '../../../config/publicBackend';
import { brandingReadsAllowed } from './brandingCmsHealth';
import {
  asRecord,
  buildSupabaseCmsRealtimeUrl,
  CMS_REALTIME_BROADCAST_EVENT,
  CMS_REALTIME_TOPIC,
  parseJoinReplyStatus,
  parseSupabaseRealtimeCmsMessage,
  type ParsedRemoteCmsEvent,
} from './cmsRemoteRealtimeParser';

export {
  buildSupabaseCmsRealtimeUrl,
  CMS_REALTIME_BROADCAST_EVENT,
  CMS_REALTIME_TOPIC,
  parseSupabaseRealtimeCmsMessage,
  type ParsedRemoteCmsEvent,
};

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

const HEARTBEAT_DELAY_MS = 25_000;
const BASE_RECONNECT_DELAY_MS = 1_500;
const MAX_RECONNECT_DELAY_MS = 30_000;
const MAX_RECONNECT_ATTEMPTS = 8;
const AUTH_REJECT_CLOSE_CODES = new Set([1008, 4001, 4003, 4401, 4403]);

let activeSocket: RealtimeSocketLike | null = null;
let heartbeatTimer: ReturnType<typeof setTimeout> | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let reconnectAttempts = 0;
let msgRefSeq = 0;
let activeJoinRef: string | null = null;
let hasJoinedOnce = false;
let needsReconnectRecovery = false;
let authRejected = false;
let shouldKeepAlive = false;
let activeHandler: ((event: ParsedRemoteCmsEvent) => void) | null = null;
let activeReconnectHandler: (() => void) | null = null;
let activeConfigOverride: PublicBackendConfig | undefined;
let activeSocketFactory: RealtimeSocketFactory | undefined;
let activeReconnectDelayMs = BASE_RECONNECT_DELAY_MS;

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

function failClosedAuth(socket: RealtimeSocketLike): void {
  authRejected = true;
  shouldKeepAlive = false;
  needsReconnectRecovery = false;
  activeJoinRef = null;
  clearTimers();
  if (activeSocket === socket) activeSocket = null;
  socket.onopen = null;
  socket.onmessage = null;
  socket.onerror = null;
  socket.onclose = null;
  try { socket.close(1008, 'join-rejected'); } catch { /* ignore */ }
}

function connectSocket(): void {
  if (!shouldKeepAlive || activeSocket || authRejected || !brandingReadsAllowed()) return;
  const config = activeConfigOverride ?? readPublicBackendConfig();
  const wsUrl = buildSupabaseCmsRealtimeUrl(config);
  if (!wsUrl) return;
  const factory: RealtimeSocketFactory | null =
    activeSocketFactory ?? (typeof WebSocket !== 'undefined' ? (url: string) => new WebSocket(url) as unknown as RealtimeSocketLike : null);
  if (!factory) return;
  let socket: RealtimeSocketLike;
  try { socket = factory(wsUrl); } catch { return; }
  activeSocket = socket;

  socket.onopen = () => {
    if (activeSocket !== socket || !shouldKeepAlive) return;
    const joinRef = String(++msgRefSeq);
    activeJoinRef = joinRef;
    try {
      socket.send(JSON.stringify({
        topic: CMS_REALTIME_TOPIC,
        event: 'phx_join',
        payload: {
          access_token: config.publishableKey,
          config: {
            broadcast: { self: false, ack: false },
            postgres_changes: [
              { event: '*', schema: 'public', table: 'taxpay_site_banners' },
              { event: '*', schema: 'public', table: 'taxpay_site_logo' },
            ],
          },
        },
        ref: joinRef,
      }));
      scheduleHeartbeat(socket);
    } catch { /* ignore send errors on abrupt close */ }
  };
  socket.onmessage = (msg: { data: unknown }) => {
    if (activeSocket !== socket) return;
    const reply = parseJoinReplyStatus(msg.data, activeJoinRef);
    if (reply === 'ok') {
      reconnectAttempts = 0;
      if (needsReconnectRecovery) { needsReconnectRecovery = false; activeReconnectHandler?.(); }
      hasJoinedOnce = true;
      return;
    }
    if (reply === 'error') { failClosedAuth(socket); return; }
    const parsed = parseSupabaseRealtimeCmsMessage(msg.data);
    if (parsed && activeHandler) activeHandler(parsed);
  };
  socket.onerror = () => { /* fail-closed without noisy rethrows */ };
  socket.onclose = (ev?: unknown) => {
    const closeCode = typeof asRecord(ev)?.code === 'number' ? (asRecord(ev)?.code as number) : null;
    if (activeSocket === socket) { activeSocket = null; activeJoinRef = null; }
    clearTimers();
    if (closeCode !== null && AUTH_REJECT_CLOSE_CODES.has(closeCode)) {
      authRejected = true;
      shouldKeepAlive = false;
      needsReconnectRecovery = false;
      return;
    }
    if (hasJoinedOnce) needsReconnectRecovery = true;
    if (!shouldKeepAlive || authRejected || !brandingReadsAllowed() || reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) return;
    const delay = Math.min(activeReconnectDelayMs * 2 ** reconnectAttempts, MAX_RECONNECT_DELAY_MS);
    reconnectAttempts += 1;
    reconnectTimer = setTimeout(() => { reconnectTimer = null; connectSocket(); }, delay);
  };
}

export function startCmsRemoteRealtimeTransport(
  onEvent: (event: ParsedRemoteCmsEvent) => void,
  options?: { config?: PublicBackendConfig; socketFactory?: RealtimeSocketFactory; onReconnect?: () => void; reconnectDelayMs?: number }
): boolean {
  activeHandler = onEvent;
  if (options?.onReconnect) activeReconnectHandler = options.onReconnect;
  if (options?.config) activeConfigOverride = options.config;
  if (options?.socketFactory) activeSocketFactory = options.socketFactory;
  if (typeof options?.reconnectDelayMs === 'number' && options.reconnectDelayMs > 0) activeReconnectDelayMs = options.reconnectDelayMs;
  if (authRejected || !buildSupabaseCmsRealtimeUrl(activeConfigOverride ?? readPublicBackendConfig())) return false;
  shouldKeepAlive = true;
  if (!activeSocket && reconnectTimer === null) connectSocket();
  return true;
}

export function stopCmsRemoteRealtimeTransport(): void {
  shouldKeepAlive = false;
  authRejected = false;
  hasJoinedOnce = false;
  needsReconnectRecovery = false;
  reconnectAttempts = 0;
  activeJoinRef = null;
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
export const isCmsRemoteRealtimeAuthRejected = (): boolean => authRejected;

export function resetCmsRemoteRealtimeForTest(): void {
  stopCmsRemoteRealtimeTransport();
  activeHandler = null;
  activeReconnectHandler = null;
  activeConfigOverride = undefined;
  activeSocketFactory = undefined;
  activeReconnectDelayMs = BASE_RECONNECT_DELAY_MS;
  msgRefSeq = 0;
}
