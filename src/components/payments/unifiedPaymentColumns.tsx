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
          <div className={`font-mono text-sm break-all ${r.isUnread ? 'font-bold text-slate-950 dark:text-white' : 'font-semibold text-slate-900 dark:text-white'}`}>
            {r.reference}
          </div>
          <div className="text-sm text-slate-500 dark:text-slate-400 font-mono break-all">{r.challanSubtitle}</div>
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
          <div className="min-w-0 space-y-0.5 text-sm">
            <div className={r.isUnread ? 'font-bold text-slate-950 dark:text-white' : 'font-medium text-slate-900 dark:text-white'}>
              {r.facilitatorName}
              {r.facilitatorTinMasked ? <span className="ml-1 font-mono text-slate-500 dark:text-slate-400 font-normal">({r.facilitatorTinMasked})</span> : null}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300">
              <span>{r.ownershipLabel}</span>
              {showTarget && summary.primaryText && (
                <span data-testid={`multi-taxpayer-summary-${r.id}`} className="text-citizen-primary">
                  · {summary.primaryText}
                  {summary.moreLabel ? (
                    <span
                      data-testid={`more-taxpayers-${r.id}`}
                      className="ml-1 inline-flex items-center rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-semibold text-slate-800 dark:text-slate-200"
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
      cell: (r) => <span className={`font-mono text-sm ${r.isUnread ? 'font-bold text-slate-950 dark:text-white' : ''}`}>{r.assessmentYear}</span>,
    },
    {
      key: 'taxTypeLabel',
      header: isBn ? 'করের ধরন' : 'Tax Type',
      sortable: true,
      accessor: (r) => `${r.taxTypeLabel} ${r.headDetail}`,
      cell: (r) => (
        <div className="min-w-0 text-sm">
          <div className={r.isUnread ? 'font-bold text-slate-950 dark:text-white' : 'font-medium text-slate-900 dark:text-white'}>{r.taxTypeLabel}</div>
          <div className="text-sm text-slate-600 dark:text-slate-300">{r.headDetail}</div>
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
          <div className={`font-mono text-sm ${r.isUnread ? 'font-bold text-citizen-primary-dark' : 'font-semibold text-citizen-primary'}`}>
            ৳ {formatTakaAmount(r.allocationAmount)}
          </div>
          {r.allocationSubtext && <div className="text-sm text-slate-500 dark:text-slate-400">{r.allocationSubtext}</div>}
        </div>
      ),
    },
    {
      key: 'createdAt',
      header: isBn ? 'তারিখ ও সময়' : 'Date & Time',
      sortable: true,
      accessor: (r) => r.createdAt,
      cell: (r) => (
        <time dateTime={r.createdAt} className={`font-mono text-sm whitespace-normal ${r.isUnread ? 'font-bold text-slate-950 dark:text-white' : 'text-slate-700 dark:text-slate-300'}`}>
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
              className={`inline-flex px-2.5 py-0.5 rounded-full border text-sm font-medium whitespace-nowrap ${
                st.isPending
                  ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                  : r.status === 'Failed'
                    ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                    : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
              }`}
            >
              {st.label}
            </span>
            {r.correctionStatus && (
              <span className="inline-flex px-2 py-0.5 rounded-full border text-sm font-medium bg-indigo-50 text-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-200 border-indigo-200 dark:border-indigo-800 leading-snug">
                {formatCorrectionStatusBadge(r.correctionStatus, isBn)}
              </span>
            )}
            {r.reportStatusLabel && (
              <span className="inline-flex px-2 py-0.5 rounded-full border text-sm font-medium bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-200 border-rose-200 dark:border-rose-800 leading-snug">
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
        <AppButton actionType="secondary" size="small" startIcon={<Eye size={14} />} onClick={() => onOpenDetails(r)} sx={{ px: 1.25, minWidth: 0, whiteSpace: 'nowrap' }}>
          {isBn ? 'বিস্তারিত' : 'Details'}
        </AppButton>
      ),
    },
  ];
}
