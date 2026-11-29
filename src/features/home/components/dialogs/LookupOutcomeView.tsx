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
        <p className="text-[14px] font-medium text-[#d0353b]">{c.find.tooShort}</p>
      </div>
    );
  }

  if (outcome.kind === 'invalid') {
    return (
      <div className="space-y-3">
        <p className="text-[14px] font-medium text-[#d0353b]">{c.find.invalidFormat}</p>
      </div>
    );
  }

  if (outcome.kind === 'service_unavailable') {
    return (
      <div className="space-y-2.5" role="status">
        <p className="text-[14px] font-semibold text-[#0f1d34]">{c.find.serviceUnavailableTitle}</p>
        <p className="text-[13px] leading-relaxed text-[#3e4b62]">{c.find.previewLookupNotice}</p>
      </div>
    );
  }

  if (outcome.kind === 'unauthorized') {
    return (
      <div className="space-y-2.5">
        <p className="text-[14px] font-semibold text-[#0f1d34]">{c.find.unauthorizedTitle}</p>
        <p className="text-[13px] leading-relaxed text-[#3e4b62]">{c.find.unauthorizedHint}</p>
      </div>
    );
  }

  if (outcome.kind === 'not_found') {
    return (
      <div className="space-y-2.5">
        <p className="text-[14px] font-semibold text-[#0f1d34]">{c.find.noRecord(outcome.reference)}</p>
        <p className="text-[13px] text-[#3e4b62]">{c.find.noRecordHint}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="inline-block rounded-md bg-amber-100 px-2.5 py-1 text-[11.5px] font-semibold text-amber-900">
        {c.find.sampleMatchBadge}
      </div>
      <div className="space-y-1 rounded-xl border border-[#dfe5ee] bg-[#f8fafd] p-4 text-[13px]">
        <div>
          <span className="text-[#5d697e]">Ref:</span>{' '}
          <strong className="font-mono text-[#0f1d34]">{outcome.transaction.transactionRef}</strong>
        </div>
        <div>
          <span className="text-[#5d697e]">Challan:</span>{' '}
          <strong className="font-mono text-[#0f1d34]">
            {formatChallanDisplay(
              outcome.transaction.challanNumber,
              isZeroTaxRecord(outcome.transaction),
              isBn,
              outcome.transaction.status
            )}
          </strong>
        </div>
        <div>
          <span className="text-[#5d697e]">Status / Amount:</span>{' '}
          <strong className="text-[#0f1d34]">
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
