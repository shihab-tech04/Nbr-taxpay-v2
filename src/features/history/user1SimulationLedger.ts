import type { Language } from '../../types/tax';
import type { TaxAccountEvent } from './historyLedgerTypes';
import { taxTypeFromRecordedCategory } from './ledgerRecordedTaxType';

type Kind = 'income' | 'tds' | 'ait' | 'travel' | 'refund' | 'adjustment';
type State = 'POSTED' | 'PENDING' | 'FAILED' | 'REVERSED' | 'DISPUTED' | 'REQUESTED';

interface RawRecord {
  id: string;
  year: string;
  date: string;
  kind: Kind;
  amount: number;
  state: State;
  title: string;
  detail: string;
  channel: string;
  ref: string;
  challan?: string;
  beneficiaryTin?: string;
}

const TAX_YEARS = [
  { year: '2025-2026', liability: 180000 },
  { year: '2024-2025', liability: 125000 },
  { year: '2023-2024', liability: 90000 },
] as const;

const RAW_EVENTS: readonly RawRecord[] = [
  { id: 'U1-001', year: '2025-2026', date: '2025-09-30', kind: 'tds', amount: 27000, state: 'POSTED', title: 'Salary withholding', detail: 'Salary withholding entry', channel: 'Employer channel (unverified)', ref: 'DEMO-ETDS-SAL-01' },
  { id: 'U1-002', year: '2025-2026', date: '2025-12-14', kind: 'ait', amount: 20000, state: 'POSTED', title: 'Advance income tax', detail: 'Advance-tax allocation entry', channel: 'Bank channel (unverified)', ref: 'DEMO-AIT-01', challan: 'DEMO-CH-AIT-01' },
  { id: 'U1-003', year: '2025-2026', date: '2026-01-18', kind: 'tds', amount: 9000, state: 'POSTED', title: 'Bank interest withholding', detail: 'Bank withholding entry', channel: 'Bank channel (unverified)', ref: 'DEMO-ETDS-BANK-02' },
  { id: 'U1-004', year: '2025-2026', date: '2026-03-15', kind: 'ait', amount: 12000, state: 'POSTED', title: 'Additional advance tax', detail: 'Advance-tax allocation entry', channel: 'Bank channel (unverified)', ref: 'DEMO-AIT-02', challan: 'DEMO-CH-AIT-02' },
  { id: 'U1-005', year: '2025-2026', date: '2026-03-29', kind: 'tds', amount: 12000, state: 'POSTED', title: 'Professional fee withholding', detail: 'Professional fee withholding entry', channel: 'Deductor channel (unverified)', ref: 'DEMO-ETDS-PRO-03' },
  { id: 'U1-006', year: '2025-2026', date: '2026-04-08', kind: 'travel', amount: 6500, state: 'POSTED', title: 'Travel tax payment', detail: 'Separate travel-tax category; not an income-tax credit', channel: 'Card channel (unverified)', ref: 'DEMO-TRAVEL-01', challan: 'DEMO-CH-TRAVEL-01', beneficiaryTin: '888888888888' },
  { id: 'U1-007', year: '2025-2026', date: '2026-06-21', kind: 'income', amount: 30000, state: 'POSTED', title: 'Tax with return — part 1', detail: 'Payment status and ledger allocation', channel: 'Bank transfer channel (unverified)', ref: 'DEMO-PAY-01', challan: 'DEMO-CH-INC-01', beneficiaryTin: '222222222222' },
  { id: 'U1-008', year: '2025-2026', date: '2026-09-14', kind: 'income', amount: 45000, state: 'POSTED', title: 'Tax with return — part 2', detail: 'Payment status and linked ledger entry', channel: 'Mobile banking channel (unverified)', ref: 'DEMO-PAY-02', challan: 'DEMO-CH-INC-02', beneficiaryTin: '909000000011' },
  { id: 'U1-009', year: '2025-2026', date: '2026-10-12', kind: 'income', amount: 14000, state: 'PENDING', title: 'Pending bank reconciliation', detail: 'No settlement or ledger credit assigned', channel: 'Internet banking channel (unverified)', ref: 'DEMO-PAY-PEND-01' },
  { id: 'U1-010', year: '2025-2026', date: '2026-09-23', kind: 'income', amount: 9000, state: 'FAILED', title: 'Failed payment attempt', detail: 'Gateway failure — no settlement', channel: 'Card channel (unverified)', ref: 'DEMO-PAY-FAIL-01' },
  { id: 'U1-011', year: '2025-2026', date: '2026-05-04', kind: 'income', amount: 5000, state: 'REVERSED', title: 'Reversed attempted payment', detail: 'Reversed payment, excluded from credits', channel: 'Mobile banking channel (unverified)', ref: 'DEMO-PAY-REV-01' },
  { id: 'U1-012', year: '2025-2026', date: '2026-09-28', kind: 'tds', amount: 7000, state: 'DISPUTED', title: 'Unmatched withholding candidate', detail: 'Ownership not established; excluded from recognized credits', channel: 'Unmatched deductor', ref: 'DEMO-ETDS-DISPUTED' },
  { id: 'U1-013', year: '2025-2026', date: '2026-10-02', kind: 'refund', amount: 10000, state: 'REQUESTED', title: 'Refund inquiry', detail: 'Not approved and not disbursed; not deducted from liability', channel: 'Request channel (unverified)', ref: 'DEMO-REFUND-01' },
  { id: 'U1-014', year: '2025-2026', date: '2026-10-06', kind: 'adjustment', amount: 3000, state: 'REQUESTED', title: 'Credit reassignment inquiry', detail: 'Under review; no posting or adjustment of balances', channel: 'Review channel (unverified)', ref: 'DEMO-ADJ-01' },
  { id: 'U1-101', year: '2024-2025', date: '2024-09-10', kind: 'tds', amount: 25000, state: 'POSTED', title: 'Salary withholding', detail: 'Withholding record', channel: 'Employer channel (unverified)', ref: 'DEMO-ETDS-24-01' },
  { id: 'U1-102', year: '2024-2025', date: '2024-11-30', kind: 'ait', amount: 20000, state: 'POSTED', title: 'Advance income tax', detail: 'Advance-tax allocation', channel: 'Bank channel (unverified)', ref: 'DEMO-AIT-24-01', challan: 'DEMO-CH-24-AIT' },
  { id: 'U1-103', year: '2024-2025', date: '2025-06-25', kind: 'income', amount: 40000, state: 'POSTED', title: 'Tax payment part 1', detail: 'Payment amount', channel: 'Bank channel (unverified)', ref: 'DEMO-PAY-24-01', challan: 'DEMO-CH-24-01' },
  { id: 'U1-104', year: '2024-2025', date: '2025-09-10', kind: 'income', amount: 30000, state: 'POSTED', title: 'Tax payment part 2', detail: 'Payment amount', channel: 'Bank channel (unverified)', ref: 'DEMO-PAY-24-02', challan: 'DEMO-CH-24-02' },
  { id: 'U1-201', year: '2023-2024', date: '2023-09-12', kind: 'tds', amount: 30000, state: 'POSTED', title: 'Salary withholding', detail: 'Withholding record', channel: 'Employer channel (unverified)', ref: 'DEMO-ETDS-23-01' },
  { id: 'U1-202', year: '2023-2024', date: '2024-01-20', kind: 'ait', amount: 15000, state: 'POSTED', title: 'Advance tax', detail: 'Advance-tax allocation', channel: 'Bank channel (unverified)', ref: 'DEMO-AIT-23-01', challan: 'DEMO-CH-23-AIT' },
  { id: 'U1-203', year: '2023-2024', date: '2024-08-20', kind: 'income', amount: 45000, state: 'POSTED', title: 'Tax with return', detail: 'Historical payment record', channel: 'Bank channel (unverified)', ref: 'DEMO-PAY-23-01', challan: 'DEMO-CH-23-01' },
];

