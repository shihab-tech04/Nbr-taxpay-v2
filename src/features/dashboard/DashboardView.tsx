import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useApp } from '../../shared/AppContext';
import { getReceivedPaymentsForTin } from '../../shared/receivedPaymentsLogic';
import { listEligibleWalkInTransactions } from '../../shared/walkInClaim';
import { ArrowRight, Award, Bell, LogIn, Plus, User } from 'lucide-react';
import { ReceiptModal } from '../../components/ReceiptModal';
import { PaymentTransaction } from '../../types/tax';
import { AppButton } from '../../design-system/buttons';
import { AppStateView } from '../../design-system/feedback';
import { PUBLIC_PREVIEW } from '../../shared/previewMode';
import { maskTinForDisplay } from '../../shared/tinDisplay';
import { DashboardMetrics } from './components/DashboardMetrics';
import { DashboardCorrectionSummary } from './components/DashboardCorrectionSummary';
import { RecentPaymentsTable } from './components/RecentPaymentsTable';
import {
  collectDashboardAssessmentYears,
  computeDashboardMetricsForYear,
  DEFAULT_DASHBOARD_AY,
} from './dashboardMetricsLogic';

export const DashboardView: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const { user, activeScope, isAuthenticated, transactions, beneficiaries, drafts, corrections, unsolicitedReports, accountEvents, notifications, toggleNotificationRead, unreadNotificationCount } = useApp();
  const [selectedReceipt, setSelectedReceipt] = useState<{ tx: PaymentTransaction; recipientMode?: boolean; notificationId?: string } | null>(null);
  const [selectedAy, setSelectedAy] = useState<string>(DEFAULT_DASHBOARD_AY);

  const eligibleWalkInTxs = useMemo(
    () => (isAuthenticated && user.tin ? listEligibleWalkInTransactions(user.tin, user.phone, undefined, transactions) : []),
    [isAuthenticated, transactions, user.phone, user.tin]
  );
  const receivedEntries = useMemo(
    () =>
      isAuthenticated && user.tin
        ? getReceivedPaymentsForTin(user.tin, user.name, PUBLIC_PREVIEW, [activeScope, notifications, transactions])
        : [],
    [activeScope, isAuthenticated, notifications, transactions, user.name, user.tin]
  );
  const availableYears = useMemo(
    () => collectDashboardAssessmentYears(transactions, receivedEntries, activeScope),
    [activeScope, receivedEntries, transactions]
  );
  const activeAy = availableYears.includes(selectedAy) ? selectedAy : availableYears[0] || DEFAULT_DASHBOARD_AY;
  const yearMetrics = useMemo(
    () => computeDashboardMetricsForYear({ activeScope, userTin: user.tin, transactions, receivedEntries, selectedYear: activeAy }),
    [activeAy, activeScope, receivedEntries, transactions, user.tin]
  );
  const handlePayAgain = (tx: PaymentTransaction) => {
    if (tx.status !== 'Completed') return;
    setSelectedReceipt(null);
    navigate(tx.category === 'gift_tax' ? '/gift-tax' : tx.category === 'travel_tax' ? '/travel-tax' : '/all-taxes', { state: { reuseTxRef: tx.transactionRef } });
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 py-14 px-6">
        <div className="max-w-2xl mx-auto">
          <AppStateView
            variant="empty"
            title={isBn ? 'অ্যাকাউন্ট ড্যাশবোর্ড দেখতে লগইন করুন' : 'Login to view your account dashboard'}
            description={
              isBn
                ? 'লগইন ছাড়া কোনো নমুনা করদাতার তথ্য বা লেনদেন দেখানো হয় না। আপনি ওয়াক-ইন হিসেবে কর প্রদান করতে পারেন।'
                : 'Sample taxpayer records, beneficiaries, and drafts stay isolated behind login. You can still make a walk-in tax payment.'
            }
            action={
              <div className="flex flex-wrap justify-center gap-3">
                {!PUBLIC_PREVIEW && (
                  <AppButton actionType="primary" startIcon={<LogIn size={16} />} onClick={() => navigate('/login?returnTo=/dashboard')}>
                    {t('signIn')}
                  </AppButton>
                )}
                <AppButton actionType="secondary" surface="outlined" onClick={() => navigate('/all-taxes', { state: { walkInConfirmed: true } })}>
                  {isBn ? 'ওয়াক-ইন পেমেন্ট করুন' : 'Continue as Walk-In Taxpayer'}
                </AppButton>
              </div>
            }
          />
        </div>
      </div>
    );
  }

  const nonGiftDraftsCount = drafts.filter((d) => d.category !== 'gift_tax').length;
  const activeRecipientNotif = selectedReceipt?.recipientMode
    ? notifications.find((n) => n.id === selectedReceipt.notificationId || (n.kind === 'recipient' && n.targetRef === selectedReceipt.tx.transactionRef))
    : undefined;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 py-6 sm:py-10 px-3 sm:px-6 lg:px-12">
      <div className="max-w-[1300px] mx-auto space-y-8">
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-4 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-3 sm:gap-5 min-w-0 w-full">
            <div className="w-12 h-12 sm:w-16 sm:h-16 shrink-0 rounded-2xl bg-[#2c5ead] text-white flex items-center justify-center font-bold text-xl sm:text-2xl shadow-md">
              {user.name.charAt(0)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <h1 className="text-xl sm:text-2xl font-bold break-words">{user.name}</h1>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-sm font-semibold">
                  {isBn ? 'নমুনা করদাতা' : 'Sample taxpayer'}
                </span>
              </div>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 break-words">
                TIN: <strong className="font-mono text-[#2c5ead] dark:text-blue-400">{maskTinForDisplay(user.tin)}</strong> · {user.circle} · {user.zone}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <AppButton actionType="secondary" surface="outlined" size="small" startIcon={<User size={16} />} onClick={() => navigate('/profile')} sx={{ borderRadius: '12px', px: 2, py: 1.25 }}>
              {t('profile') || 'View Profile'}
            </AppButton>
            <AppButton actionType="primary" size="small" previewRestricted startIcon={<Plus size={16} />} onClick={() => navigate('/all-taxes')} sx={{ borderRadius: '12px', px: 2, py: 1.25 }}>
              {isBn ? 'নতুন কর পরিশোধ' : 'New Tax Payment'}
            </AppButton>
            <AppButton actionType="secondary" surface="soft" size="small" onClick={() => navigate('/beneficiaries')} sx={{ borderRadius: '12px', px: 2, py: 1.25 }}>
              {t('beneficiaries')}
            </AppButton>
            <AppButton actionType="secondary" surface="soft" size="small" startIcon={<Award size={16} />} onClick={() => navigate('/certificates')} sx={{ borderRadius: '12px', px: 2, py: 1.25 }}>
              {isBn ? 'সনদসমূহ' : 'Certificates'}
            </AppButton>
            <AppButton actionType="secondary" surface="soft" size="small" startIcon={<Bell size={16} />} onClick={() => navigate('/notifications')} sx={{ borderRadius: '12px', px: 2, py: 1.25 }}>
              {t('notifications')}{unreadNotificationCount > 0 ? ` (${unreadNotificationCount})` : ''}
            </AppButton>
          </div>
        </div>

        <DashboardMetrics
          totalPaid={yearMetrics.totalPaid}
          completedChallansCount={yearMetrics.completedChallansCount}
          draftsCount={nonGiftDraftsCount}
          beneficiariesCount={beneficiaries.length}
          correctionsCount={corrections.length}
          selectedYear={yearMetrics.selectedYear}
          availableYears={availableYears}
          onYearChange={setSelectedAy}
          selfPaid={yearMetrics.selfPaid}
          paidForOthers={yearMetrics.paidForOthers}
          receivedTotal={yearMetrics.receivedTotal}
        />

        <DashboardCorrectionSummary
          corrections={corrections}
          unsolicitedReports={unsolicitedReports}
          accountEvents={accountEvents}
          drafts={drafts}
          eligibleWalkInTxs={eligibleWalkInTxs}
        />

        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 min-w-0 p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">{t('recentActivity')}</h3>
              <p className="text-sm text-slate-500">
                {isBn ? 'সাম্প্রতিক সম্পন্ন নমুনা কর চালান ও লেনদেন রেফারেন্স।' : 'Latest completed tax challans and transaction references.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <AppButton actionType="secondary" surface="outlined" size="small" endIcon={<ArrowRight size={14} />} onClick={() => navigate('/history?tab=activity')}>
                {t('unifiedActivityTab')}
              </AppButton>
              <AppButton actionType="secondary" surface="ghost" size="small" endIcon={<ArrowRight size={14} />} onClick={() => navigate('/history')} sx={{ color: 'primary.main', '&:hover': { bgcolor: 'action.hover', textDecoration: 'underline' } }}>
                {isBn ? 'সম্পূর্ণ ইতিহাস দেখুন' : 'View All History'}
              </AppButton>
            </div>
          </div>
          <RecentPaymentsTable
            transactions={transactions}
            receivedEntries={receivedEntries}
            corrections={corrections}
            beneficiaries={beneficiaries}
            userTin={user.tin}
            userName={user.name}
            isAuthenticated={isAuthenticated}
            onSelectTx={(tx, recipientMode, notificationId) => setSelectedReceipt({ tx, recipientMode, notificationId })}
          />
        </div>
      </div>

      <ReceiptModal
        open={Boolean(selectedReceipt)}
        onClose={() => setSelectedReceipt(null)}
        transaction={selectedReceipt?.tx ?? null}
        recipientViewMode={Boolean(selectedReceipt?.recipientMode)}
        isAuthenticated={isAuthenticated}
        onPayAgain={handlePayAgain}
        isRecordRead={activeRecipientNotif ? Boolean(activeRecipientNotif.readAt) : undefined}
        onToggleRead={activeRecipientNotif ? () => toggleNotificationRead(activeRecipientNotif.id) : undefined}
      />
    </div>
  );
};
