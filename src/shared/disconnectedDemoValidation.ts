import { AUTHORIZED_DIRECTORY_RECORDS } from './taxpayerAccountsDirectory';

export type SimulationUserId = string;
export type DemoActor = { kind: 'account'; id: SimulationUserId } | { kind: 'guest'; id: string };
export type DemoService = 'INCOME_TAX' | 'GIFT_TAX' | 'TRAVEL_TAX';
export type DemoLifecycle = 'INITIATED' | 'FAILED' | 'CANCELLED' | 'COMPLETED';

export type DemoLocalAllocation = {
  id: string; recipient: SimulationUserId | null; headId: number | null; economicCode: string | null;
  assessmentYear: string; amountMinor: number; zone: string | null; circle: string | null; range: string | null;
};

export type DemoLocalIntent = {
  idempotencyKey: string; reference: string; service: DemoService; allocations: DemoLocalAllocation[];
};

export type DemoLocalTransaction = DemoLocalIntent & {
  id: string; payer: DemoActor; method: string; status: DemoLifecycle; simulationOnly: true;
  totalMinor: number; createdAt: string; updatedAt: string; completedAt: string | null;
};

export type DemoLocalNotice = {
  eventId: string; transaction: DemoLocalTransaction; allocation: DemoLocalAllocation;
  isRead: boolean; isDismissed: boolean; acknowledgedAt?: string | null; dismissedAt?: string | null;
};

export type DemoLocalCase = {
  id: string; recipient: SimulationUserId; transactionId: string; allocationId: string; reference: string;
  kind: 'CORRECTION_REVIEW' | 'UNSOLICITED_PAYMENT_REPORT'; reasonCode: string; note: string; status: 'SUBMITTED'; createdAt: string;
};

export type DemoNoticeState = {
  eventId: string; recipient: SimulationUserId; isRead: boolean; isDismissed: boolean;
  acknowledgedAt?: string | null; dismissedAt?: string | null;
};
export type DemoRepositoryStore = { version: 1; transactions: DemoLocalTransaction[]; notices: DemoNoticeState[]; cases: DemoLocalCase[] };
export type StoragePort = Pick<Storage, 'getItem' | 'setItem'>;

export const DEMO_REPOSITORY_KEY = 'sohojkor.disconnected-demo-repository.v1';
export const DEMO_LIFECYCLE_VALUES: readonly DemoLifecycle[] = ['INITIATED', 'FAILED', 'CANCELLED', 'COMPLETED'];
const DEMO_SERVICES: readonly DemoService[] = ['INCOME_TAX', 'GIFT_TAX', 'TRAVEL_TAX'];
const SIMULATION_USER_SET = new Set(AUTHORIZED_DIRECTORY_RECORDS.map((r) => r.userId));

export const isDemoToken = (value: unknown): value is string =>
  typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,159}$/.test(value);

export const isDemoAccount = (id: unknown): id is SimulationUserId =>
  typeof id === 'string' && SIMULATION_USER_SET.has(id);

export const isDemoTimestamp = (value: unknown): value is string =>
  typeof value === 'string' && Number.isFinite(Date.parse(value));

const isTextField = (value: unknown): value is string | null =>
  value === null || (typeof value === 'string' && value.length <= 160);

export const equalDemoActor = (a: DemoActor, b: DemoActor): boolean => a.kind === b.kind && a.id === b.id;

export const isValidDemoActor = (a: DemoActor | null): a is DemoActor =>
  Boolean(a && (a.kind === 'account' ? isDemoAccount(a.id) : a.kind === 'guest' && isDemoToken(a.id)));

