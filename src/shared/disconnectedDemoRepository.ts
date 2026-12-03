import {
  canonicalDemoJson,
  DEMO_LIFECYCLE_VALUES,
  DEMO_REPOSITORY_KEY,
  demoIntentOf,
  demoNoticeId,
  equalDemoActor,
  isDemoToken,
  isDemoTimestamp,
  isExplicitDisconnectedDemoMode,
  isValidDemoActor,
  loadDemoRepositoryStore,
  normalizeDemoIntent,
  projectRecipientDemoTx,
  totalDemoMinor,
  type DemoActor,
  type DemoLifecycle,
  type DemoLocalAllocation,
  type DemoLocalCase,
  type DemoLocalIntent,
  type DemoLocalNotice,
  type DemoLocalTransaction,
  type DemoRepositoryStore,
  type DemoService,
  type SimulationUserId,
  type StoragePort,
} from './disconnectedDemoValidation';

export type {
  DemoActor,
  DemoLifecycle,
  DemoLocalAllocation,
  DemoLocalCase,
  DemoLocalIntent,
  DemoLocalNotice,
  DemoLocalTransaction,
  DemoService,
  SimulationUserId,
  StoragePort,
};

/** Injectable core for domain tests. Browser use must use openDisconnectedDemoRepository.
 * Same-origin browser-local demonstration storage, not a security boundary. */
