import React from 'react';
import { Download, Filter, X } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppDateField } from '../../design-system/dates';
import { AppSearchField, AppSelectField } from '../../design-system/forms';
import type { Language } from '../../types/tax';
import {
  EXTERNAL_LEDGER_SOURCE_LABELS,
  FINANCIAL_LEDGER_FILTERS,
  formatMinorBdt,
  LEDGER_CATEGORIES,
  type FinancialLedgerFilter,
  type LedgerEventCategory,
} from './historyLedgerTypes';

interface HistoryLedgerToolbarProps {
  language: Language;
  visibleCount: number;
  totalCount: number;
  search: string;
  onSearchChange: (value: string) => void;
  category: LedgerEventCategory;
  onCategoryChange: (next: LedgerEventCategory) => void;
  financialPresentation?: boolean;
  financialFilter?: FinancialLedgerFilter;
  onFinancialFilterChange?: (next: FinancialLedgerFilter) => void;
  filtersExpanded: boolean;
  onToggleFilters: () => void;
  currentYear: string;
  allYears: readonly string[];
  onYearChange: (year: string) => void;
  sourceFilter: string;
  onSourceFilterChange: (source: string) => void;
  allTaxTypes?: readonly string[];
  taxTypeFilter?: string;
  onTaxTypeChange?: (value: string) => void;
  allHeads?: readonly string[];
  headFilter?: string;
  onHeadChange?: (value: string) => void;
  fromDate?: string;
  onFromDateChange?: (value: string) => void;
  toDate?: string;
  onToDateChange?: (value: string) => void;
  showExternalSources: boolean;
  balanceMinor: number | null;
  showRecordedScenarioBalance: boolean;
  simulationPresentation?: boolean;
  onExportCsv?: () => void;
}

