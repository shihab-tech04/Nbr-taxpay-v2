import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pencil } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { maskTinForDisplay } from '../../../design-system/forms';
import { lookupTinIdentity } from '../../../shared/accountSession';
import type { TaxpayerGroupedSummary } from '../allTaxRowLogic';
import { formatSourceHeadSection } from '../../../shared/v11SourceHeads';
import { amountInTakaWords } from '../amountInWords';

interface AllTaxPreviewTableProps {
  groupedBreakdown: readonly TaxpayerGroupedSummary[];
  totalAmount: number;
  onEditTaxpayers: () => void;
  onEditTaxpayerHeads: (tin: string) => void;
}

export const AllTaxPreviewTable: React.FC<AllTaxPreviewTableProps> = ({
  groupedBreakdown,
  totalAmount,
  onEditTaxpayers,
  onEditTaxpayerHeads,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const totalWords = amountInTakaWords(totalAmount, isBn ? 'bn' : 'en');
  const notAvailable = isBn ? 'পাওয়া যায়নি' : 'Not available';

  return (
    <section
      data-testid="alltax-preview-breakdown"
      className="rounded-xl border border-[#dbe3ef] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
    >
      <div className="min-h-[48px] px-4 py-2.5 bg-[#fafbfc] dark:bg-slate-800/70 border-b border-[#e2e7ec] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-bold text-[#17243c] dark:text-white m-0">
          {isBn ? 'পেমেন্টের বিবরণ' : 'Payment details'}
        </h3>
        <AppButton
          actionType="secondary"
          surface="ghost"
          size="medium"
          startIcon={<Pencil size={14} />}
          onClick={onEditTaxpayers}
          sx={{ minHeight: 36, px: 1.5, py: 0.25, color: '#2c5ead' }}
        >
          {isBn ? 'করদাতা সম্পাদনা' : 'Edit taxpayers'}
        </AppButton>
      </div>

      <div className="divide-y divide-[#e4eaf3] dark:divide-slate-800">
        {groupedBreakdown.map((group) => {
          const identity = lookupTinIdentity(group.tin);
          const taxZone = identity?.profile.zone || notAvailable;
          const taxCircle = identity?.profile.circle || notAvailable;
          const classification = identity?.profile.taxpayerType;
          return (
          <div key={group.tin}>
            <div className="px-4 py-2.5 bg-[#f7f9fc] dark:bg-slate-800/50 flex flex-wrap items-center justify-between gap-2 text-sm border-b border-[#ecf0f5] dark:border-slate-800">
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-sm font-bold text-[#17243c] dark:text-white">{group.name}</strong>
                  <span className="font-mono text-[#74839a] dark:text-slate-400">{maskTinForDisplay(group.tin)}</span>
                  {classification && (
                    <span className="px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700 text-sm text-[#32465e] dark:text-slate-200">
                      {classification}
                    </span>
                  )}
                </div>
                <div data-testid={`alltax-preview-jurisdiction-${group.tin}`} className="text-sm text-[#5d6e85] dark:text-slate-400">
                  {isBn ? 'কর অঞ্চল:' : 'Tax Zone:'} <strong className="font-medium text-[#273b50] dark:text-slate-200">{taxZone}</strong>
                  {' · '}
                  {isBn ? 'কর সার্কেল:' : 'Tax Circle:'} <strong className="font-medium text-[#273b50] dark:text-slate-200">{taxCircle}</strong>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono font-bold text-[#2358a5] dark:text-blue-300">৳ {group.subtotal.toLocaleString()}</span>
                <AppButton
                  actionType="secondary"
                  surface="ghost"
                  size="medium"
                  startIcon={<Pencil size={13} />}
                  onClick={() => onEditTaxpayerHeads(group.tin)}
                  sx={{ minHeight: 34, px: 1.25, py: 0.25, color: '#2c5ead' }}
                >
                  {t('edit')}
                </AppButton>
              </div>
            </div>
            <div className="divide-y divide-[#ecf0f5] dark:divide-slate-800">
              {group.items.map((item, idx) => (
                <div key={`${item.headId}-${item.assessmentYear}-${idx}`} className="px-4 py-3 flex items-start justify-between gap-3 text-sm">
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-sm font-semibold text-[#17243c] dark:text-white break-words">
                      <span className="font-mono text-[#506176] dark:text-slate-400 mr-1">{formatSourceHeadSection(item.headCode)}</span>
                      {isBn ? item.headNameBn : item.headNameEn}
                    </div>
                    <div className="text-sm font-mono text-[#68788e] dark:text-slate-400">AY {item.assessmentYear}</div>
                  </div>
                  <span className="font-mono font-bold text-[#1b3550] dark:text-slate-100 shrink-0">
                    ৳ {item.amount.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
          );
        })}
      </div>

      <div className="px-4 sm:px-5 py-3.5 border-t border-[#e2e7ec] dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <strong className="text-sm font-bold text-[#23374d] dark:text-slate-200">
            {isBn ? 'মোট পেমেন্ট' : 'Payment total'}
          </strong>
          <output aria-live="polite" className="text-[23px] font-bold font-mono text-[#1b3550] dark:text-white">
            ৳ {totalAmount.toLocaleString()}
          </output>
        </div>
        {totalWords && (
          <p data-testid="alltax-preview-total-words" className="text-sm text-[#5f6f82] dark:text-slate-300 m-0">
            {totalWords}
          </p>
        )}
      </div>
    </section>
  );
};
