import React from 'react';
import { useTranslation } from 'react-i18next';
import { Download, RotateCcw } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppSearchField, AppSelectField } from '../../design-system/forms';
import type { TaxHeadCategory } from '../../types/tax';
import { getDraftCategoryLabel } from './draftsFilterLogic';

interface DraftsToolbarProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  search: string;
  yearFilter: string;
  serviceFilter: string;
  availableYears: readonly string[];
  availableServices: readonly TaxHeadCategory[];
  totalRows: number;
  filteredCount: number;
  onChangeSearch: (next: string) => void;
  onChangeYear: (next: string) => void;
  onChangeService: (next: string) => void;
  onResetFilters: () => void;
  onExportCsv: () => void;
}

export const DraftsToolbar: React.FC<DraftsToolbarProps> = ({
  title,
  subtitle,
  search,
  yearFilter,
  serviceFilter,
  availableYears,
  availableServices,
  filteredCount,
  onChangeSearch,
  onChangeYear,
  onChangeService,
  onResetFilters,
  onExportCsv,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const hasActiveFilters = Boolean(search.trim()) || yearFilter !== 'all' || serviceFilter !== 'all';

  return (
    <div
      data-testid="drafts-toolbar"
      className="border-b border-citizen-border bg-citizen-surface px-4 py-3.5 space-y-3"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 space-y-0.5">
          <h2 className="text-base font-semibold text-citizen-text m-0">{title}</h2>
          {subtitle && <p className="text-sm font-normal text-citizen-muted m-0">{subtitle}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:justify-end min-w-0">
          <div className="w-full sm:w-56">
            <AppSearchField
              label={isBn ? 'সংরক্ষিত খসড়া খুঁজুন' : 'Search saved drafts'}
              placeholder={isBn ? 'শিরোনাম, খাত বা টিআইএন' : 'Title, head, or TIN'}
              value={search}
              onChange={(e) => onChangeSearch(e.target.value)}
              onClear={() => onChangeSearch('')}
              clearAriaLabel={t('clearSearch')}
              data-testid="drafts-search-input"
            />
          </div>
          <div className="w-full sm:w-44">
            <AppSelectField
              label={t('assessmentYear')}
              value={yearFilter}
              onChange={(e) => onChangeYear(e.target.value)}
              data-testid="drafts-year-filter"
              options={[
                { value: 'all', label: isBn ? 'সব করবর্ষ' : 'All assessment years' },
                ...availableYears.map((ay) => ({ value: ay, label: ay })),
              ]}
            />
          </div>
          <div className="w-full sm:w-44">
            <AppSelectField
              label={isBn ? 'সেবা' : 'Service'}
              value={serviceFilter}
              onChange={(e) => onChangeService(e.target.value)}
              data-testid="drafts-service-filter"
              options={[
                { value: 'all', label: isBn ? 'সব সেবা' : 'All services' },
                ...availableServices.map((svc) => ({ value: svc, label: getDraftCategoryLabel(svc, isBn) })),
              ]}
            />
          </div>
          {hasActiveFilters && (
            <AppButton
              actionType="secondary"
              surface="ghost"
              size="small"
              data-testid="drafts-clear-filters-btn"
              startIcon={<RotateCcw size={13} />}
              onClick={onResetFilters}
            >
              {isBn ? 'সব মুছুন' : 'Clear all'}
            </AppButton>
          )}
          <AppButton
            actionType="secondary"
            surface="outlined"
            size="small"
            data-testid="drafts-export-csv-btn"
            disabled={filteredCount === 0}
            startIcon={<Download size={15} />}
            onClick={onExportCsv}
          >
            {isBn ? 'খসড়া CSV ডাউনলোড' : 'Download drafts CSV'}
          </AppButton>
        </div>
      </div>
    </div>
  );
};
