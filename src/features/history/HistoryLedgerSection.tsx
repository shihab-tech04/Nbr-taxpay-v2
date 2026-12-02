import React, { useMemo, useState } from 'react';
import { AppTablePagination } from '../../design-system/tables';
import type { Language, PaymentTransaction } from '../../types/tax';
import { FinancialLedgerTable } from './FinancialLedgerTable';
import { downloadCsvFile } from './historyExport';
import { buildLedgerCsv, filterLedgerEvents } from './historyLedgerProjection';
import {
  buildPaymentLifecycleRecord,
  compareLedgerEventsChronologically,
  isFinancialLedgerRowEligible,
  type FinancialLedgerFilter,
  type LedgerEventCategory,
  type PaymentLifecycleRecord,
  type TaxAccountEvent,
} from './historyLedgerTypes';
import { HistoryLedgerDetailDialog } from './HistoryLedgerDetailDialog';
import {
  HistoryLedgerStateNotices,
  type LedgerExternalState,
  type LedgerLoadState,
} from './HistoryLedgerStateNotices';
import { HistoryLedgerTable } from './HistoryLedgerTable';
import { HistoryLedgerToolbar } from './HistoryLedgerToolbar';

interface HistoryLedgerSectionProps {
  events: readonly TaxAccountEvent[];
  transactions?: readonly PaymentTransaction[];
  language: Language;
  year?: string;
  onYearChange?: (year: string) => void;
  financialPresentation?: boolean;
  financialBalanceVerified?: boolean;
  showRecordedScenarioBalance?: boolean;
  showExternalSources?: boolean;
  simulationPresentation?: boolean;
  simulationToggle?: React.ReactNode;
  loadState?: LedgerLoadState;
  errorMessage?: string;
  externalState?: LedgerExternalState;
  onRetry?: () => void;
  onExportToast?: (message: string) => void;
  disableDialogPortal?: boolean;
}

