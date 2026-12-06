import React from 'react';
import { useTranslation } from 'react-i18next';
import { AppDateRangeFilter, AppSelectField } from '../../design-system/forms';
import type { HistoryFilterState } from './paymentFilterLogic';

export interface PaymentFilterOption {
  value: string;
  label: string;
}

interface PaymentFiltersAdvancedPanelProps {
  filters: HistoryFilterState;
  taxHeadOptions: readonly PaymentFilterOption[];
  ayOptions: readonly PaymentFilterOption[];
  beneficiaryOptions: readonly PaymentFilterOption[];
  relationshipTagOptions: readonly PaymentFilterOption[];
  isReceivedTab: boolean;
  onChange: (patch: Partial<HistoryFilterState>) => void;
}

export const PaymentFiltersAdvancedPanel: React.FC<PaymentFiltersAdvancedPanelProps> = ({
  filters,
  taxHeadOptions,
  ayOptions,
  beneficiaryOptions,
  relationshipTagOptions,
  isReceivedTab,
  onChange,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';

  return (
    <div id="history-filters-panel" data-testid="history-filters-panel" className="space-y-4 pt-3 border-t border-citizen-border">
      <div className={`grid grid-cols-1 sm:grid-cols-2 ${isReceivedTab ? 'lg:grid-cols-4' : 'lg:grid-cols-5'} gap-3`}>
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
          label={isReceivedTab ? (isBn ? 'যার মাধ্যমে পরিশোধ করা হয়েছে' : 'Facilitated by') : (isBn ? 'প্রাপক / বেনিফিশিয়ারি' : 'Beneficiary / Party')}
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
        {!isReceivedTab && (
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
        )}
      </div>

      <div className="pt-1 border-t border-citizen-border">
        <AppDateRangeFilter
          value={filters.dateRange}
          onChange={(dateRange) => onChange({ dateRange })}
        />
      </div>
    </div>
  );
};
