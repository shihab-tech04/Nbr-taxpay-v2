import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { maskTinForDisplay } from '../../shared/tinDisplay';
import { getUnsolicitedReasonLabel, getUnsolicitedStatusLabel } from '../../shared/unsolicitedReportsLogic';
import type { UnsolicitedPaymentReport } from '../../types/tax';

interface UnsolicitedReportsFollowupProps {
  reports: readonly UnsolicitedPaymentReport[];
  isBn: boolean;
}

export const UnsolicitedReportsFollowup: React.FC<UnsolicitedReportsFollowupProps> = ({ reports, isBn }) => {
  if (reports.length === 0) return null;

  return (
    <div data-testid="unsolicited-reports-followup" className="bg-citizen-surface rounded-2xl border border-citizen-border p-4 space-y-3">
      <h3 className="text-sm font-semibold flex items-center gap-2 text-citizen-text">
        <ShieldAlert size={16} className="text-citizen-status-error" />
        {isBn ? 'অযাচিত পেমেন্ট প্রতিবেদন অনুসরণ' : 'Unsolicited Payment Reports & Follow-Up'}
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {reports.map((rep) => (
          <div key={rep.id} className="p-3 rounded-xl bg-citizen-surface-subtle border border-citizen-border text-sm space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono font-normal text-citizen-text">{rep.ticketNumber}</span>
              <span className="px-2 py-0.5 rounded bg-citizen-status-warning-bg text-citizen-status-warning border border-citizen-border font-normal">
                {getUnsolicitedStatusLabel(rep.status, isBn)}
              </span>
            </div>
            <div className="font-mono text-citizen-muted">
              {rep.originalTransactionRef} · {rep.payerName} ({maskTinForDisplay(rep.payerTin)}) · ৳ {rep.allocatedAmount.toLocaleString()}
            </div>
            <div className="font-normal text-citizen-status-error">{getUnsolicitedReasonLabel(rep.reason, isBn)}</div>
            {rep.details && <p className="text-citizen-muted">{rep.details}</p>}
          </div>
        ))}
      </div>
    </div>
  );
};
