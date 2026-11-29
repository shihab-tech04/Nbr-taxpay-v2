import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Award, Eye } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppSelectField } from '../../design-system/forms';
import { AppTable, useTableState, type AppColumn } from '../../design-system/tables';
import { isCertificateEligibleTransaction } from '../../shared/certificateUtils';
import type { PaymentTransaction, UnifiedActivityItem, UnifiedActivityKind } from '../../types/tax';

interface UnifiedActivitySectionProps {
  items: readonly UnifiedActivityItem[];
  kindFilter: string;
  onChangeKindFilter: (next: string) => void;
  onViewReceipt: (tx: PaymentTransaction, recipientMode?: boolean) => void;
  onViewCertificate: (tx: PaymentTransaction) => void;
}

function getKindLabel(kind: UnifiedActivityKind, isBn: boolean): string {
  switch (kind) {
    case 'self_paid': return isBn ? 'নিজস্ব পেমেন্ট' : 'Self-Paid';
    case 'other_paid': return isBn ? 'অন্যের পক্ষে পেমেন্ট' : 'Paid for Others';
    case 'received': return isBn ? 'প্রাপ্ত পেমেন্ট' : 'Received Payment';
    case 'correction': return isBn ? 'সংশোধন আবেদন' : 'Correction Request';
    case 'unsolicited': return isBn ? 'অযাচিত প্রতিবেদন' : 'Unsolicited Report';
    case 'account_event': return isBn ? 'অ্যাকাউন্ট ঘটনা' : 'Verified Event';
    default: return isBn ? 'অনুসন্ধান' : 'Inquiry';
  }
}