const LABELS: Record<Kind, [string, string]> = {
  income: ['Income tax', 'আয়কর'],
  tds: ['TDS / withholding', 'উৎসে কর'],
  ait: ['Advance income tax', 'অগ্রিম আয়কর'],
  travel: ['Travel tax', 'ভ্রমণ কর'],
  refund: ['Refund inquiry', 'ফেরত অনুসন্ধান'],
  adjustment: ['Adjustment inquiry', 'সমন্বয় অনুসন্ধান'],
};

const STATE_LABELS: Record<State, [string, string]> = {
  POSTED: ['Recorded', 'রেকর্ড হয়েছে'],
  PENDING: ['Awaiting reconciliation', 'সমন্বয়ের অপেক্ষায়'],
  FAILED: ['Payment failed', 'পেমেন্ট ব্যর্থ'],
  REVERSED: ['Reversed', 'ফেরত/রিভার্স হয়েছে'],
  DISPUTED: ['Unmatched / disputed', 'অমিল/বিরোধপূর্ণ'],
  REQUESTED: ['Requested only', 'শুধু আবেদন করা হয়েছে'],
};

function resolveDhara(kind: Kind): string {
  if (kind === 'tds') return 'Income Tax Act, 2023 — Section 102';
  if (kind === 'ait') return 'Income Tax Act, 2023 — Section 154–155';
  return 'Income Tax Act, 2023 — Section 173–174';
}