export const HistoryLedgerToolbar: React.FC<HistoryLedgerToolbarProps> = ({
  language, visibleCount, totalCount, search, onSearchChange, category, onCategoryChange,
  financialPresentation = false, financialFilter = 'all', onFinancialFilterChange,
  filtersExpanded, onToggleFilters, currentYear, allYears, onYearChange, sourceFilter, onSourceFilterChange,
  allTaxTypes = [], taxTypeFilter = 'all', onTaxTypeChange, allHeads = [], headFilter = 'all', onHeadChange,
  fromDate = '', onFromDateChange, toDate = '', onToDateChange,
  showExternalSources, balanceMinor, showRecordedScenarioBalance, simulationPresentation = false, onExportCsv,
}) => {
  const bn = language === 'bn';
  const t = (en: string, b: string) => (bn ? b : en);
  const finItem = FINANCIAL_LEDGER_FILTERS.find((c) => c.key === financialFilter);
  const catItem = LEDGER_CATEGORIES.find((c) => c.key === category);

  const activeChips: { key: string; label: string; onRemove: () => void }[] = [
    ...(search.trim() ? [{ key: 'search', label: `${t('Search: ', 'অনুসন্ধান: ')}${search.trim()}`, onRemove: () => onSearchChange('') }] : []),
    ...(financialPresentation && onFinancialFilterChange && financialFilter !== 'all'
      ? [{ key: 'fin', label: bn ? (finItem?.bn ?? financialFilter) : (finItem?.en ?? financialFilter), onRemove: () => onFinancialFilterChange('all') }]
      : !financialPresentation && category !== 'all'
        ? [{ key: 'cat', label: bn ? (catItem?.bn ?? category) : (catItem?.en ?? category), onRemove: () => onCategoryChange('all') }]
        : []),
    ...(currentYear !== 'all' ? [{ key: 'year', label: currentYear, onRemove: () => onYearChange('all') }] : []),
    ...(showExternalSources && !simulationPresentation && sourceFilter !== 'all'
      ? [{ key: 'src', label: sourceFilter === 'SOHOJKOR' ? 'Sohojkor' : (EXTERNAL_LEDGER_SOURCE_LABELS[sourceFilter] ?? sourceFilter), onRemove: () => onSourceFilterChange('all') }]
      : []),
    ...(onTaxTypeChange && taxTypeFilter !== 'all' ? [{ key: 'type', label: taxTypeFilter, onRemove: () => onTaxTypeChange('all') }] : []),
    ...(onHeadChange && headFilter !== 'all' ? [{ key: 'head', label: headFilter, onRemove: () => onHeadChange('all') }] : []),
    ...(onFromDateChange && fromDate ? [{ key: 'from', label: `${t('From: ', 'শুরু: ')}${fromDate}`, onRemove: () => onFromDateChange('') }] : []),
    ...(onToDateChange && toDate ? [{ key: 'to', label: `${t('To: ', 'শেষ: ')}${toDate}`, onRemove: () => onToDateChange('') }] : []),
  ];

  const handleClearAll = () => {
    onCategoryChange('all');
    onFinancialFilterChange?.('all');
    onSourceFilterChange('all');
    onTaxTypeChange?.('all');
    onHeadChange?.('all');
    onFromDateChange?.('');
    onToDateChange?.('');
    onSearchChange('');
    onYearChange('all');
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            {simulationPresentation ? t('Simulated ledger scenario', 'সিমুলেটেড লেজার দৃশ্যপট') : t('Recorded ledger activity', 'নথিভুক্ত লেজার কার্যক্রম')}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {t('A payment record alone does not confirm a tax credit.', 'শুধু পেমেন্ট রেকর্ড থাকলেই কর ক্রেডিট নিশ্চিত হয় না।')}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-right">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {simulationPresentation ? t('Simulated balance for selected year', 'নির্বাচিত করবর্ষের সিমুলেটেড ব্যালেন্স')
              : showRecordedScenarioBalance ? t('Calculated balance for selected year', 'নির্বাচিত করবর্ষের হিসাবকৃত ব্যালেন্স')
                : t('Balance after eligible entries', 'যোগ্য এন্ট্রির পর ব্যালেন্স')}
          </p>
          <p className="mt-0.5 text-lg font-bold tabular-nums text-slate-900 dark:text-white">
            {balanceMinor === null ? t('Not verified', 'যাচাই হয়নি') : formatMinorBdt(balanceMinor, language)}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">{visibleCount} {t('events', 'ঘটনা')}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {financialPresentation && financialFilter !== 'payments' ? t('Financial tax ledger', 'আর্থিক কর লেজার') : t('Tax event register', 'কর ঘটনার তালিকা')}
            </h2>
            <p className="text-xs text-slate-500" role="status" aria-live="polite">
              {visibleCount}{totalCount !== visibleCount ? ` / ${totalCount}` : ''} {t('records', 'রেকর্ড')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-full sm:w-64">
              <AppSearchField label={t('Search ledger events', 'লেজারের ঘটনা খুঁজুন')} placeholder={t('Event or reference', 'ঘটনা বা রেফারেন্স')} value={search} onChange={(e) => onSearchChange(e.target.value)} onClear={() => onSearchChange('')} clearAriaLabel={t('Clear search', 'অনুসন্ধান মুছুন')} />
            </div>
            <AppButton actionType="secondary" surface="outlined" size="small" startIcon={<Filter size={15} />} aria-expanded={filtersExpanded} onClick={onToggleFilters}>
              {t('Filter', 'ফিল্টার')}
            </AppButton>
            {onExportCsv && (
              <AppButton actionType="secondary" surface="soft" size="small" startIcon={<Download size={15} />} disabled={visibleCount === 0} onClick={onExportCsv}>
                {t('Export ledger', 'লেজার রপ্তানি')}
              </AppButton>
            )}
          </div>
        </div>

        <nav className="flex max-w-full flex-wrap gap-2" aria-label={t('Ledger categories', 'লেজারের শ্রেণি')}>
          {financialPresentation && onFinancialFilterChange
            ? FINANCIAL_LEDGER_FILTERS.map((item) => (
                <AppButton key={item.key} data-testid={`ledger-filter-${item.key}`} {...(financialFilter === item.key ? { actionType: 'primary' as const } : { actionType: 'secondary' as const, surface: 'outlined' as const })} size="small" aria-pressed={financialFilter === item.key} onClick={() => onFinancialFilterChange(item.key)}>
                  {bn ? item.bn : item.en}
                </AppButton>
              ))
            : LEDGER_CATEGORIES.map((item) => (
                <AppButton key={item.key} data-testid={`ledger-category-${item.key}`} {...(category === item.key ? { actionType: 'primary' as const } : { actionType: 'secondary' as const, surface: 'outlined' as const })} size="small" aria-pressed={category === item.key} onClick={() => onCategoryChange(item.key)}>
                  {bn ? item.bn : item.en}
                </AppButton>
              ))}
        </nav>

        {filtersExpanded && (
          <div className="grid grid-cols-1 gap-3 border-t border-slate-200 dark:border-slate-800 pt-3 sm:grid-cols-2 lg:grid-cols-3">
            <AppSelectField label={t('Assessment year', 'করবর্ষ')} aria-label={t('Filter ledger by year', 'করবর্ষ অনুযায়ী লেজার')} value={currentYear} onChange={(e) => onYearChange(e.target.value)} options={[{ value: 'all', label: t('All years', 'সব করবর্ষ') }, ...allYears.map((y) => ({ value: y, label: y }))]} />
            {onTaxTypeChange && (
              <AppSelectField label={t('Tax type', 'করের ধরন')} aria-label={t('Filter ledger by tax type', 'করের ধরন অনুযায়ী লেজার')} value={taxTypeFilter} onChange={(e) => onTaxTypeChange(e.target.value)} options={[{ value: 'all', label: t('All tax types', 'সব করের ধরন') }, ...allTaxTypes.map((tp) => ({ value: tp, label: tp }))]} />
            )}
            {onHeadChange && (
              <AppSelectField label={t('Tax head', 'কর খাত')} aria-label={t('Filter ledger by tax head', 'কর খাত অনুযায়ী লেজার')} value={headFilter} onChange={(e) => onHeadChange(e.target.value)} options={[{ value: 'all', label: t('All tax heads', 'সব কর খাত') }, ...allHeads.map((hd) => ({ value: hd, label: hd }))]} />
            )}
            {showExternalSources && !simulationPresentation && (
              <AppSelectField label={t('Payment source', 'পেমেন্টের উৎস')} aria-label={t('Filter ledger by payment source', 'পেমেন্টের উৎস অনুযায়ী লেজার')} value={sourceFilter} onChange={(e) => onSourceFilterChange(e.target.value)} options={[{ value: 'all', label: t('All sources', 'সব উৎস') }, { value: 'SOHOJKOR', label: 'Sohojkor' }, ...Object.entries(EXTERNAL_LEDGER_SOURCE_LABELS).map(([value, label]) => ({ value, label }))]} />
            )}
            {onFromDateChange && <AppDateField label={t('From', 'শুরু')} ariaLabel={t('From date', 'শুরুর তারিখ')} value={fromDate} onChange={onFromDateChange} />}
            {onToDateChange && <AppDateField label={t('To', 'শেষ')} ariaLabel={t('To date', 'শেষ তারিখ')} value={toDate} onChange={onToDateChange} />}
          </div>
        )}

        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1" aria-label="Active table filters">
            {activeChips.map((chip) => (
              <AppButton key={chip.key} actionType="secondary" surface="soft" size="small" endIcon={<X size={13} />} aria-label={`Remove filter: ${chip.label}`} onClick={chip.onRemove}>{chip.label}</AppButton>
            ))}
            <AppButton actionType="secondary" surface="ghost" size="small" onClick={handleClearAll}>{t('Clear all', 'সব ফিল্টার মুছুন')}</AppButton>
          </div>
        )}
      </div>
    </div>
  );
};
