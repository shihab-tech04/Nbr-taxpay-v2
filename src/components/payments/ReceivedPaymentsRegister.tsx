import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheck } from 'lucide-react';
import { AppStateView, AppToast } from '../../design-system/feedback';
import { isDateWithinInclusiveRange, type DateRangeFilterValue } from '../../design-system/forms';
import { UnsolicitedReportDialog } from '../history/UnsolicitedReportDialog';
import { UnifiedPaymentTable } from './UnifiedPaymentTable';
import { UnsolicitedReportsFollowup } from './UnsolicitedReportsFollowup';
import { buildReceivedPaymentRows, type UnifiedPaymentRow } from './unifiedPaymentTableLogic';
import { useOptionalDomainState } from '../../shared/DomainStateContext';
import { getReceivedPaymentsForTin, type ReceivedPaymentEntry } from '../../shared/receivedPaymentsLogic';
import { maskTinForDisplay } from '../../shared/tinDisplay';
import type { AppNotification, CorrectionRequest, PaymentTransaction, UnsolicitedPaymentReport } from '../../types/tax';

const EMPTY_REPORTS: readonly UnsolicitedPaymentReport[] = [];
const EMPTY_NOTIFICATIONS: readonly AppNotification[] = [];
const EMPTY_CORRECTIONS: readonly CorrectionRequest[] = [];

export interface ReceivedPaymentsRegisterProps {
  isAuthenticated: boolean;
  userTin: string;
  userName: string;
  searchQuery: string;
  dateRange: DateRangeFilterValue;
  filteredEntries?: readonly ReceivedPaymentEntry[];
  unsolicitedReports?: readonly UnsolicitedPaymentReport[];
  onViewReceipt: (tx: PaymentTransaction, notificationId?: string) => void;
  autoReportRef?: string;
  onAutoReportConsumed?: () => void;
  initialRowsPerPage?: number;
  title?: React.ReactNode;
  titleHeadingLevel?: 'h2' | 'h3';
  subtitle?: React.ReactNode;
  toolbarActions?: React.ReactNode;
  toolbarFilters?: React.ReactNode;
  toolbarSlot?: React.ReactNode;
}

