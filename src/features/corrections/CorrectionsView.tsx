import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronDown, ChevronUp, Eye, FileText, Filter, LogIn, MessageSquarePlus, Plus, RotateCcw } from 'lucide-react';
import { useApp } from '../../shared/AppContext';
import { formatCorrectionChanges } from '../../shared/correctionLogic';
import { PUBLIC_PREVIEW } from '../../shared/previewMode';
import { useV1DashboardRead } from '../../shared/v1Backend/useV1DashboardRead';
import { AppButton } from '../../design-system/buttons';
import { AppStateView } from '../../design-system/feedback';
import { AppDateRangeFilter, AppSearchField, AppSelectField, isDateWithinInclusiveRange, type DateRangeFilterValue } from '../../design-system/forms';
import { AppPageContainer, AppPageHeader } from '../../design-system/layout';
import { AppTable, useTableState, type AppColumn } from '../../design-system/tables';
import { ConnectedSourceStateView } from '../../components/ConnectedSourceStateView';
import { ContextualGuideLink } from '../../components/ContextualGuideLink';
import { CorrectionRequestModal } from '../../components/corrections/CorrectionRequestModal';
import type { CorrectionRequest } from '../../types/tax';
import { CorrectionDetailDialog } from './components/CorrectionDetailDialog';
import { UnverifiedInquiriesSection } from './components/UnverifiedInquiriesSection';
import { UnverifiedInquiryDialog } from './components/UnverifiedInquiryDialog';

