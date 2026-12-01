import React from 'react';
import { useTranslation } from 'react-i18next';
import { Download, RotateCcw } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppDateRangeFilter, AppSelectField } from '../../design-system/forms';
import { hasActiveHistoryFilters, type HistoryFilterState } from './historyExport';

interface FilterOption {
  value: string;
  label: string;
}

interface HistoryFiltersBarProps {
  filters: HistoryFilterState;
  taxHeadOptions: readonly FilterOption[];
  ayOptions: readonly FilterOption[];
  beneficiaryOptions: readonly FilterOption[];
  relationshipTagOptions: readonly FilterOption[];
  filteredCount: number;
  isReceivedTab: boolean;
  onChange: (patch: Partial<HistoryFilterState>) => void;
  onReset: () => void;
  onExportCsv: () => void;
}

export const HistoryFiltersBar: React.FC<HistoryFiltersBarProps> = ({
  filters,
  taxHeadOptions,
  ayOptions,
  beneficiaryOptions,
  relationshipTagOptions,
  filteredCount,
  isReceivedTab,
  onChange,
  onReset,
  onExportCsv,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const active = hasActiveHistoryFilters(filters);

  return (
    <div data-testid="history-filters-bar" className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <AppSelectField
          label={isBn ? 'কর খাত' : 'Tax Head'}
          value={filters.taxHead}
          data-testid="history-filter-taxhead"
          onChange={(e) => onChange({ taxHead: String(e.target.value) })}
          options={[
            { value: 'all', label: isBn ? 'সকল কর খাত' : 'All Tax Heads' },
            ...taxHeadOptions,
          ]}
        />
        <AppSelectField
          label={t('assessmentYear')}
          value={filters.assessmentYear}
          data-testid="history-filter-ay"
          onChange={(e) => onChange({ assessmentYear: String(e.target.value) })}
          options={[
            { value: 'all', label: isBn ? 'সকল কর বর্ষ' : 'All Assessment Years' },
            ...ayOptions,
          ]}
        />
        <AppSelectField
          label={isReceivedTab ? (isBn ? 'সহায়তাকারীর নাম' : 'Facilitator Name') : (isBn ? 'প্রাপক / বেনিফিশিয়ারি' : 'Beneficiary / Party')}
          value={filters.beneficiaryTin}
          data-testid="history-filter-beneficiary"
          onChange={(e) => onChange({ beneficiaryTin: String(e.target.value) })}
          options={[
            { value: 'all', label: isReceivedTab ? (isBn ? 'সকল সহায়তাকারী' : 'All Facilitators') : (isBn ? 'সকল পক্ষ' : 'All Parties') },
            ...(!isReceivedTab ? [{ value: '__self__', label: isBn ? 'শুধু নিজস্ব (কোনো প্রাপক নয়)' : 'Self Only (No Beneficiary)' }] : []),
            ...beneficiaryOptions,
          ]}
        />
        <AppSelectField
          label={isBn ? 'সম্পর্ক / ট্যাগ' : 'Relationship / Tag'}
          value={filters.relationshipTag}
          data-testid="history-filter-tag"
          onChange={(e) => onChange({ relationshipTag: String(e.target.value) })}
          options={[
            { value: 'all', label: isBn ? 'সকল সম্পর্ক / ট্যাগ' : 'All Relationships / Tags' },
            ...relationshipTagOptions,
          ]}
        />
        <AppSelectField
          label={t('status')}
          value={filters.status}
          data-testid="history-filter-status"
          onChange={(e) => onChange({ status: String(e.target.value) })}
          options={[
            { value: 'all', label: isBn ? 'সকল অবস্থা' : 'All Statuses' },
            { value: 'Completed', label: isBn ? 'সম্পন্ন (Completed)' : 'Completed' },
            { value: 'Pending', label: isBn ? 'অপেক্ষমাণ (Pending)' : 'Pending' },
          ]}
        />
      </div>

      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 pt-1 border-t border-slate-100 dark:border-slate-800">
        <div className="flex-1 min-w-0">
          <AppDateRangeFilter
            value={filters.dateRange}
            onChange={(dateRange) => onChange({ dateRange })}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {active && (
            <AppButton
              actionType="secondary"
              surface="ghost"
              size="small"
              data-testid="history-reset-filters-btn"
              startIcon={<RotateCcw size={14} />}
              onClick={onReset}
            >
              {isBn ? 'ফিল্টার রিসেট' : 'Reset Filters'}
            </AppButton>
          )}
          <AppButton
            actionType="primary"
            size="small"
            data-testid="history-export-btn"
            disabled={filteredCount === 0}
            startIcon={<Download size={14} />}
            onClick={onExportCsv}
          >
            {isBn ? `CSV ডাউনলোড (${filteredCount})` : `Export CSV (${filteredCount})`}
          </AppButton>
        </div>
      </div>
    </div>
  );
};
