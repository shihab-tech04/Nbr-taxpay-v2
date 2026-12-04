import React from 'react';
import { useTranslation } from 'react-i18next';
import { Eye } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { formatTakaAmount, getTxStatusDisplay } from './transactionDisplayUtils';
import {
  formatCorrectionStatusBadge,
  formatMultiTaxpayerSummary,
  type UnifiedPaymentRow,
} from './unifiedPaymentTableLogic';

interface UnifiedPaymentMobileCardProps {
  row: UnifiedPaymentRow;
  onOpenDetails: (row: UnifiedPaymentRow) => void;
}

export const UnifiedPaymentMobileCard: React.FC<UnifiedPaymentMobileCardProps> = ({
  row,
  onOpenDetails,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const st = getTxStatusDisplay(row.status, isBn);
  const summary = formatMultiTaxpayerSummary(row.taxpayers, isBn);
  const showTarget = !row.recipientMode && (row.ownershipKind === 'facilitated' || row.ownershipKind === 'combined' || summary.extraCount > 0);

  return (
    <div
      data-unread={row.isUnread ? 'true' : 'false'}
      className={`p-4 rounded-2xl border space-y-2.5 text-sm ${
        row.isUnread
          ? 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-300 dark:border-blue-800 font-semibold'
          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="font-bold font-mono text-slate-950 dark:text-white break-all">{row.reference}</div>
          <div className="text-sm text-slate-500 dark:text-slate-400 font-mono break-all">{row.challanSubtitle}</div>
        </div>
        <strong className="font-mono text-sm text-[#2c5ead] dark:text-blue-400 shrink-0">
          ৳ {formatTakaAmount(row.allocationAmount)}
        </strong>
      </div>

      <div className="grid grid-cols-2 gap-2 text-sm pt-2 border-t border-slate-100 dark:border-slate-800">
        <div>
          <span className="text-slate-500 dark:text-slate-400 block">
            {isBn ? 'যার মাধ্যমে পরিশোধ করা হয়েছে' : 'Facilitated by'}
          </span>
          <div>
            {row.facilitatorName}
            {row.facilitatorTinMasked ? ` (${row.facilitatorTinMasked})` : ''}
          </div>
          {showTarget && summary.primaryText && (
            <div className="text-sm text-[#2c5ead] dark:text-blue-300">
              {summary.primaryText}
              {summary.moreLabel && (
                <span className="ml-1 font-semibold">{summary.moreLabel}</span>
              )}
            </div>
          )}
        </div>
        <div>
          <span className="text-slate-500 dark:text-slate-400 block">{isBn ? 'করবর্ষ' : 'Assessment Year'}</span>
          <span className="font-mono">{row.assessmentYear}</span>
        </div>
        <div>
          <span className="text-slate-500 dark:text-slate-400 block">{isBn ? 'করের ধরন' : 'Tax Type'}</span>
          <span>{row.taxTypeLabel}</span>
        </div>
        <div>
          <span className="text-slate-500 dark:text-slate-400 block">{isBn ? 'তারিখ ও সময়' : 'Date & Time'}</span>
          <time dateTime={row.createdAt} className="font-mono">{row.dateTimeLabel}</time>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap gap-1.5">
          <span
            className={`px-2 py-0.5 rounded-full border text-sm font-medium ${
              st.isPending
                ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
                : row.status === 'Failed'
                  ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
            }`}
          >
            {st.label}
          </span>
          {row.correctionStatus && (
            <span className="px-2 py-0.5 rounded-full border text-sm font-medium bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-200 dark:border-indigo-800">
              {formatCorrectionStatusBadge(row.correctionStatus, isBn)}
            </span>
          )}
          {row.reportStatusLabel && (
            <span className="px-2 py-0.5 rounded-full border text-sm font-medium bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-200 dark:border-rose-800">
              {row.reportStatusLabel}
            </span>
          )}
        </div>
        <AppButton actionType="secondary" size="small" startIcon={<Eye size={14} />} onClick={() => onOpenDetails(row)}>
          {isBn ? 'বিস্তারিত' : 'Details'}
        </AppButton>
      </div>
    </div>
  );
};
