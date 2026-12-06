import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronUp, Download, Filter, RotateCcw } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppSearchField } from '../../design-system/forms';
import { PaymentFiltersAdvancedPanel, type PaymentFilterOption } from './PaymentFiltersAdvancedPanel';
import { countActiveAdvancedFilters, hasActiveHistoryFilters, type HistoryFilterState } from './paymentFilterLogic';

export type { PaymentFilterOption };

export interface PaymentFiltersBarProps {
  filters: HistoryFilterState;
  taxHeadOptions: readonly PaymentFilterOption[];
  ayOptions: readonly PaymentFilterOption[];
  beneficiaryOptions: readonly PaymentFilterOption[];
  relationshipTagOptions: readonly PaymentFilterOption[];
  filteredCount: number;
  isReceivedTab: boolean;
  showInlineSearch?: boolean;
  defaultExpanded?: boolean;
  embedded?: boolean;
  title?: React.ReactNode;
  titleHeadingLevel?: 'h2' | 'h3';
  subtitle?: React.ReactNode;
  topBarActions?: React.ReactNode;
  tabsRow?: React.ReactNode;
  extraFilters?: React.ReactNode;
  hasExtraFiltersActive?: boolean;
  onChange: (patch: Partial<HistoryFilterState>) => void;
  onReset: () => void;
  onExportCsv: () => void;
}

export const PaymentFiltersBar: React.FC<PaymentFiltersBarProps> = ({
  filters,
  taxHeadOptions,
  ayOptions,
  beneficiaryOptions,
  relationshipTagOptions,
  filteredCount,
  isReceivedTab,
  showInlineSearch = false,
  defaultExpanded = false,
  embedded = false,
  title,
  titleHeadingLevel = 'h2',
  subtitle,
  topBarActions,
  tabsRow,
  extraFilters,
  hasExtraFiltersActive = false,
  onChange,
  onReset,
  onExportCsv,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const [expanded, setExpanded] = useState(defaultExpanded);
  const active = hasActiveHistoryFilters(filters) || hasExtraFiltersActive;
  const advancedCount = countActiveAdvancedFilters(filters, isReceivedTab);
  const HeadingTag = titleHeadingLevel;

  const controls = (
    <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 lg:justify-end shrink-0">
      {showInlineSearch && (
        <div className="w-full sm:w-48 xl:w-56">
          <AppSearchField
            label={t('searchHistoryLabel')}
            value={filters.search}
            onChange={(e) => onChange({ search: e.target.value })}
            onClear={() => onChange({ search: '' })}
            placeholder={t('searchHistoryPlaceholder')}
            clearAriaLabel={t('clearSearch')}
          />
        </div>
      )}
      {extraFilters}
      <AppButton
        actionType="secondary"
        surface="outlined"
        size="small"
        data-testid="toggle-filters-btn"
        aria-expanded={expanded}
        aria-controls="history-filters-panel"
        startIcon={<Filter size={14} />}
        endIcon={expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        onClick={() => setExpanded((prev) => !prev)}
      >
        {isBn ? `ফিল্টার${advancedCount > 0 ? ` (${advancedCount})` : ''}` : `Filters${advancedCount > 0 ? ` (${advancedCount})` : ''}`}
      </AppButton>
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
  );

  return (
    <div
      data-testid="history-filters-bar"
      className={
        embedded
          ? 'border-b border-citizen-border bg-citizen-surface px-4 py-3.5 space-y-3'
          : 'bg-citizen-surface rounded-2xl border border-citizen-border p-4 space-y-4'
      }
    >
      {title || subtitle ? (
        <div
          data-testid="history-toolbar-primary-row"
          className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
        >
          <div className="min-w-0 space-y-0.5">
            {title && <HeadingTag className="text-base font-semibold text-citizen-text m-0">{title}</HeadingTag>}
            {subtitle && <div className="text-sm font-normal text-citizen-muted">{subtitle}</div>}
          </div>
          {controls}
        </div>
      ) : (
        controls
      )}

      {(tabsRow || topBarActions) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2.5 border-t border-citizen-border">
          <div className="min-w-0">{tabsRow}</div>
          {topBarActions && (
            <div className="flex flex-wrap items-center gap-2 sm:justify-end">
              {topBarActions}
            </div>
          )}
        </div>
      )}

      {expanded && (
        <PaymentFiltersAdvancedPanel
          filters={filters}
          taxHeadOptions={taxHeadOptions}
          ayOptions={ayOptions}
          beneficiaryOptions={beneficiaryOptions}
          relationshipTagOptions={relationshipTagOptions}
          isReceivedTab={isReceivedTab}
          onChange={onChange}
        />
      )}
    </div>
  );
};