export const CorrectionsView: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated, activeScope, corrections, unverifiedInquiries } = useApp();
  const v1Read = useV1DashboardRead(isAuthenticated && !PUBLIC_PREVIEW, activeScope);
  const connectedBlocked = v1Read.isConnectedMode && (v1Read.connectedState !== 'ready' || v1Read.correctionsStatus !== 'ready');

  const [applyOpen, setApplyOpen] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [selectedCorrection, setSelectedCorrection] = useState<CorrectionRequest | null>(null);
  const [dismissedTicketId, setDismissedTicketId] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateRange, setDateRange] = useState<DateRangeFilterValue>({ from: '', to: '' });
  const [filtersExpanded, setFiltersExpanded] = useState(false);

  const linkedTicketId = searchParams.get('ticketId')?.trim() || '';
  const linkedCorrection = useMemo(
    () => (linkedTicketId ? corrections.find((c) => c.id === linkedTicketId || c.ticketNumber === linkedTicketId) ?? null : null),
    [corrections, linkedTicketId]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return corrections.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (!isDateWithinInclusiveRange(c.createdAt, dateRange)) return false;
      if (!q) return true;
      return (
        (c.ticketNumber ?? '').toLowerCase().includes(q) ||
        c.challanNumber.toLowerCase().includes(q) ||
        (c.transactionRef ?? '').toLowerCase().includes(q) ||
        formatCorrectionChanges(c, isBn).toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
      );
    });
  }, [corrections, dateRange, isBn, search, statusFilter]);

  const columns: AppColumn<CorrectionRequest>[] = [
    {
      key: 'challanNumber', header: isBn ? 'টিকিট ও রেফারেন্স' : 'Ticket & Reference', sortable: true, accessor: (c) => c.ticketNumber || c.challanNumber,
      cell: (c) => (
        <div>
          <div className="font-normal font-mono text-citizen-text">{c.ticketNumber || c.id}</div>
          <div className="text-sm text-citizen-muted font-mono">{c.challanNumber}{c.transactionRef ? ` · ${c.transactionRef}` : ''}</div>
        </div>
      ),
    },
    {
      key: 'reason', header: t('requestedChangesLabel'),
      cell: (c) => (
        <div className="text-sm">
          <div className="font-normal text-citizen-primary">{formatCorrectionChanges(c, isBn)}</div>
          <div className="text-sm text-citizen-muted line-clamp-1">{c.description}</div>
        </div>
      ),
    },
    { key: 'createdAt', header: t('submissionDateLabel'), sortable: true, accessor: (c) => c.createdAt, cell: (c) => <span className="font-mono font-normal text-citizen-text">{c.createdAt}</span> },
    {
      key: 'status', header: t('status'), sortable: true, accessor: (c) => c.status,
      cell: (c) => {
        const tone = c.status === 'Approved'
          ? 'bg-citizen-status-success-bg text-citizen-status-success'
          : c.status === 'Rejected'
            ? 'bg-citizen-status-error-bg text-citizen-status-error'
            : 'bg-citizen-status-warning-bg text-citizen-status-warning';
        return <span className={`inline-block whitespace-nowrap px-2 py-0.5 rounded border border-citizen-border text-sm font-normal ${tone}`}>{c.status}</span>;
      },
    },
    {
      key: 'actions', header: t('actions'), align: 'right',
      cell: (c) => <AppButton actionType="secondary" size="small" className="whitespace-nowrap" startIcon={<Eye size={14} />} onClick={() => setSelectedCorrection(c)}>{t('viewDetailsLabel')}</AppButton>,
    },
  ];

  const { sortState, handleSort, pagination, handlePageChange, handleRowsPerPageChange, pagedData, totalRows } = useTableState(filtered, {
    columns, initialSort: { columnKey: 'createdAt', direction: 'desc' }, initialRowsPerPage: 5,
  });

  const activeModalCorrection = selectedCorrection || (linkedCorrection && linkedTicketId !== dismissedTicketId ? linkedCorrection : null);

  return (
    <AppPageContainer>
      <AppPageHeader
        icon={<FileText size={28} />}
        title={t('corrections')}
        subtitle={isBn ? 'করবর্ষ, সার্কেল বা কর খাত সংশোধনের আবেদন করুন এবং অনুমোদনের অবস্থা দেখুন।' : 'Request a change to the assessment year, tax circle or payment head and track review status.'}
        actions={
          <>
            <ContextualGuideLink guide="corrections" />
            <AppButton actionType="secondary" surface="outlined" size="small" startIcon={<MessageSquarePlus size={15} />} onClick={() => setInquiryOpen(true)}>{t('unverifiedInquiryAction')}</AppButton>
            {isAuthenticated && !connectedBlocked && (
              <AppButton actionType="primary" size="small" previewRestricted startIcon={<Plus size={16} />} onClick={() => setApplyOpen(true)}>{t('applyForCorrection')}</AppButton>
            )}
          </>
        }
      />

        {!isAuthenticated ? (
          <AppStateView
            variant="empty"
            title={isBn ? 'যাচাইকৃত সংশোধনের জন্য লগইন প্রয়োজন' : 'Login to submit verified challan corrections'}
            description={isBn ? 'অতিথি বা অজানা রেফারেন্সের জন্য আপনি নিচের অযাচাইকৃত সংশোধন অনুসন্ধান ব্যবহার করতে পারেন।' : 'Verified correction requests only apply to signed-in account challans. Use Unverified Correction Inquiry for guest or unrecognized references.'}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                {!PUBLIC_PREVIEW && <AppButton actionType="primary" size="small" startIcon={<LogIn size={15} />} onClick={() => navigate('/login?returnTo=/corrections')}>{t('signIn')}</AppButton>}
                <AppButton actionType="secondary" surface="outlined" size="small" startIcon={<MessageSquarePlus size={15} />} onClick={() => setInquiryOpen(true)}>{t('unverifiedInquiryAction')}</AppButton>
              </div>
            }
          />
        ) : connectedBlocked ? (
          <ConnectedSourceStateView
            state={v1Read.connectedState !== 'ready' ? v1Read.connectedState : 'unavailable'}
            resource="corrections"
            errorReason={v1Read.errorReason}
            onRetry={v1Read.retryConnectedRead}
            onLogin={() => navigate('/login?returnTo=/corrections')}
          />
        ) : (
          <>
            {linkedTicketId && !linkedCorrection && (
              <div role="alert" data-testid="corrections-ref-inaccessible" className="p-3 rounded-xl bg-citizen-status-warning-bg border border-citizen-border text-sm text-citizen-status-warning flex items-center justify-between gap-2">
                <span>{isBn ? `সংযুক্ত আবেদন (${linkedTicketId}) বর্তমান অ্যাকাউন্টে উপলব্ধ নয়।` : `Linked correction request (${linkedTicketId}) is unavailable or belongs to another account.`}</span>
                <AppButton actionType="secondary" size="small" onClick={() => setSearchParams({})}>{t('close')}</AppButton>
              </div>
            )}

            <AppTable
              title={isBn ? 'যাচাইকৃত সংশোধন আবেদন' : 'Verified Correction Requests'}
              subtitle={isBn ? `${filtered.length}টি আবেদন` : `${filtered.length} correction request(s)`}
              toolbarActions={
                <>
                  <div className="w-full sm:w-56">
                    <AppSearchField label={isBn ? 'সংশোধন অনুসন্ধান' : 'Search Corrections'} value={search} onChange={(e) => setSearch(e.target.value)} onClear={() => setSearch('')} placeholder={isBn ? 'টিকিট, চালান বা কারণ...' : 'Ticket, challan ref, or change...'} clearAriaLabel={t('clearSearch')} />
                  </div>
                  <div className="w-full sm:w-44">
                    <AppSelectField label={t('status')} value={statusFilter} onChange={(e) => setStatusFilter(String(e.target.value))} options={[
                      { value: 'all', label: isBn ? 'সকল অবস্থা' : 'All Statuses' },
                      { value: 'Submitted', label: 'Submitted' }, { value: 'Under Review', label: 'Under Review' },
                      { value: 'Approved', label: 'Approved' }, { value: 'Rejected', label: 'Rejected' },
                    ]} />
                  </div>
                  <AppButton
                    actionType="secondary"
                    surface="outlined"
                    size="small"
                    aria-expanded={filtersExpanded}
                    startIcon={<Filter size={14} />}
                    endIcon={filtersExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    onClick={() => setFiltersExpanded((prev) => !prev)}
                  >
                    {isBn ? 'তারিখ ফিল্টার' : 'Date Filter'}
                  </AppButton>
                  {(search || statusFilter !== 'all' || dateRange.from || dateRange.to) && (
                    <AppButton actionType="secondary" surface="ghost" size="small" startIcon={<RotateCcw size={13} />} onClick={() => { setSearch(''); setStatusFilter('all'); setDateRange({ from: '', to: '' }); }}>
                      {isBn ? 'রিসেট' : 'Reset'}
                    </AppButton>
                  )}
                </>
              }
              toolbarFilters={filtersExpanded ? <AppDateRangeFilter value={dateRange} onChange={setDateRange} /> : undefined}
              columns={columns} data={pagedData} keyExtractor={(c) => c.id} sortState={sortState} onSort={handleSort} pagination={pagination} onPageChange={handlePageChange} onRowsPerPageChange={handleRowsPerPageChange} totalRows={totalRows} mobileCardsTestId="corrections-mobile-cards" emptyMessage={isBn ? 'কোনো সংশোধন আবেদন পাওয়া যায়নি।' : 'No correction requests found.'}
            />
          </>
        )}

        <UnverifiedInquiriesSection inquiries={unverifiedInquiries} />

      {isAuthenticated && <CorrectionRequestModal open={applyOpen} onClose={() => setApplyOpen(false)} />}
      <UnverifiedInquiryDialog open={inquiryOpen} onClose={() => setInquiryOpen(false)} />
      <CorrectionDetailDialog correction={activeModalCorrection} onClose={() => { setSelectedCorrection(null); if (linkedTicketId) { setDismissedTicketId(linkedTicketId); setSearchParams({}); } }} />
    </AppPageContainer>
  );
};
