import React from 'react';
import { ArrowRight } from 'lucide-react';
import { formatChallanDisplay, isZeroTaxRecord } from '../../../../components/payments/transactionDisplayUtils';
import { AppButton } from '../../../../design-system/buttons';
import type { PaymentTransaction } from '../../../../types/tax';
import type { LookupOutcome } from '../../hooks/useHomeNavigation';
import type { HomeCopy } from '../../model/home.types';

export function LookupOutcomeView({
  outcome,
  c,
  isBn,
  onSelectReceipt,
}: {
  outcome: LookupOutcome;
  c: HomeCopy;
  isBn: boolean;
  onSelectReceipt: (tx: PaymentTransaction) => void;
}) {
  if (outcome.kind === 'too_short') {
    return (
      <div className="space-y-3">
        <p className="text-[14px] font-medium text-citizen-status-error">{c.find.tooShort}</p>
      </div>
    );
  }

  if (outcome.kind === 'invalid') {
    return (
      <div className="space-y-3">
        <p className="text-[14px] font-medium text-citizen-status-error">{c.find.invalidFormat}</p>
      </div>
    );
  }

  if (outcome.kind === 'service_unavailable') {
    return (
      <div className="space-y-2.5" role="status">
        <p className="text-sm font-semibold text-citizen-text">{c.find.serviceUnavailableTitle}</p>
        <p className="text-sm leading-relaxed text-citizen-muted">{c.find.previewLookupNotice}</p>
      </div>
    );
  }

  if (outcome.kind === 'unauthorized') {
    return (
      <div className="space-y-2.5">
        <p className="text-sm font-semibold text-citizen-text">{c.find.unauthorizedTitle}</p>
        <p className="text-sm leading-relaxed text-citizen-muted">{c.find.unauthorizedHint}</p>
      </div>
    );
  }

  if (outcome.kind === 'not_found') {
    return (
      <div className="space-y-2.5">
        <p className="text-sm font-semibold text-citizen-text">{c.find.noRecord(outcome.reference)}</p>
        <p className="text-sm text-citizen-muted">{c.find.noRecordHint}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="inline-block rounded-md bg-citizen-status-warning-bg px-2.5 py-1 text-sm font-semibold text-citizen-status-warning">
        {c.find.sampleMatchBadge}
      </div>
      <div className="space-y-1 rounded-xl border border-citizen-border bg-citizen-surface-subtle p-4 text-sm">
        <div>
          <span className="text-citizen-muted">Ref:</span>{' '}
          <strong className="font-mono text-citizen-text">{outcome.transaction.transactionRef}</strong>
        </div>
        <div>
          <span className="text-citizen-muted">Challan:</span>{' '}
          <strong className="font-mono text-citizen-text">
            {formatChallanDisplay(
              outcome.transaction.challanNumber,
              isZeroTaxRecord(outcome.transaction),
              isBn,
              outcome.transaction.status
            )}
          </strong>
        </div>
        <div>
          <span className="text-citizen-muted">Status / Amount:</span>{' '}
          <strong className="text-citizen-text">
            {outcome.transaction.status} · ৳ {outcome.transaction.totalAmount.toLocaleString()}
          </strong>
        </div>
      </div>
      <AppButton
        actionType="primary"
        palette="home"
        geometry="hero"
        size="medium"
        endIcon={<ArrowRight className="size-4" aria-hidden="true" />}
        onClick={() => onSelectReceipt(outcome.transaction)}
      >
        {isBn ? 'রসিদ দেখুন' : 'Open receipt'}
      </AppButton>
    </div>
  );
}