export const HistoryLedgerSection: React.FC<HistoryLedgerSectionProps> = ({
  events, transactions = [], language, year, onYearChange, financialPresentation = true,
  financialBalanceVerified = false, showRecordedScenarioBalance = false, showExternalSources = true,
  simulationPresentation = false, simulationToggle, loadState = 'ready', errorMessage, externalState,
  onRetry, onExportToast, disableDialogPortal = false,
}) => {
  const bn = language === 'bn';
  const [selectedYear, setSelectedYear] = useState('all');
  const [category, setCategory] = useState<LedgerEventCategory>('all');
  const [financialFilter, setFinancialFilter] = useState<FinancialLedgerFilter>('all');
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [taxTypeFilter, setTaxTypeFilter] = useState('all');
  const [headFilter, setHeadFilter] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedEvent, setSelectedEvent] = useState<TaxAccountEvent | null>(null);
  const [selectedPayment, setSelectedPayment] = useState<PaymentLifecycleRecord | null>(null);

  const showLifecycle = !financialPresentation || financialFilter === 'payments';
  const currentYear = year ?? selectedYear;
  const resetPage = () => setPage(1);

  const financialRows = useMemo(
    () => events.filter((e) => isFinancialLedgerRowEligible(e, simulationPresentation, financialBalanceVerified)),
    [events, financialBalanceVerified, simulationPresentation]
  );
  const financialIds = useMemo(() => new Set(financialRows.map((e) => e.id)), [financialRows]);
  const displayedEvents = useMemo(
    () => (financialPresentation ? (financialFilter === 'payments' ? events.filter((e) => !financialIds.has(e.id)) : financialRows) : events),
    [events, financialFilter, financialIds, financialPresentation, financialRows]
  );

  const optionEvents = displayedEvents.length > 0 || showLifecycle ? displayedEvents : events;
  const allYears = useMemo(() => [...new Set(optionEvents.map((e) => e.assessmentYear))].filter((y) => y && y !== '—').sort().reverse(), [optionEvents]);
  const allTaxTypes = useMemo(() => [...new Set(optionEvents.map((e) => e.taxType).filter((v): v is string => Boolean(v)))].sort(), [optionEvents]);
  const allHeads = useMemo(() => [...new Set(optionEvents.map((e) => e.component).filter(Boolean))].sort(), [optionEvents]);

  const handleYearChange = (next: string) => {
    resetPage();
    if (onYearChange) onYearChange(next);
    else setSelectedYear(next);
  };

  const visible = useMemo(
    () =>
      filterLedgerEvents(displayedEvents, {
        year: currentYear, category, ...(financialPresentation ? { financialCategory: financialFilter } : {}),
        sourceFilter, taxTypeFilter, headFilter, fromDate, toDate, search,
      }),
    [displayedEvents, currentYear, category, financialPresentation, financialFilter, sourceFilter, taxTypeFilter, headFilter, fromDate, toDate, search]
  );

  const totalPages = Math.max(1, Math.ceil(visible.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedVisible = useMemo(() => visible.slice((safePage - 1) * pageSize, safePage * pageSize), [pageSize, safePage, visible]);

  const canShowBalance = financialBalanceVerified || showRecordedScenarioBalance || simulationPresentation;
  const balanceMinor = useMemo(() => {
    if (!canShowBalance || (financialPresentation && !simulationPresentation) || currentYear === 'all') return null;
    const latest = events
      .filter((e) => e.assessmentYear === currentYear && e.balanceAfterMinor !== null && (!simulationPresentation || financialIds.has(e.id)))
      .sort(compareLedgerEventsChronologically)[0];
    return latest?.balanceAfterMinor ?? null;
  }, [canShowBalance, currentYear, events, financialIds, financialPresentation, simulationPresentation]);

  const handleExport = () => {
    if (visible.length === 0) return;
    downloadCsvFile('sohojkor-tax-ledger.csv', buildLedgerCsv(visible));
    onExportToast?.(bn ? `${visible.length}টি লেজার ঘটনা CSV হিসেবে ডাউনলোড হয়েছে` : `Exported ${visible.length} ledger event(s) to CSV`);
  };

  const handleOpenPayment = (paymentId: string) => {
    const tx = transactions.find((item) => item.id === paymentId);
    if (tx) setSelectedPayment(buildPaymentLifecycleRecord(tx, language));
  };

  const blockedByLoadState = (loadState === 'loading' || loadState === 'error' || loadState === 'network_error') && externalState !== 'ready';

  return (
    <section className="space-y-4" data-testid="event-tax-ledger">
      {simulationToggle}
      <HistoryLedgerStateNotices language={language} loadState={loadState} errorMessage={errorMessage} externalState={externalState} onRetry={onRetry} />
      {!blockedByLoadState && (
        <>
          {simulationPresentation && (
            <div role="note" data-testid="simulation-ledger-notice" className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm font-medium text-amber-900 dark:text-amber-200">
              {bn
                ? 'শুধু সিমুলেশন — এটি ব্যবহারকারী ১-এর জন্য কাল্পনিক লেজার দৃশ্যপট ও হিসাব। সরকারি কর দায়, ক্রেডিট, চালান বা প্রকৃত অ্যাকাউন্ট লেনদেন নয়।'
                : 'Simulation only — fictional User1 scenario postings and balances. Not official NBR liabilities, credits, challans or account transactions.'}
            </div>
          )}

          <HistoryLedgerToolbar
            language={language}
            visibleCount={visible.length}
            totalCount={displayedEvents.length}
            search={search}
            onSearchChange={(v) => { setSearch(v); resetPage(); }}
            category={category}
            onCategoryChange={(v) => { setCategory(v); resetPage(); }}
            financialPresentation={financialPresentation}
            financialFilter={financialFilter}
            onFinancialFilterChange={(v) => { setFinancialFilter(v); resetPage(); }}
            filtersExpanded={filtersExpanded}
            onToggleFilters={() => setFiltersExpanded((prev) => !prev)}
            currentYear={currentYear}
            allYears={allYears}
            onYearChange={handleYearChange}
            sourceFilter={sourceFilter}
            onSourceFilterChange={(v) => { setSourceFilter(v); resetPage(); }}
            allTaxTypes={allTaxTypes}
            taxTypeFilter={taxTypeFilter}
            onTaxTypeChange={(v) => { setTaxTypeFilter(v); resetPage(); }}
            allHeads={allHeads}
            headFilter={headFilter}
            onHeadChange={(v) => { setHeadFilter(v); resetPage(); }}
            fromDate={fromDate}
            onFromDateChange={(v) => { setFromDate(v); resetPage(); }}
            toDate={toDate}
            onToDateChange={(v) => { setToDate(v); resetPage(); }}
            showExternalSources={showExternalSources}
            balanceMinor={balanceMinor}
            showRecordedScenarioBalance={showRecordedScenarioBalance}
            simulationPresentation={simulationPresentation}
            onExportCsv={handleExport}
          />

          <div>
            {showLifecycle ? (
              <HistoryLedgerTable visible={pagedVisible} totalCount={displayedEvents.length} language={language} canShowBalance={canShowBalance} showRecordedScenarioBalance={showRecordedScenarioBalance} showExternalSources={showExternalSources} onSelectEvent={setSelectedEvent} />
            ) : (
              <FinancialLedgerTable visible={pagedVisible} language={language} simulationPresentation={simulationPresentation} onSelectEvent={setSelectedEvent} />
            )}
            <AppTablePagination page={safePage} pageSize={pageSize} totalItems={visible.length} onPageChange={setPage} onPageSizeChange={(next) => { setPageSize(next); resetPage(); }} pageSizes={[10, 20, 50]} alwaysShow language={language} />
          </div>

          <p className="text-sm text-slate-500 dark:text-slate-400">
            {simulationPresentation
              ? (bn ? 'সিমুলেশন দৃশ্যপটের এন্ট্রিগুলো সরকারি কর হিসাব বা প্রকৃত পেমেন্ট রেকর্ডের সাথে মেশানো হয় না।' : 'Simulation scenario entries are isolated from recorded account transactions and do not represent official tax balances.')
              : (bn ? 'সহজকর ও বহিরাগত রেকর্ড মূল উৎস অনুযায়ী পৃথক রাখা হয়। সরকারি দায়, নিষ্পত্তি বা কর ক্রেডিটের জন্য স্বতন্ত্রভাবে যাচাইকৃত পোস্টিং প্রয়োজন।' : 'Sohojkor and imported external records are kept by their original source. An official liability, settlement or tax credit requires independently verified postings.')}
          </p>
        </>
      )}

      <HistoryLedgerDetailDialog selectedEvent={selectedEvent} selectedPayment={selectedPayment} language={language} canShowBalance={canShowBalance} simulationPresentation={simulationPresentation} onCloseEvent={() => setSelectedEvent(null)} onClosePayment={() => setSelectedPayment(null)} onOpenPayment={transactions.length > 0 ? handleOpenPayment : undefined} disablePortal={disableDialogPortal} />
    </section>
  );
};
