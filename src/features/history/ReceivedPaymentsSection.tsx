import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Award, Eye, ShieldCheck } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppStateView } from '../../design-system/feedback';
import { isDateWithinInclusiveRange, type DateRangeFilterValue } from '../../design-system/forms';
import { AppTable, useTableState, type AppColumn } from '../../design-system/tables';
import { getReceivedPaymentsForTin, type ReceivedPaymentEntry } from '../../shared/receivedPaymentsLogic';
import type { PaymentTransaction } from '../../types/tax';

interface ReceivedPaymentsSectionProps {
  isAuthenticated: boolean;
  userTin: string;
  userName: string;
  searchQuery: string;
  dateRange: DateRangeFilterValue;
  onViewReceipt: (tx: PaymentTransaction) => void;
  onViewCertificate: (tx: PaymentTransaction) => void;
}

export const ReceivedPaymentsSection: React.FC<ReceivedPaymentsSectionProps> = ({
  isAuthenticated, userTin, userName, searchQuery, dateRange, onViewReceipt, onViewCertificate,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';

  const entries = useMemo(
    () => (isAuthenticated && userTin ? getReceivedPaymentsForTin(userTin, userName) : []),
    [isAuthenticated, userName, userTin]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      if (!isDateWithinInclusiveRange(entry.createdAt, dateRange)) return false;
      if (!q) return true;
      return [
        entry.originalTransactionRef,
        entry.challanNumber,
        entry.payerName,
        entry.payerTin,
        isBn ? entry.headSummaryBn : entry.headSummaryEn,
        entry.assessmentYears.join(', '),
      ].some((s) => s.toLowerCase().includes(q));
    });
  }, [dateRange, entries, isBn, searchQuery]);

  const columns: AppColumn<ReceivedPaymentEntry>[] = [
    {
      key: 'ref',
      header: isBn ? 'রেফারেন্স ও চালান' : 'Reference & Challan',
      sortable: true,
      accessor: (e) => e.originalTransactionRef,
      cell: (e) => (
        <div>
          <div className="font-bold font-mono text-slate-900 dark:text-white">{e.originalTransactionRef}</div>
          <div className="text-[11px] font-mono text-slate-500">{e.challanNumber} · {e.paymentChannel}</div>
        </div>
      ),
    },
    {
      key: 'payerName',
      header: isBn ? 'প্রদানকারী (Payer)' : 'Paid By (Payer)',
      sortable: true,
      accessor: (e) => e.payerName,
      cell: (e) => (
        <div className="text-xs">
          <div className="font-medium text-slate-900 dark:text-white">{e.payerName}</div>
          <div className="text-[11px] font-mono text-slate-500">{e.payerTin}</div>
        </div>
      ),
    },
    {
      key: 'head',
      header: isBn ? 'কর খাত ও বর্ষ' : 'Allocated Tax Head & AY',
      cell: (e) => (
        <div className="text-xs">
          <div>{isBn ? e.headSummaryBn : e.headSummaryEn}</div>
          <div className="text-[11px] font-mono text-slate-500">{e.assessmentYears.join(', ')}</div>
        </div>
      ),
    },
    {
      key: 'allocatedAmount',
      header: isBn ? 'প্রাপ্ত অংশ (টাকা)' : 'Your Allocation (BDT)',
      align: 'right',
      sortable: true,
      accessor: (e) => e.allocatedAmount,
      cell: (e) => <span className="font-mono font-bold text-teal-700 dark:text-teal-400">৳ {e.allocatedAmount.toLocaleString()}</span>,
    },
    {
      key: 'createdAt',
      header: isBn ? 'তারিখ' : 'Date',
      sortable: true,
      accessor: (e) => e.createdAt,
      cell: (e) => <span className="font-mono text-xs">{new Date(e.createdAt).toLocaleDateString()}</span>,
    },
    {
      key: 'actions',
      header: t('actions'),
      align: 'right',
      cell: (e) => (
        <div className="inline-flex gap-1.5">
          <AppButton actionType="secondary" size="small" startIcon={<Eye size={13} />} onClick={() => onViewReceipt(e.redactedTransaction)}>
            {isBn ? 'রসিদ' : 'Receipt'}
          </AppButton>
          <AppButton actionType="secondary" surface="soft" size="small" startIcon={<Award size={13} />} onClick={() => onViewCertificate(e.redactedTransaction)}>
            {isBn ? 'সনদ' : 'Certificate'}
          </AppButton>
        </div>
      ),
    },
  ];

  const { sortState, handleSort, pagination, handlePageChange, handleRowsPerPageChange, pagedData, totalRows } =
    useTableState(filtered, { columns, initialSort: { columnKey: 'createdAt', direction: 'desc' }, initialRowsPerPage: 10 });

  if (!isAuthenticated || !userTin) {
    return (
      <div data-testid="received-payments-section">
        <AppStateView
          variant="empty"
          className="max-w-none my-0"
          title={isBn ? 'প্রাপ্ত পেমেন্ট দেখতে সাইন-ইন প্রয়োজন' : 'Sign In to View Received Payments'}
          description={isBn ? 'অন্য করদাতার মাধ্যমে আপনার টিআইএন-এ পরিশোধিত নিশ্চিত অংশ দেখতে লগইন করুন।' : 'Sign in with your 12-digit TIN to view confirmed tax allocations paid on your behalf by other taxpayers.'}
        />
      </div>
    );
  }

  return (
    <div data-testid="received-payments-section" className="space-y-4">
      <div className="p-3 rounded-xl bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 text-xs text-teal-900 dark:text-teal-200 flex items-center gap-2">
        <ShieldCheck size={16} className="shrink-0 text-teal-700 dark:text-teal-400" />
        <span>
          {isBn
            ? `শুধুমাত্র আপনার টিআইএন (${userTin})-এর নিশ্চিতকৃত অংশ দেখানো হচ্ছে; অন্য করদাতার অংশ ও ব্যক্তিগত তালিকা গোপন রাখা হয়েছে।`
            : `Showing only confirmed allocations for your TIN (${userTin}). Unrelated batch recipients and payer private lists are excluded.`}
        </span>
      </div>

      <div className="hidden md:block">
        <AppTable
          columns={columns}
          data={pagedData}
          keyExtractor={(e) => e.id}
          sortState={sortState}
          onSort={handleSort}
          pagination={pagination}
          onPageChange={handlePageChange}
          onRowsPerPageChange={handleRowsPerPageChange}
          totalRows={totalRows}
          emptyMessage={isBn ? 'আপনার টিআইএন-এ কোনো নিশ্চিত প্রাপ্ত পেমেন্ট পাওয়া যায়নি।' : 'No confirmed received allocations found for your TIN.'}
        />
      </div>

      <div className="md:hidden space-y-3" data-testid="received-mobile-cards">
        {pagedData.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            {isBn ? 'আপনার টিআইএন-এ কোনো নিশ্চিত প্রাপ্ত পেমেন্ট পাওয়া যায়নি।' : 'No confirmed received allocations found for your TIN.'}
          </div>
        ) : (
          pagedData.map((e) => (
            <div key={e.id} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold font-mono">{e.originalTransactionRef}</div>
                  <div className="text-[11px] font-mono text-slate-500">{e.payerName} ({e.payerTin})</div>
                </div>
                <strong className="font-mono text-sm text-teal-700 dark:text-teal-400">৳ {e.allocatedAmount.toLocaleString()}</strong>
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-300">{isBn ? e.headSummaryBn : e.headSummaryEn} · {e.assessmentYears.join(', ')}</div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                <AppButton actionType="secondary" size="small" startIcon={<Eye size={13} />} onClick={() => onViewReceipt(e.redactedTransaction)}>{isBn ? 'রসিদ' : 'Receipt'}</AppButton>
                <AppButton actionType="secondary" surface="soft" size="small" startIcon={<Award size={13} />} onClick={() => onViewCertificate(e.redactedTransaction)}>{isBn ? 'সনদ' : 'Certificate'}</AppButton>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