export function buildUser1SimulationLedgerEvents(language: Language): TaxAccountEvent[] {
  const bn = language === 'bn';
  const tr = (en: string, b: string) => (bn ? b : en);

  return TAX_YEARS.flatMap((assessment) => {
    let running = assessment.liability * 100;
    const opening: TaxAccountEvent = {
      id: 'OPEN-' + assessment.year,
      occurredAt: assessment.year.slice(0, 4) + '-07-01T00:00:00Z',
      code: 'LIABILITY_CREATED',
      title: tr('Opening liability', 'প্রাথমিক করদায়'),
      assessmentYear: assessment.year,
      component: tr('Income tax', 'আয়কর'),
      taxType: taxTypeFromRecordedCategory('tax_with_return', language),
      dhara: 'Income Tax Act, 2023 — Section 173–174',
      amountMinor: running,
      effectMinor: running,
      balanceAfterMinor: running,
      actor: 'System',
      source: 'Account scenario',
      taxEventId: 'OPEN-' + assessment.year,
      reference: 'LIABILITY-' + assessment.year,
      status: 'SCENARIO_POSTED',
      reason: tr('Opening assessment-year liability.', 'করবর্ষের প্রাথমিক দায়।'),
      simulationOnly: true,
    };

    const lines = RAW_EVENTS.filter((item) => item.year === assessment.year).sort(
      (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)
    );

    const entries = lines.map((item) => {
      const accepted = item.state === 'POSTED' && ['tds', 'ait', 'income'].includes(item.kind);
      const effect = accepted ? -item.amount * 100 : null;
      if (effect !== null) running += effect;

      const code =
        item.kind === 'tds'
          ? 'TDS_' + item.state
          : item.kind === 'ait'
            ? 'ADVANCE_TAX_' + item.state
            : item.kind === 'refund'
              ? 'REFUND_' + item.state
              : item.kind === 'adjustment'
                ? 'CORRECTION_' + item.state
                : item.kind === 'travel'
                  ? 'TRAVEL_TAX_' + item.state
                  : 'PAYMENT_' + item.state;

      const compLabel = LABELS[item.kind];
      const stateLabel = STATE_LABELS[item.state];
      const statusVal = accepted ? 'SCENARIO_POSTED' : tr(stateLabel[0], stateLabel[1]);

      return {
        id: item.id,
        occurredAt: item.date + 'T00:00:00Z',
        code,
        title: item.title,
        assessmentYear: item.year,
        component: tr(compLabel[0], compLabel[1]),
        taxType: effect !== null || item.kind === 'income' ? taxTypeFromRecordedCategory(item.kind === 'travel' ? 'travel_tax' : 'tax_with_return', language) : undefined,
        dhara: ['tds', 'ait', 'income'].includes(item.kind) ? resolveDhara(item.kind) : undefined,
        amountMinor: item.amount * 100,
        effectMinor: effect,
        balanceAfterMinor: effect !== null ? running : null,
        actor: 'System',
        source: item.channel,
        taxEventId: item.id,
        paymentId: undefined,
        challanNo: item.challan,
        reference: item.ref,
        status: statusVal,
        reason: item.detail,
        linkedReferences: [item.ref, ...(item.challan ? [item.challan] : [])],
        simulationOnly: true,
      } satisfies TaxAccountEvent;
    });

    return [opening, ...entries];
  });
}
