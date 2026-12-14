import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Play, Trash2 } from 'lucide-react';
import { useApp } from '../../shared/AppContext';
import { isRestrictedOperationAllowed } from '../../shared/previewPolicy';
import { downloadCsvFile } from '../../components/payments/paymentFilterLogic';
import { AppButton, AppIconButton } from '../../design-system/buttons';
import { AppAlert, AppToast } from '../../design-system/feedback';
import { AppPageContainer, AppPageHeader } from '../../design-system/layout';
import { AppTable, useTableState, type AppColumn } from '../../design-system/tables';
import type { PaymentDraft } from '../../types/tax';
import { DraftDetailDialogs } from './DraftDetailDialogs';
import { DraftsToolbar } from './DraftsToolbar';
import { buildDraftsCsv, collectDraftAssessmentYears, collectDraftServices, filterDrafts, getDraftCategoryLabel } from './draftsFilterLogic';

export const DraftsView: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { drafts, deleteDraft } = useApp();
  const [deleteTarget, setDeleteTarget] = useState<PaymentDraft | null>(null);
  const [dismissedDraftParam, setDismissedDraftParam] = useState<string>('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState('all');
  const [serviceFilter, setServiceFilter] = useState('all');

  const availableYears = useMemo(() => collectDraftAssessmentYears(drafts), [drafts]);
  const availableServices = useMemo(() => collectDraftServices(drafts), [drafts]);
  const filteredDrafts = useMemo(
    () => filterDrafts(drafts, { search, yearFilter, serviceFilter, isBn }),
    [drafts, isBn, search, serviceFilter, yearFilter]
  );

  const linkedDraftId = searchParams.get('draftId')?.trim() || '';
  const linkedDraft = useMemo(
    () => (linkedDraftId ? drafts.find((d) => d.id === linkedDraftId) ?? null : null),
    [drafts, linkedDraftId]
  );

  const resumeDraft = (d: PaymentDraft) => {
    if (d.category === 'gift_tax') return;
    const targetRoute = d.category === 'travel_tax' ? '/travel-tax' : '/all-taxes';
    navigate(targetRoute, { state: { draftId: d.id } });
  };

  const handleExportCsv = () => {
    if (!filteredDrafts.length) return;
    downloadCsvFile('saved-payment-drafts.csv', buildDraftsCsv(filteredDrafts, isBn));
    setToastMsg(isBn ? `${filteredDrafts.length}টি খসড়া CSV ডাউনলোড হয়েছে` : `Downloaded ${filteredDrafts.length} draft(s) to CSV`);
  };

  const columns: AppColumn<PaymentDraft>[] = [
    {
      key: 'title',
      header: isBn ? 'খসড়ার শিরোনাম ও ধরন' : 'Draft Title & Category',
      sortable: true,
      accessor: (d) => d.title,
      cell: (d) => (
        <div>
          <div className="font-normal text-citizen-text">{d.title}</div>
          <div className="text-sm text-citizen-primary">{getDraftCategoryLabel(d.category, isBn)}</div>
        </div>
      ),
    },
    {
      key: 'items',
      header: isBn ? 'নির্বাচিত খাত' : 'Configured Items',
      sortable: true,
      accessor: (d) => d.items.length,
      cell: (d) => (
        <span className="font-mono font-normal text-citizen-muted">
          {d.category === 'travel_tax'
            ? `${d.travelDraft?.passengers.length ?? 0} ${isBn ? 'জন যাত্রী' : 'passenger(s)'}`
            : d.category === 'gift_tax'
              ? `${d.giftDraft?.donor?.name ?? '—'} → ${d.giftDraft?.donee?.name ?? '—'}`
              : `${d.items.length} ${isBn ? 'টি খাত' : 'head(s)'}`}
        </span>
      ),
    },
    {
      key: 'updatedAt',
      header: isBn ? 'সর্বশেষ হালনাগাদ' : 'Last Updated',
      sortable: true,
      accessor: (d) => d.updatedAt,
      cell: (d) => <span className="font-mono font-normal text-citizen-muted">{d.updatedAt}</span>,
    },
    {
      key: 'actions',
      header: t('actions'),
      align: 'right',
      cell: (d) => (
        <div className="flex items-center justify-end gap-2">
          {d.category === 'gift_tax' ? (
            <span className="text-sm font-normal text-citizen-muted" data-testid={`draft-readonly-${d.id}`}>
              {isBn ? 'ঐতিহাসিক রেকর্ড' : 'Historical (Read-only)'}
            </span>
          ) : (
            <AppButton actionType="primary" size="small" previewRestricted startIcon={<Play size={14} />} onClick={() => resumeDraft(d)} sx={{ borderRadius: '8px', px: 2 }}>
              {isBn ? 'চালিয়ে যান' : 'Continue'}
            </AppButton>
          )}
          <AppIconButton intent="destructive" size="small" previewRestricted aria-label={isBn ? `${d.title} খসড়া মুছুন` : `Delete draft ${d.title}`} onClick={() => { if (isRestrictedOperationAllowed('draft_write')) setDeleteTarget(d); }}>
            <Trash2 size={16} />
          </AppIconButton>
        </div>
      ),
    },
  ];

  const { sortState, handleSort, pagination, handlePageChange, handleRowsPerPageChange, pagedData, totalRows } = useTableState(filteredDrafts, {
    columns, initialSort: { columnKey: 'updatedAt', direction: 'desc' }, initialRowsPerPage: 10,
  });

  const hasFilters = Boolean(search.trim()) || yearFilter !== 'all' || serviceFilter !== 'all';

  return (
    <AppPageContainer>
      <AppPageHeader
        title={isBn ? 'সংরক্ষিত পেমেন্ট খসড়া' : 'Saved payment drafts'}
        subtitle={isBn ? 'সব করবর্ষের সংরক্ষিত খসড়া।' : 'Saved drafts from all assessment years.'}
      />

        {linkedDraftId && !linkedDraft && (
          <AppAlert
            severity="warning"
            data-testid="drafts-ref-inaccessible"
            action={<AppButton actionType="secondary" size="small" onClick={() => setSearchParams({})}>{isBn ? 'বন্ধ করুন' : 'Dismiss'}</AppButton>}
          >
            {isBn ? `সংযুক্ত খসড়া (${linkedDraftId}) বর্তমান অ্যাকাউন্টে উপলব্ধ নয় বা মুছে ফেলা হয়েছে।` : `Linked draft (${linkedDraftId}) is unavailable or does not belong to the active account.`}
          </AppAlert>
        )}

        <AppTable
          columns={columns} data={pagedData} keyExtractor={(d) => d.id} sortState={sortState} onSort={handleSort} pagination={pagination} onPageChange={handlePageChange} onRowsPerPageChange={handleRowsPerPageChange} totalRows={totalRows}
          emptyMessage={hasFilters ? (isBn ? 'এই ফিল্টারে কোনো সংরক্ষিত খসড়া পাওয়া যায়নি।' : 'No saved drafts match these filters.') : (isBn ? 'কোনো সংরক্ষিত পেমেন্ট খসড়া পাওয়া যায়নি।' : 'No saved payment drafts found.')}
          toolbarSlot={
            <DraftsToolbar
              title={t('drafts')}
              subtitle={isBn ? `${filteredDrafts.length} / ${drafts.length}টি সংরক্ষিত খসড়া` : `${filteredDrafts.length} of ${drafts.length} saved draft(s)`}
              search={search}
              yearFilter={yearFilter}
              serviceFilter={serviceFilter}
              availableYears={availableYears}
              availableServices={availableServices}
              totalRows={drafts.length}
              filteredCount={filteredDrafts.length}
              onChangeSearch={setSearch}
              onChangeYear={setYearFilter}
              onChangeService={setServiceFilter}
              onResetFilters={() => { setSearch(''); setYearFilter('all'); setServiceFilter('all'); }}
              onExportCsv={handleExportCsv}
            />
          }
        />

      <DraftDetailDialogs
        linkedDraft={linkedDraft}
        linkedDraftId={linkedDraftId}
        dismissedDraftParam={dismissedDraftParam}
        deleteTarget={deleteTarget}
        onCloseDetail={() => { setDismissedDraftParam(linkedDraftId); setSearchParams({}); }}
        onResumeDraft={resumeDraft}
        onCloseDelete={() => setDeleteTarget(null)}
        onConfirmDelete={(draft) => { deleteDraft(draft.id); setToastMsg(isBn ? 'খসড়া মুছে ফেলা হয়েছে' : 'Draft deleted'); }}
      />
      <AppToast open={Boolean(toastMsg)} onClose={() => setToastMsg(null)} message={toastMsg} severity="success" />
    </AppPageContainer>
  );
};
