import React, { useMemo, useState } from 'react';
import type { Language, PaymentTransaction } from '../../types/tax';
import { downloadCsvFile } from './historyExport';
import { buildLedgerCsv, filterLedgerEvents } from './historyLedgerProjection';
import {
  buildPaymentLifecycleRecord,
  type LedgerEventCategory,
  type PaymentLifecycleRecord,
  type TaxAccountEvent,
} from './historyLedgerTypes';
import { HistoryLedgerDetailDialog } from './HistoryLedgerDetailDialog';
import { HistoryLedgerTable } from './HistoryLedgerTable';
import { HistoryLedgerToolbar } from './HistoryLedgerToolbar';

interface HistoryLedgerSectionProps {
  events: readonly TaxAccountEvent[];
  transactions?: readonly PaymentTransaction[];
  language: Language;
  year?: string;
  onYearChange?: (year: string) => void;
  financialBalanceVerified?: boolean;
  showRecordedScenarioBalance?: boolean;
  showExternalSources?: boolean;
  onExportToast?: (message: string) => void;
  disableDialogPortal?: boolean;
}

export const HistoryLedgerSection: React.FC<HistoryLedgerSectionProps> = ({
  events,
  transactions = [],
  language,
  year,
  onYearChange,
  financialBalanceVerified = false,
  showRecordedScenarioBalance = false,
  showExternalSources = true,
  onExportToast,
  disableDialogPortal = false,
}) => {
  const bn = language === 'bn';
  const [selectedYear, setSelectedYear] = useState('all');
  const [category, setCategory] = useState<LedgerEventCategory>('all');
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [selectedEvent, setSelectedEvent] = useState<TaxAccountEvent | null>(null);
  const [selectedPayment, setSelectedPayment] = useState<PaymentLifecycleRecord | null>(null);

  const allYears = useMemo(
    () => [...new Set(events.map((e) => e.assessmentYear))].filter((y) => y && y !== '—').sort().reverse(),
    [events]
  );
  const currentYear = year ?? selectedYear;
  const handleYearChange = (next: string) => {
    if (onYearChange) onYearChange(next);
    else setSelectedYear(next);
  };

  const visible = useMemo(
    () => filterLedgerEvents(events, { year: currentYear, category, sourceFilter, search }),
    [events, currentYear, category, sourceFilter, search]
  );

  const canShowBalance = financialBalanceVerified || showRecordedScenarioBalance;
  const balanceMinor = useMemo(() => {
    if (!canShowBalance || currentYear === 'all') return null;
    const latest = events
      .filter((e) => e.assessmentYear === currentYear && e.balanceAfterMinor !== null)
      .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))[0];
    return latest?.balanceAfterMinor ?? null;
  }, [canShowBalance, currentYear, events]);

  const handleExport = () => {
    if (visible.length === 0) return;
    downloadCsvFile('sohojkor-tax-ledger.csv', buildLedgerCsv(visible));
    onExportToast?.(bn ? `${visible.length}টি লেজার ঘটনা CSV হিসেবে ডাউনলোড হয়েছে` : `Exported ${visible.length} ledger event(s) to CSV`);
  };

  const handleOpenPayment = (paymentId: string) => {
    const tx = transactions.find((item) => item.id === paymentId);
    if (tx) setSelectedPayment(buildPaymentLifecycleRecord(tx, language));
  };

  return (
    <section className="space-y-4" data-testid="event-tax-ledger">
      <HistoryLedgerToolbar
        language={language}
        visibleCount={visible.length}
        totalCount={events.length}
        search={search}
        onSearchChange={setSearch}
        category={category}
        onCategoryChange={setCategory}
        filtersExpanded={filtersExpanded}
        onToggleFilters={() => setFiltersExpanded((prev) => !prev)}
        currentYear={currentYear}
        allYears={allYears}
        onYearChange={handleYearChange}
        sourceFilter={sourceFilter}
        onSourceFilterChange={setSourceFilter}
        showExternalSources={showExternalSources}
        balanceMinor={balanceMinor}
        showRecordedScenarioBalance={showRecordedScenarioBalance}
        onExportCsv={handleExport}
      />

      <HistoryLedgerTable
        visible={visible}
        totalCount={events.length}
        language={language}
        canShowBalance={canShowBalance}
        showRecordedScenarioBalance={showRecordedScenarioBalance}
        showExternalSources={showExternalSources}
        onSelectEvent={setSelectedEvent}
      />

      <p className="text-xs text-slate-500 dark:text-slate-400">
        {bn
          ? 'সহজকর ও বহিরাগত রেকর্ড মূল উৎস অনুযায়ী পৃথক রাখা হয়। সরকারি দায়, নিষ্পত্তি বা কর ক্রেডিটের জন্য স্বতন্ত্রভাবে যাচাইকৃত পোস্টিং প্রয়োজন।'
          : 'Sohojkor and imported external records are kept by their original source. An official liability, settlement or tax credit requires independently verified postings.'}
      </p>

      <HistoryLedgerDetailDialog
        selectedEvent={selectedEvent}
        selectedPayment={selectedPayment}
        language={language}
        onCloseEvent={() => setSelectedEvent(null)}
        onClosePayment={() => setSelectedPayment(null)}
        onOpenPayment={transactions.length > 0 ? handleOpenPayment : undefined}
        disablePortal={disableDialogPortal}
      />
    </section>
  );
};