export const UnifiedActivitySection: React.FC<UnifiedActivitySectionProps> = ({
  items, kindFilter, onChangeKindFilter, onViewReceipt, onViewCertificate,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();

  const renderActions = (item: UnifiedActivityItem) => (
    <div className="inline-flex flex-wrap justify-end gap-1.5">
      {item.sourceTransaction ? (
        <>
          <AppButton actionType="secondary" size="small" startIcon={<Eye size={13} />} onClick={() => onViewReceipt(item.sourceTransaction!, item.recipientMode)}>
            {isBn ? 'রসিদ' : 'Receipt'}
          </AppButton>
          {isCertificateEligibleTransaction(item.sourceTransaction) && (
            <AppButton actionType="secondary" surface="soft" size="small" startIcon={<Award size={13} />} onClick={() => onViewCertificate(item.sourceTransaction!)}>
              {isBn ? 'সনদ' : 'Certificate'}
            </AppButton>
          )}
        </>
      ) : (
        item.targetRoute && (
          <AppButton actionType="primary" size="small" endIcon={<ArrowRight size={13} />} onClick={() => navigate(item.targetRoute!)}>
            {t('continueAction')}
          </AppButton>
        )
      )}
    </div>
  );

  const columns: AppColumn<UnifiedActivityItem>[] = [
    {
      key: 'kind', header: isBn ? 'কার্যক্রমের ধরন' : 'Role / Event', sortable: true, accessor: (i) => i.kind,
      cell: (i) => <span className="inline-block px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold whitespace-nowrap">{getKindLabel(i.kind, isBn)}</span>,
    },
    {
      key: 'originalRef', header: isBn ? 'মূল রেফারেন্স' : 'Original Reference', sortable: true, accessor: (i) => i.originalRef,
      cell: (i) => <div><div className="font-mono font-bold text-slate-900 dark:text-white">{i.originalRef}</div>{i.secondaryRef && <div className="text-[11px] font-mono text-slate-500">{i.secondaryRef}</div>}</div>,
    },
    {
      key: 'payerName', header: isBn ? 'প্রদানকারী ও প্রাপক' : 'Payer → Recipient',
      cell: (i) => <div className="text-xs"><div><strong>{i.payerName}</strong> <span className="font-mono text-slate-500">({i.payerTin})</span></div><div className="text-[11px] text-slate-600 dark:text-slate-300">→ {i.recipientName} <span className="font-mono">({i.recipientTin})</span></div></div>,
    },
    {
      key: 'head', header: isBn ? 'বিবরণ ও বর্ষ' : 'Head / Summary',
      cell: (i) => <div className="text-xs"><div>{isBn ? i.headSummaryBn : i.headSummaryEn}</div>{i.assessmentYear !== '—' && <div className="text-[11px] font-mono text-slate-500">AY {i.assessmentYear}</div>}</div>,
    },
    {
      key: 'allocatedAmount', header: t('amountBdt'), align: 'right', sortable: true, accessor: (i) => i.allocatedAmount ?? -1,
      cell: (i) => i.allocatedAmount !== null ? <span className="font-mono font-bold text-teal-700 dark:text-teal-400">৳ {i.allocatedAmount.toLocaleString()}</span> : <span className="text-xs text-slate-400">—</span>,
    },
    {
      key: 'createdAt', header: isBn ? 'তারিখ ও অবস্থা' : 'Date & Status', sortable: true, accessor: (i) => i.createdAt,
      cell: (i) => <div className="text-xs"><div className="font-mono">{new Date(i.createdAt).toLocaleDateString()}</div><span className="text-[11px] font-medium text-teal-700 dark:text-teal-400">{i.status}</span></div>,
    },
    { key: 'actions', header: t('actions'), align: 'right', cell: renderActions },
  ];

  const { sortState, handleSort, pagination, handlePageChange, handleRowsPerPageChange, pagedData, totalRows } = useTableState([...items], {
    columns, initialSort: { columnKey: 'createdAt', direction: 'desc' }, initialRowsPerPage: 10,
  });

  return (
    <div data-testid="unified-activity-section" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
        <div className="text-xs text-slate-600 dark:text-slate-300">
          {isBn
            ? 'কালানুক্রমিক নিজস্ব পেমেন্ট, অন্যের পক্ষে পেমেন্ট, প্রাপ্ত অংশ, সংশোধন, প্রতিবেদন ও অ্যাকাউন্ট ঘটনা।'
            : 'Chronological self-paid, other-paid, received allocations, corrections, unsolicited reports, and verified account events.'}
        </div>
        <div className="w-full sm:w-64">
          <AppSelectField
            label={isBn ? 'কার্যক্রমের ধরন' : 'Activity Type'}
            value={kindFilter}
            data-testid="unified-activity-type-filter"
            onChange={(e) => onChangeKindFilter(String(e.target.value))}
            options={[
              { value: 'all', label: isBn ? 'সকল কার্যক্রম' : 'All Activity' },
              { value: 'self_paid', label: isBn ? 'নিজস্ব পেমেন্ট' : 'Self-Paid' },
              { value: 'other_paid', label: isBn ? 'অন্যের পক্ষে পেমেন্ট' : 'Paid for Others' },
              { value: 'received', label: isBn ? 'প্রাপ্ত পেমেন্ট' : 'Received Payments' },
              { value: 'correction', label: isBn ? 'সংশোধন আবেদন' : 'Correction Requests' },
              { value: 'unsolicited', label: isBn ? 'অযাচিত প্রতিবেদন' : 'Unsolicited Reports' },
              { value: 'account_event', label: isBn ? 'অ্যাকাউন্ট ঘটনা' : 'Verified Account Events' },
            ]}
          />
        </div>
      </div>

      <div className="hidden md:block">
        <AppTable columns={columns} data={pagedData} keyExtractor={(i) => i.id} sortState={sortState} onSort={handleSort} pagination={pagination} onPageChange={handlePageChange} onRowsPerPageChange={handleRowsPerPageChange} totalRows={totalRows} emptyMessage={isBn ? 'কোনো সমন্বিত কার্যক্রম পাওয়া যায়নি।' : 'No matching activity records found.'} />
      </div>

      <div className="md:hidden space-y-3" data-testid="unified-activity-mobile">
        {pagedData.length === 0 ? (
          <div className="p-6 text-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-500">
            {isBn ? 'কোনো সমন্বিত কার্যক্রম পাওয়া যায়নি।' : 'No matching activity records found.'}
          </div>
        ) : (
          pagedData.map((item) => (
            <div key={item.id} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div><span className="inline-block px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold">{getKindLabel(item.kind, isBn)}</span><div className="font-mono font-bold mt-1">{item.originalRef}</div></div>
                {item.allocatedAmount !== null && <strong className="font-mono text-teal-700 dark:text-teal-400">৳ {item.allocatedAmount.toLocaleString()}</strong>}
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-300">{item.payerName} → {item.recipientName}</div>
              <div className="text-[11px]">{isBn ? item.headSummaryBn : item.headSummaryEn} · {item.status}</div>
              {renderActions(item)}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