export function createDisconnectedDemoRepository(
  storage: StoragePort,
  currentActor: () => DemoActor | null,
  enabled: boolean,
  clock: () => string = () => new Date().toISOString(),
  newId: () => string = () => crypto.randomUUID()
) {
  const actor = (): DemoActor => {
    const a = currentActor();
    if (!enabled || !isValidDemoActor(a)) throw Error('Explicit demo session required');
    return a;
  };
  const owner = (): SimulationUserId => {
    const a = actor();
    if (a.kind !== 'account') throw Error('Demo account required');
    return a.id;
  };
  const read = (): DemoRepositoryStore => {
    actor();
    return loadDemoRepositoryStore(storage);
  };
  const save = (s: DemoRepositoryStore): void => {
    actor();
    storage.setItem(DEMO_REPOSITORY_KEY, JSON.stringify(s));
  };
  const time = (): string => {
    const now = clock();
    if (!isDemoTimestamp(now)) throw Error('Invalid demo clock');
    return now;
  };
  const findPayer = (s: DemoRepositoryStore, id: string, a: DemoActor): DemoLocalTransaction => {
    const tx = s.transactions.find((t) => t.id === id && equalDemoActor(t.payer, a));
    if (!tx) throw Error('Demo payment unavailable');
    return tx;
  };

  return {
    /** Same actor + same immutable intent returns original record. Changed payload is rejected. */
    begin(input: DemoLocalIntent, method: string): DemoLocalTransaction {
      const a = actor(), s = read(), intent = normalizeDemoIntent(input);
      if (!isDemoToken(method)) throw Error('Invalid demo method');
      const existing = s.transactions.find((t) => equalDemoActor(t.payer, a) && t.idempotencyKey === intent.idempotencyKey);
      if (existing) {
        if (canonicalDemoJson(demoIntentOf(existing)) !== canonicalDemoJson(intent)) throw Error('Demo idempotency conflict');
        return existing;
      }
      if (s.transactions.some((t) => t.reference === intent.reference)) throw Error('Demo reference already exists');
      const id = newId(), now = time();
      if (!isDemoToken(id) || s.transactions.some((t) => t.id === id)) throw Error('Invalid demo transaction ID');
      const tx: DemoLocalTransaction = {
        ...intent, id, payer: { ...a }, method, status: 'INITIATED', simulationOnly: true,
        totalMinor: totalDemoMinor(intent.allocations), createdAt: now, updatedAt: now, completedAt: null,
      };
      s.transactions.push(tx);
      save(s);
      return tx;
    },
    transition(id: string, status: DemoLifecycle, method?: string): DemoLocalTransaction {
      const a = actor(), s = read(), tx = findPayer(s, id, a);
      if (!DEMO_LIFECYCLE_VALUES.includes(status) || (method !== undefined && !isDemoToken(method))) throw Error('Invalid demo transition');
      if (tx.status === status && (!method || method === tx.method)) return tx;
      const allowed = (tx.status === 'INITIATED' && ['FAILED', 'CANCELLED', 'COMPLETED'].includes(status)) ||
        (tx.status === 'FAILED' && status === 'INITIATED');
      if (!allowed || (method && status !== 'INITIATED' && method !== tx.method)) throw Error('Invalid demo transition');
      const now = time();
      if (Date.parse(now) < Date.parse(tx.updatedAt)) throw Error('Invalid demo clock');
      const next: DemoLocalTransaction = {
        ...tx, status, method: method ?? tx.method, updatedAt: now, completedAt: status === 'COMPLETED' ? now : null,
      };
      s.transactions = s.transactions.map((t) => (t.id === id ? next : t));
      save(s);
      return next;
    },
    payerHistory(): DemoLocalTransaction[] {
      const a = actor();
      return read().transactions.filter((t) => equalDemoActor(t.payer, a));
    },
    receivedHistory(): DemoLocalTransaction[] {
      const recipient = owner();
      return read().transactions
        .filter((t) => t.status === 'COMPLETED' && t.allocations.some((l) => l.recipient === recipient))
        .map((t) => projectRecipientDemoTx(t, recipient));
    },
    notices(): DemoLocalNotice[] {
      const recipient = owner(), s = read();
      return s.transactions
        .filter((t) => t.status === 'COMPLETED' && !(t.payer.kind === 'account' && t.payer.id === recipient))
        .flatMap((t) =>
          t.allocations.filter((l) => l.recipient === recipient).map((l) => {
            const eventId = demoNoticeId(t, l);
            const n = s.notices.find((item) => item.recipient === recipient && item.eventId === eventId);
            return { eventId, transaction: projectRecipientDemoTx(t, recipient), allocation: l, isRead: n?.isRead ?? false, isDismissed: n?.isDismissed ?? false, acknowledgedAt: n?.acknowledgedAt ?? null, dismissedAt: n?.dismissedAt ?? null };
          })
        );
    },
    setNoticeState(eventId: string, patch: { isRead?: boolean; isDismissed?: boolean }): void {
      const recipient = owner(), s = read();
      const hasNotice = s.transactions.some(
        (t) => t.status === 'COMPLETED' && !(t.payer.kind === 'account' && t.payer.id === recipient) &&
          t.allocations.some((l) => l.recipient === recipient && demoNoticeId(t, l) === eventId)
      );
      if (!hasNotice) throw Error('Demo notice unavailable');
      if ((patch.isRead !== undefined && typeof patch.isRead !== 'boolean') || (patch.isDismissed !== undefined && typeof patch.isDismissed !== 'boolean')) {
        throw Error('Invalid demo notice state');
      }
      const old = s.notices.find((n) => n.recipient === recipient && n.eventId === eventId), now = time();
      const nextRead = patch.isRead ?? old?.isRead ?? false, nextDismissed = patch.isDismissed ?? old?.isDismissed ?? false;
      const next = {
        eventId, recipient, isRead: nextRead, isDismissed: nextDismissed,
        acknowledgedAt: patch.isRead === true ? (old?.acknowledgedAt ?? now) : patch.isRead === false ? null : (old?.acknowledgedAt ?? null),
        dismissedAt: patch.isDismissed === true ? (old?.dismissedAt ?? now) : patch.isDismissed === false ? null : (old?.dismissedAt ?? null),
      };
      s.notices = s.notices.filter((n) => !(n.recipient === recipient && n.eventId === eventId));
      s.notices.push(next);
      save(s);
    },
    submitCase(input: { transactionId: string; allocationId: string; kind: DemoLocalCase['kind']; reasonCode: string; note: string }): DemoLocalCase {
      const recipient = owner(), s = read();
      const tx = s.transactions.find(
        (t) => t.id === input.transactionId && t.status === 'COMPLETED' && t.allocations.some((l) => l.id === input.allocationId && l.recipient === recipient)
      );
      if (!tx || !['CORRECTION_REVIEW', 'UNSOLICITED_PAYMENT_REPORT'].includes(input.kind) || !isDemoToken(input.reasonCode) || typeof input.note !== 'string' || Array.from(input.note).length > 450) {
        throw Error('Invalid demo case');
      }
      const previous = s.cases.find((c) => c.recipient === recipient && c.transactionId === tx.id && c.allocationId === input.allocationId && c.kind === input.kind);
      if (previous) {
        if (previous.reasonCode !== input.reasonCode || previous.note !== input.note) throw Error('Demo case already submitted');
        return previous;
      }
      const id = newId();
      if (!isDemoToken(id) || s.cases.some((c) => c.id === id)) throw Error('Invalid demo case ID');
      const created: DemoLocalCase = {
        id, recipient, transactionId: tx.id, allocationId: input.allocationId, reference: tx.reference,
        kind: input.kind, reasonCode: input.reasonCode, note: input.note, status: 'SUBMITTED', createdAt: time(),
      };
      s.cases.push(created);
      save(s);
      return created;
    },
    cases(): DemoLocalCase[] {
      const recipient = owner();
      return read().cases.filter((c) => c.recipient === recipient);
    },
  };
}

export function openDisconnectedDemoRepository(currentActor: () => DemoActor | null) {
  if (!isExplicitDisconnectedDemoMode()) throw Error('Disconnected demo mode is not enabled');
  return createDisconnectedDemoRepository(window.localStorage, currentActor, true);
}