export const ReceivedPaymentsRegister: React.FC<ReceivedPaymentsRegisterProps> = ({
  isAuthenticated,
  userTin,
  userName,
  searchQuery,
  dateRange,
  filteredEntries,
  unsolicitedReports,
  onViewReceipt,
  autoReportRef,
  onAutoReportConsumed,
  initialRowsPerPage = 10,
  title,
  titleHeadingLevel,
  subtitle,
  toolbarActions,
  toolbarFilters,
  toolbarSlot,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const domainState = useOptionalDomainState();
  const [reportTarget, setReportTarget] = useState<ReceivedPaymentEntry | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const consumedAutoRef = useRef('');
  const scope = domainState?.activeScope ?? (isAuthenticated && userTin ? `acct_${userTin}` : 'walkin');
  const reports = domainState?.unsolicitedReports ?? unsolicitedReports ?? EMPTY_REPORTS;
  const notifications = domainState?.notifications ?? EMPTY_NOTIFICATIONS;
  const corrections = domainState?.corrections ?? EMPTY_CORRECTIONS;

  const fallbackFiltered = useMemo(() => {
    if (filteredEntries) return [...filteredEntries];
    const q = (searchQuery || '').trim().toLowerCase();
    const raw = isAuthenticated && userTin
      ? (domainState && domainState.activeScope === `acct_${userTin}` ? domainState.receivedPayments : getReceivedPaymentsForTin(userTin, userName))
      : [];
    return raw.filter((entry) => {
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
  }, [dateRange, domainState, filteredEntries, isAuthenticated, isBn, searchQuery, userName, userTin]);

  useEffect(() => {
    if (!autoReportRef || !isAuthenticated || !domainState || consumedAutoRef.current === autoReportRef) return;
    const match = fallbackFiltered.find((e) => e.originalTransactionRef === autoReportRef);
    if (match) {
      consumedAutoRef.current = autoReportRef;
      setReportTarget(match);
      onAutoReportConsumed?.();
    }
  }, [autoReportRef, domainState, fallbackFiltered, isAuthenticated, onAutoReportConsumed]);

  const rows = useMemo(
    () =>
      buildReceivedPaymentRows(fallbackFiltered, {
        scope,
        notifications,
        reports,
        corrections,
        isBn,
      }),
    [corrections, fallbackFiltered, isBn, notifications, reports, scope]
  );

  const handleOpenDetails = (row: UnifiedPaymentRow) => {
    if (row.isUnread && row.notificationId && domainState) {
      domainState.markNotificationRead(row.notificationId);
    }
    onViewReceipt(row.sourceTransaction, row.notificationId);
  };

  if (!isAuthenticated || !userTin) {
    return (
      <div data-testid="received-payments-section">
        <AppStateView
          variant="empty"
          className="max-w-none my-0"
          title={isBn ? 'প্রাপ্ত পেমেন্ট দেখতে লগইন প্রয়োজন' : 'Login to view received payments'}
          description={
            isBn
              ? 'অন্য করদাতার মাধ্যমে আপনার টিআইএন-এ পরিশোধিত নিশ্চিত অংশ দেখতে লগইন করুন।'
              : 'Login with your 12-digit TIN to view confirmed tax allocations paid on your behalf by other taxpayers.'
          }
        />
      </div>
    );
  }

  const maskedUserTin = maskTinForDisplay(userTin);

  return (
    <div data-testid="received-payments-section" className="space-y-4">
      <div className="p-3 rounded-xl bg-citizen-primary-light border border-citizen-primary/25 text-sm text-citizen-primary-dark flex items-center gap-2">
        <ShieldCheck size={16} className="shrink-0 text-citizen-primary" />
        <span>
          {isBn
            ? `শুধুমাত্র আপনার টিআইএন (${maskedUserTin})-এর নিশ্চিতকৃত অংশ দেখানো হচ্ছে; অন্য করদাতার অংশ ও ব্যক্তিগত তালিকা গোপন রাখা হয়েছে।`
            : `Showing only confirmed allocations for your TIN (${maskedUserTin}). Unrelated batch recipients and payer private lists are excluded.`}
        </span>
      </div>

      <UnifiedPaymentTable
        rows={rows}
        onOpenDetails={handleOpenDetails}
        initialRowsPerPage={initialRowsPerPage}
        tableTestId="received-unified-table"
        title={title}
        titleHeadingLevel={titleHeadingLevel}
        subtitle={subtitle}
        toolbarActions={toolbarActions}
        toolbarFilters={toolbarFilters}
        toolbarSlot={toolbarSlot}
        emptyMessage={
          isBn
            ? 'আপনার টিআইএন-এ কোনো নিশ্চিত প্রাপ্ত পেমেন্ট পাওয়া যায়নি।'
            : 'No confirmed received allocations found for your TIN.'
        }
      />

      <UnsolicitedReportsFollowup reports={reports} isBn={isBn} />

      {domainState && (
        <UnsolicitedReportDialog
          open={Boolean(reportTarget)}
          onClose={() => setReportTarget(null)}
          entry={reportTarget}
          recipientScope={scope}
          existingReports={reports}
          onSubmitReport={(inp) => {
            const r = domainState.reportUnsolicitedPayment(inp);
            if (r) setToastMsg(isBn ? `অযাচিত প্রতিবেদন (${r.ticketNumber}) জমা হয়েছে` : `Unsolicited payment report ${r.ticketNumber} submitted`);
            return r;
          }}
        />
      )}
      <AppToast open={Boolean(toastMsg)} onClose={() => setToastMsg(null)} message={toastMsg} severity="success" />
    </div>
  );
};
