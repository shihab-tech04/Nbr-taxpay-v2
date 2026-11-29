import React from 'react';
import { useTranslation } from 'react-i18next';
import { Award, Eye, Phone, Tag } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { isCertificateEligibleTransaction } from '../../../shared/certificateUtils';
import type { Beneficiary, BeneficiaryList, PaymentTransaction } from '../../../types/tax';
import type { BeneficiaryTimelineEntry } from '../beneficiaryLogic';

interface BeneficiaryTimelineHeaderProps {
  beneficiary: Beneficiary;
  tagLabel: string;
  lists: readonly BeneficiaryList[];
  totalEntries: number;
  filteredTotalPaid: number;
  allTotalPaid: number;
  hasActiveFilters: boolean;
  latestCompletedEntry: BeneficiaryTimelineEntry | null;
  onViewReceipt: (entry: BeneficiaryTimelineEntry) => void;
  onViewCertificate: (tx: PaymentTransaction) => void;
}

export const BeneficiaryTimelineHeader: React.FC<BeneficiaryTimelineHeaderProps> = ({
  beneficiary,
  tagLabel,
  lists,
  totalEntries,
  filteredTotalPaid,
  allTotalPaid,
  hasActiveFilters,
  latestCompletedEntry,
  onViewReceipt,
  onViewCertificate,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const listName = beneficiary.listId
    ? lists.find((l) => l.id === beneficiary.listId)?.name
    : undefined;
  const displayHeadline = beneficiary.name.trim()
    ? `${beneficiary.name.trim()} · ${tagLabel}`
    : tagLabel;

  return (
    <div
      data-testid="beneficiary-profile-summary"
      className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-3 text-xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="font-bold text-sm text-slate-900 dark:text-white">{displayHeadline}</div>
          <div className="font-mono text-teal-700 dark:text-teal-400">{beneficiary.tin}</div>
          <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
              <Tag size={11} /> {listName || (isBn ? 'তালিকাবিহীন' : 'Unassigned')}
            </span>
            {beneficiary.phone && (
              <span className="inline-flex items-center gap-1 font-mono">
                <Phone size={11} /> {beneficiary.phone}
              </span>
            )}
          </div>
        </div>

        <div className="text-left sm:text-right space-y-0.5 font-mono">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {isBn ? 'সাইন-ইন করদাতার মাধ্যমে পরিশোধিত মোট' : 'Paid by Signed-In Payer'}
          </div>
          <div data-testid="beneficiary-profile-total" className="text-base font-bold text-teal-700 dark:text-teal-300">
            ৳ {allTotalPaid.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {isBn ? `${totalEntries}টি লেনদেন` : `${totalEntries} transaction(s)`}
            {hasActiveFilters ? ` · ${isBn ? 'ফিল্টারকৃত' : 'Filtered'}: ৳ ${filteredTotalPaid.toLocaleString()}` : ''}
          </div>
        </div>
      </div>

      {latestCompletedEntry && (
        <div className="pt-2.5 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-slate-600 dark:text-slate-300 font-mono">
            {isBn ? 'সর্বশেষ সম্পন্ন চালান:' : 'Latest Completed:'} {latestCompletedEntry.transaction.transactionRef}
          </span>
          <div className="flex flex-wrap gap-1.5">
            <AppButton
              actionType="secondary"
              size="small"
              startIcon={<Eye size={13} />}
              onClick={() => onViewReceipt(latestCompletedEntry)}
            >
              {isBn ? 'সর্বশেষ রসিদ' : 'Latest Receipt'}
            </AppButton>
            {isCertificateEligibleTransaction(latestCompletedEntry.transaction) && (
              <AppButton
                actionType="secondary"
                surface="soft"
                size="small"
                startIcon={<Award size={13} />}
                onClick={() => onViewCertificate(latestCompletedEntry.transaction)}
              >
                {isBn ? 'সর্বশেষ সনদ' : 'Latest Certificate'}
              </AppButton>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
