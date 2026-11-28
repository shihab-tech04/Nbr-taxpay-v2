import React from 'react';
import { useTranslation } from 'react-i18next';
import { RotateCcw } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { AppDateRangeFilter, AppSelectField, type DateRangeFilterValue } from '../../../design-system/forms';
import type { TimelineHeadOption } from '../beneficiaryLogic';

export type TimelineTagOption = string | { value: string; label: string };

interface BeneficiaryTimelineFiltersProps {
  tagFilter: string;
  headFilter: string;
  ayFilter: string;
  dateRange: DateRangeFilterValue;
  tagOptions: readonly TimelineTagOption[];
  headOptions: readonly TimelineHeadOption[];
  ayOptions: readonly string[];
  hasActiveFilters: boolean;
  onChangeTag: (val: string) => void;
  onChangeHead: (val: string) => void;
  onChangeAy: (val: string) => void;
  onChangeDateRange: (val: DateRangeFilterValue) => void;
  onResetFilters: () => void;
}

export const BeneficiaryTimelineFilters: React.FC<BeneficiaryTimelineFiltersProps> = ({
  tagFilter,
  headFilter,
  ayFilter,
  dateRange,
  tagOptions,
  headOptions,
  ayOptions,
  hasActiveFilters,
  onChangeTag,
  onChangeHead,
  onChangeAy,
  onChangeDateRange,
  onResetFilters,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';

  return (
    <div className="space-y-3" data-testid="beneficiary-timeline-filters">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <AppSelectField
          label={isBn ? 'ট্যাগ / সম্পর্ক' : 'Tag / Relationship'}
          value={tagFilter}
          onChange={(e) => onChangeTag(e.target.value)}
          options={[
            { value: 'all', label: isBn ? 'সব ট্যাগ' : 'All Tags' },
            ...tagOptions.map((tag) => (typeof tag === 'string' ? { value: tag, label: tag } : tag)),
          ]}
        />
        <AppSelectField
          label={t('taxHead')}
          value={headFilter}
          onChange={(e) => onChangeHead(e.target.value)}
          options={[
            { value: 'all', label: isBn ? 'সব কর খাত' : 'All Tax Heads' },
            ...headOptions.map((h) => ({ value: h.code, label: isBn ? h.labelBn : h.labelEn })),
          ]}
        />
        <AppSelectField
          label={t('assessmentYear')}
          value={ayFilter}
          onChange={(e) => onChangeAy(e.target.value)}
          options={[
            { value: 'all', label: isBn ? 'সব কর বর্ষ' : 'All Assessment Years' },
            ...ayOptions.map((ay) => ({ value: ay, label: ay })),
          ]}
        />
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex-1 min-w-[240px]">
          <AppDateRangeFilter value={dateRange} onChange={onChangeDateRange} />
        </div>
        {hasActiveFilters && (
          <AppButton
            actionType="secondary"
            surface="outlined"
            size="small"
            startIcon={<RotateCcw size={13} />}
            onClick={onResetFilters}
            data-testid="beneficiary-timeline-reset-filters"
          >
            {isBn ? 'ফিল্টার রিসেট' : 'Reset Filters'}
          </AppButton>
        )}
      </div>
    </div>
  );
};