export function canonicalDemoJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalDemoJson).join(',')}]`;
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    return `{${Object.keys(obj).sort().map((k) => `${JSON.stringify(k)}:${canonicalDemoJson(obj[k])}`).join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

export function normalizeDemoIntent(input: DemoLocalIntent): DemoLocalIntent {
  if (
    !input || !isDemoToken(input.idempotencyKey) || !isDemoToken(input.reference) ||
    !DEMO_SERVICES.includes(input.service) || !Array.isArray(input.allocations) ||
    input.allocations.length === 0 || input.allocations.length > 1000
  ) {
    throw Error('Invalid demo payment intent');
  }
  let total = 0;
  const ids = new Set<string>();
  const allowZeroLine = input.service === 'TRAVEL_TAX';
  const allocations = input.allocations.map((line) => {
    const validLineAmount =
      Number.isSafeInteger(line?.amountMinor) && (allowZeroLine ? line.amountMinor >= 0 : line.amountMinor > 0);
    if (
      !line || !isDemoToken(line.id) || ids.has(line.id) ||
      (line.recipient !== null && !isDemoAccount(line.recipient)) ||
      (line.headId !== null && (!Number.isSafeInteger(line.headId) || line.headId < 0)) ||
      !isTextField(line.economicCode) || !isTextField(line.zone) || !isTextField(line.circle) || !isTextField(line.range) ||
      typeof line.assessmentYear !== 'string' || !/^\d{4}[-\u2013](?:\d{2}|\d{4})$/.test(line.assessmentYear) ||
      !validLineAmount || !Number.isSafeInteger(total + line.amountMinor)
    ) {
      throw Error('Invalid demo allocation');
    }
    ids.add(line.id);
    total += line.amountMinor;
    return {
      id: line.id, recipient: line.recipient, headId: line.headId, economicCode: line.economicCode,
      assessmentYear: line.assessmentYear, amountMinor: line.amountMinor, zone: line.zone, circle: line.circle, range: line.range,
    };
  });
  if (total <= 0) {
    throw Error('Invalid demo allocation');
  }
  return { idempotencyKey: input.idempotencyKey, reference: input.reference, service: input.service, allocations };
}

export const totalDemoMinor = (lines: readonly DemoLocalAllocation[]): number =>
  lines.reduce((sum, l) => sum + l.amountMinor, 0);

export const demoIntentOf = (tx: DemoLocalTransaction): DemoLocalIntent => ({
  idempotencyKey: tx.idempotencyKey, reference: tx.reference, service: tx.service, allocations: tx.allocations,
});

export const demoNoticeId = (tx: DemoLocalTransaction, line: DemoLocalAllocation): string => `${tx.id}:${line.id}`;

export const projectRecipientDemoTx = (tx: DemoLocalTransaction, recipient: SimulationUserId): DemoLocalTransaction => {
  const allocations = tx.allocations.filter((l) => l.recipient === recipient);
  return { ...tx, allocations, totalMinor: totalDemoMinor(allocations) };
};

export function loadDemoRepositoryStore(storage: StoragePort): DemoRepositoryStore {
  const raw = storage.getItem(DEMO_REPOSITORY_KEY);
  if (raw === null) return { version: 1, transactions: [], notices: [], cases: [] };
  try {
    const s = JSON.parse(raw) as DemoRepositoryStore;
    if (s.version !== 1 || !Array.isArray(s.transactions) || !Array.isArray(s.notices) || !Array.isArray(s.cases)) throw Error();
    const ids = new Set<string>(), keys = new Set<string>(), refs = new Set<string>();
    for (const tx of s.transactions) {
      const i = normalizeDemoIntent(tx);
      const key = canonicalDemoJson([tx.payer, tx.idempotencyKey]);
      if (
        !isValidDemoActor(tx.payer) || !isDemoToken(tx.id) || ids.has(tx.id) || keys.has(key) || refs.has(tx.reference) ||
        tx.simulationOnly !== true || !DEMO_LIFECYCLE_VALUES.includes(tx.status) || !isDemoToken(tx.method) ||
        !isDemoTimestamp(tx.createdAt) || !isDemoTimestamp(tx.updatedAt) || Date.parse(tx.updatedAt) < Date.parse(tx.createdAt) ||
        (tx.status === 'COMPLETED' ? !isDemoTimestamp(tx.completedAt) : tx.completedAt !== null) ||
        totalDemoMinor(i.allocations) !== tx.totalMinor
      ) throw Error();
      ids.add(tx.id);
      keys.add(key);
      refs.add(tx.reference);
    }
    const ownsNotice = (recipient: SimulationUserId, eventId: string) =>
      s.transactions.some((tx) => tx.status === 'COMPLETED' && tx.allocations.some((l) => l.recipient === recipient && demoNoticeId(tx, l) === eventId));
    const seen = new Set<string>();
    for (const n of s.notices) {
      const validAck = n.acknowledgedAt === undefined || n.acknowledgedAt === null || isDemoTimestamp(n.acknowledgedAt);
      const validDismiss = n.dismissedAt === undefined || n.dismissedAt === null || isDemoTimestamp(n.dismissedAt);
      if (!isDemoAccount(n.recipient) || !ownsNotice(n.recipient, n.eventId) || seen.has(n.eventId) || typeof n.isRead !== 'boolean' || typeof n.isDismissed !== 'boolean' || !validAck || !validDismiss) throw Error();
      seen.add(n.eventId);
    }
    const cases = new Set<string>();
    for (const c of s.cases) {
      if (
        !isDemoToken(c.id) || cases.has(c.id) || !isDemoAccount(c.recipient) || !isDemoTimestamp(c.createdAt) ||
        c.status !== 'SUBMITTED' || !['CORRECTION_REVIEW', 'UNSOLICITED_PAYMENT_REPORT'].includes(c.kind) ||
        !isDemoToken(c.reasonCode) || typeof c.note !== 'string' || Array.from(c.note).length > 450 ||
        !s.transactions.some((tx) => tx.id === c.transactionId && tx.reference === c.reference && tx.status === 'COMPLETED' && tx.allocations.some((l) => l.id === c.allocationId && l.recipient === c.recipient))
      ) throw Error();
      cases.add(c.id);
    }
    return s;
  } catch {
    throw Error('Demo repository could not be verified. Existing data was not changed.');
  }
}

export function isExplicitDisconnectedDemoMode(): boolean {
  const metaEnv = (import.meta as unknown as { env?: Record<string, unknown> }).env?.VITE_SUPABASE_DISABLED;
  const procEnv = typeof process === 'undefined' ? undefined : process.env.VITE_SUPABASE_DISABLED;
  const raw = typeof metaEnv === 'string' ? metaEnv : typeof procEnv === 'string' ? procEnv : '';
  return raw.trim().toLowerCase() === 'true';
}
