import React from 'react';
import { Eye } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import type { AppColumn } from '../../design-system/tables';
import { formatTakaAmount, getTxStatusDisplay } from './transactionDisplayUtils';
import {
  formatCorrectionStatusBadge,
  formatMultiTaxpayerSummary,
  type UnifiedPaymentRow,
} from './unifiedPaymentTableLogic';

export function buildUnifiedPaymentColumns(params: {
  isBn: boolean;
  t: (key: string) => string;
  onOpenDetails: (row: UnifiedPaymentRow) => void;
}): AppColumn<UnifiedPaymentRow>[] {
  const { isBn, t, onOpenDetails } = params;
  return [
    {
      key: 'reference',
      header: isBn ? 'রেফারেন্স' : 'Reference',
      sortable: true,
      accessor: (r) => r.reference,
      cell: (r) => (
        <div className="min-w-0">
          <div className="font-mono text-base font-normal text-citizen-text break-all flex items-center gap-1.5">
            {r.isUnread && <span className="inline-block w-2 h-2 rounded-full bg-citizen-primary shrink-0" aria-hidden="true" />}
            <span>{r.reference}</span>
          </div>
          <div className="text-sm font-normal text-citizen-muted font-mono break-all">{r.challanSubtitle}</div>
        </div>
      ),
    },
    {
      key: 'facilitatorName',
      header: isBn ? 'যার মাধ্যমে পরিশোধ করা হয়েছে' : 'Facilitated by',
      sortable: true,
      accessor: (r) => r.facilitatorName,
      cell: (r) => {
        const summary = formatMultiTaxpayerSummary(r.taxpayers, isBn);
        const showTarget = !r.recipientMode && (r.ownershipKind === 'facilitated' || r.ownershipKind === 'combined' || summary.extraCount > 0);
        return (
          <div className="min-w-0 space-y-0.5 text-base font-normal">
            <div className="text-citizen-text break-words">
              {r.facilitatorName}
              {r.facilitatorTinMasked ? <span className="ml-1 font-mono text-sm text-citizen-muted break-all">({r.facilitatorTinMasked})</span> : null}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-sm text-citizen-muted">
              <span>{r.ownershipLabel}</span>
              {showTarget && summary.primaryText && (
                <span data-testid={`multi-taxpayer-summary-${r.id}`} className="text-citizen-primary">
                  · {summary.primaryText}
                  {summary.moreLabel ? (
                    <span
                      data-testid={`more-taxpayers-${r.id}`}
                      className="ml-1 inline-flex items-center rounded bg-citizen-surface-subtle px-1.5 py-0.5 text-sm font-normal text-citizen-text"
                      title={isBn ? `মোট ${r.taxpayers.length} জন করদাতা` : `${r.taxpayers.length} taxpayers total`}
                    >
                      {summary.moreLabel}
                    </span>
                  ) : null}
                </span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: 'assessmentYear',
      header: isBn ? 'করবর্ষ' : 'Assessment Year',
      sortable: true,
      accessor: (r) => r.assessmentYear,
      cell: (r) => <span className="font-mono text-base font-normal text-citizen-text break-words">{r.assessmentYear}</span>,
    },
    {
      key: 'taxTypeLabel',
      header: isBn ? 'করের ধরন' : 'Tax Type',
      sortable: true,
      accessor: (r) => `${r.taxTypeLabel} ${r.headDetail}`,
      cell: (r) => (
        <div className="min-w-0">
          <div className="text-base font-normal text-citizen-text break-words">{r.taxTypeLabel}</div>
          <div className="text-sm font-normal text-citizen-muted break-words">{r.headDetail}</div>
        </div>
      ),
    },
    {
      key: 'allocationAmount',
      header: isBn ? 'আপনার বরাদ্দ' : 'Your Allocation',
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
    {
      key: 'createdAt',
      header: isBn ? 'তারিখ ও সময়' : 'Date & Time',
      sortable: true,
      accessor: (r) => r.createdAt,
      cell: (r) => (
        <time dateTime={r.createdAt} className="font-mono text-sm font-normal whitespace-normal text-citizen-muted">
          {r.dateTimeLabel}
        </time>
      ),
    },
    {
      key: 'status',
      header: t('status'),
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
      key: 'actions',
      header: t('actions'),
      align: 'right',
      cell: (r) => (
        <AppButton
          actionType="secondary"
          size="small"
          startIcon={<Eye size={14} />}
          onClick={() => onOpenDetails(r)}
          sx={{ px: 0.5, minWidth: 0, '& .MuiButton-startIcon': { mr: 0.5, ml: 0 } }}
        >
          {isBn ? 'বিস্তারিত' : 'Details'}
        </AppButton>
      ),
    },
  ];
}
