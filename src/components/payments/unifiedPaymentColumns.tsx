import React from 'react';
import { AppButton } from '../../design-system/buttons';
import type { AppColumn } from '../../design-system/tables';
import { formatTakaAmount, getTxStatusDisplay } from './transactionDisplayUtils';
import {
  formatCorrectionStatusBadge,
  formatMultiTaxpayerSummary,
  type UnifiedPaymentRow,
} from './unifiedPaymentTableLogic';

/**
 * Exact V1 6-column universal transaction register (A12-A17, V1 4d6bd5d5):
 * Payment head | AY / Date & time | Facilitated by | Facilitated for | Status | Amount (৳)
 */
export function buildUnifiedPaymentColumns(params: {
  isBn: boolean;
  t: (key: string) => string;
  onOpenDetails: (row: UnifiedPaymentRow) => void;
}): AppColumn<UnifiedPaymentRow>[] {
  const { isBn, onOpenDetails } = params;
  return [
    {
      key: 'paymentHead',
      header: isBn ? 'পেমেন্ট খাত' : 'Payment head',
      sortable: true,
      accessor: (r) => `${r.taxTypeLabel} ${r.headDetail} ${r.reference}`,
      cell: (r) => (
        <AppButton
          actionType="secondary"
          surface="ghost"
          size="small"
          onClick={(e) => {
            e.stopPropagation();
            onOpenDetails(r);
          }}
          sx={{
            p: 0,
            minHeight: 'auto',
            minWidth: 0,
            width: '100%',
            justifyContent: 'flex-start',
            textAlign: 'left',
            display: 'block',
            '&:hover': { bgcolor: 'transparent' },
          }}
        >
          <div className="text-base font-normal text-citizen-text break-words flex items-center gap-1.5">
            {r.isUnread && <span className="inline-block w-2 h-2 rounded-full bg-citizen-primary shrink-0" aria-hidden="true" />}
            <span>{r.taxTypeLabel}</span>
          </div>
          <div className="text-sm font-normal text-citizen-muted truncate max-w-[125px] lg:max-w-[165px] xl:max-w-[240px]" title={`${r.headDetail} · ${r.reference}`}>
            {r.headDetail} · <span className="font-mono" data-testid="transaction-reference">{r.reference}</span>
          </div>
        </AppButton>
      ),
    },
    {
      key: 'createdAt',
      header: isBn ? 'করবর্ষ / তারিখ ও সময়' : 'AY / Date & time',
      sortable: true,
      accessor: (r) => r.createdAt,
      cell: (r) => (
        <div className="min-w-0 space-y-0.5">
          <div className="font-mono text-sm font-semibold text-citizen-text lg:whitespace-nowrap" data-testid="transaction-ay">{r.assessmentYear}</div>
          <time dateTime={r.createdAt} className="block font-mono text-sm font-normal lg:whitespace-nowrap text-citizen-muted" data-testid="transaction-datetime">
            {r.dateTimeLabel}
          </time>
        </div>
      ),
    },
    {
      key: 'facilitatorName',
      header: isBn ? 'সহায়তাকারী' : 'Facilitated by',
      sortable: true,
      accessor: (r) => r.facilitatorName,
      cell: (r) => (
        <div className="min-w-0 space-y-0.5 text-base font-normal">
          <div className="text-citizen-text break-words">
            {r.facilitatorName}
            {r.facilitatorTinMasked ? <span className="ml-1 font-mono text-sm text-citizen-muted break-all">({r.facilitatorTinMasked})</span> : null}
          </div>
          <div className="text-sm text-citizen-muted">{r.ownershipLabel}</div>
        </div>
      ),
    },
    {
      key: 'facilitatedFor',
      header: isBn ? 'যার জন্য পরিশোধ' : 'Facilitated for',
      sortable: true,
      accessor: (r) => formatMultiTaxpayerSummary(r.taxpayers, isBn).primaryText || r.ownershipLabel,
      cell: (r) => {
        const summary = formatMultiTaxpayerSummary(r.taxpayers, isBn);
        const showMore = !r.recipientMode && Boolean(summary.moreLabel);
        return (
          <div className="min-w-0 text-base font-normal text-citizen-text break-words">
            <span data-testid={`multi-taxpayer-summary-${r.id}`}>
              {summary.primaryText || r.ownershipLabel}
              {showMore ? (
                <span
                  data-testid={`more-taxpayers-${r.id}`}
                  className="ml-1 inline-flex items-center rounded bg-citizen-surface-subtle px-1.5 py-0.5 text-sm font-normal text-citizen-text"
                  title={isBn ? `মোট ${r.taxpayers.length} জন করদাতা` : `${r.taxpayers.length} taxpayers total`}
                >
                  {summary.moreLabel}
                </span>
              ) : null}
            </span>
          </div>
        );
      },
    },
    {
      key: 'status',
      header: isBn ? 'অবস্থা' : 'Status',
      sortable: true,
      accessor: (r) => r.status,
      cell: (r) => {
        const st = getTxStatusDisplay(r.status, isBn);
        return (
          <div className="flex flex-col items-start gap-1">
            <span
              data-testid={r.recipientMode ? 'recipient-register-payment-status' : `payment-status-${r.id}`}
              className={`inline-flex px-1 py-0.5 rounded border border-citizen-border text-sm font-normal ${
                st.isPending
                  ? 'bg-citizen-status-warning-bg text-citizen-status-warning'
                  : r.status === 'Failed'
                    ? 'bg-citizen-status-error-bg text-citizen-status-error'
                    : 'bg-citizen-status-success-bg text-citizen-status-success'
              }`}
            >
              {st.label}
            </span>
            {r.correctionStatus && (
              <span className="inline-flex px-1 py-0.5 rounded border border-citizen-border text-sm font-normal bg-citizen-status-warning-bg text-citizen-status-warning leading-snug">
                {formatCorrectionStatusBadge(r.correctionStatus, isBn)}
              </span>
            )}
            {r.reportStatusLabel && (
              <span className="inline-flex px-1 py-0.5 rounded border border-citizen-border text-sm font-normal bg-citizen-status-error-bg text-citizen-status-error leading-snug">
                {r.reportStatusLabel}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'allocationAmount',
      header: isBn ? 'পরিমাণ (৳)' : 'Amount (৳)',
      align: 'right',
      sortable: true,
      accessor: (r) => r.allocationAmount,
      cell: (r) => (
        <div className="text-right">
          <div className="font-mono tabular-nums text-base font-normal text-citizen-text">
            ৳ {formatTakaAmount(r.allocationAmount)}
          </div>
          {r.allocationSubtext && <div className="text-sm font-normal text-citizen-muted">{r.allocationSubtext}</div>}
        </div>
      ),
    },
  ];
}
