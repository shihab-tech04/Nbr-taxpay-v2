import React from 'react';
import { useTranslation } from 'react-i18next';
import { Eye, Phone, Tag } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import type { Beneficiary, BeneficiaryList } from '../../../types/tax';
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
      className="p-4 rounded-xl bg-citizen-surface-subtle border border-citizen-border space-y-3 text-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="font-normal text-sm text-citizen-text">{displayHeadline}</div>
          <div className="tabular-nums text-citizen-muted">{beneficiary.tin}</div>
          <div className="flex flex-wrap items-center gap-2 pt-0.5 text-sm text-citizen-muted">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-citizen-surface border border-citizen-border">
              <Tag size={11} /> {listName || (isBn ? 'তালিকাবিহীন' : 'Unassigned')}
            </span>
            {beneficiary.phone && (
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Phone size={11} /> {beneficiary.phone}
              </span>
            )}
          </div>
        </div>

        <div className="text-left sm:text-right space-y-0.5 tabular-nums">
          <div className="text-sm text-citizen-muted">
            {isBn ? 'লগইনকৃত করদাতার মাধ্যমে পরিশোধিত মোট' : 'Paid by Logged-In Payer'}
          </div>
          <div data-testid="beneficiary-profile-total" className="text-base font-normal text-citizen-text tabular-nums">
            ৳ {allTotalPaid.toLocaleString()}
          </div>
          <div className="text-sm text-citizen-muted">
            {isBn ? `${totalEntries}টি লেনদেন` : `${totalEntries} transaction(s)`}
            {hasActiveFilters ? ` · ${isBn ? 'ফিল্টারকৃত' : 'Filtered'}: ৳ ${filteredTotalPaid.toLocaleString()}` : ''}
          </div>
        </div>
      </div>

      {latestCompletedEntry && (
        <div className="pt-2.5 border-t border-citizen-border flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm text-citizen-muted tabular-nums">
            {isBn ? 'সর্বশেষ সম্পন্ন চালান:' : 'Latest Completed:'} {latestCompletedEntry.transaction.transactionRef}
          </span>
          <div className="flex flex-wrap gap-1.5">
            <AppButton
              actionType="secondary"
              size="small"
              startIcon={<Eye size={13} />}
              onClick={() => onViewReceipt(latestCompletedEntry)}
            >
              {isBn ? 'সর্বশেষ বিস্তারিত' : 'Latest details'}
            </AppButton>
          </div>
        </div>
      )}
    </div>
  );
};
