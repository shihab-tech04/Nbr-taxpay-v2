import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, LogIn, Plus } from 'lucide-react';
import { useApp } from '../../shared/AppContext';
import { listEligibleWalkInTransactions } from '../../shared/walkInClaim';
import { ReceiptModal } from '../../components/ReceiptModal';
import { PaymentTransaction } from '../../types/tax';
import { AppButton } from '../../design-system/buttons';
import { AppStateView } from '../../design-system/feedback';
import { PUBLIC_PREVIEW } from '../../shared/previewMode';
import { maskTinForDisplay } from '../../shared/tinDisplay';
import { DashboardMetrics } from './components/DashboardMetrics';
import { DashboardCorrectionSummary } from './components/DashboardCorrectionSummary';
import { DashboardRecipientsSection } from './components/DashboardRecipientsSection';
import { DashboardTaxJourneySection } from './components/DashboardTaxJourneySection';
import { DashboardAccountServiceRecords } from './components/DashboardAccountServiceRecords';
import { RecentPaymentsTable } from './components/RecentPaymentsTable';
import { collectDashboardAssessmentYears, computeDashboardMetricsForYear, resolveDefaultDashboardAssessmentYear } from './dashboardMetricsLogic';
import { computeDashboardOverviewProjections, formatTaxpayerGreeting } from './dashboardOverviewLogic';

export const DashboardView: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const {
    user, activeScope, isAuthenticated, transactions, receivedPayments, beneficiaries, drafts,
    corrections, unsolicitedReports, accountEvents, notifications, notificationsError, retryLoadNotifications, markNotificationRead, toggleNotificationRead,
  } = useApp();
  const [selectedReceipt, setSelectedReceipt] = useState<{ tx: PaymentTransaction; recipientMode?: boolean; notificationId?: string; scope: string } | null>(null);
  const [selectedAy, setSelectedAy] = useState<string | null>(null);

  const eligibleWalkInTxs = useMemo(
    () => (isAuthenticated && user.tin ? listEligibleWalkInTransactions(user.tin, user.phone, undefined, transactions) : []),
    [isAuthenticated, transactions, user.phone, user.tin]
  );
  const receivedEntries = useMemo(
    () => (isAuthenticated && !PUBLIC_PREVIEW ? receivedPayments : []),
    [isAuthenticated, receivedPayments]
  );
  const availableYears = useMemo(
    () => collectDashboardAssessmentYears(transactions, receivedEntries, activeScope),
    [activeScope, receivedEntries, transactions]
  );
  const defaultAy = useMemo(
    () => resolveDefaultDashboardAssessmentYear(transactions, availableYears, activeScope, receivedEntries),
    [activeScope, availableYears, receivedEntries, transactions]
  );
  const activeAy = selectedAy && availableYears.includes(selectedAy) ? selectedAy : defaultAy;
  const yearMetrics = useMemo(
    () => computeDashboardMetricsForYear({ activeScope, userTin: user.tin, transactions, receivedEntries, selectedYear: activeAy }),
    [activeAy, activeScope, receivedEntries, transactions, user.tin]
  );
  const overviewProjections = useMemo(
    () => computeDashboardOverviewProjections({ activeScope, userTin: user.tin, transactions, beneficiaries, selectedYear: activeAy, language: isBn ? 'bn' : 'en', t }),
    [activeAy, activeScope, beneficiaries, isBn, t, transactions, user.tin]
  );

  const handleOpenRecord = (tx: PaymentTransaction, recipientMode = false, notificationId?: string) => {
    if (recipientMode && notificationId) markNotificationRead(notificationId);
    setSelectedReceipt({ tx, recipientMode, notificationId, scope: activeScope });
  };

  const handlePayAgain = (tx: PaymentTransaction) => {
    if (tx.status !== 'Completed') return;
    setSelectedReceipt(null);
    navigate(tx.category === 'gift_tax' ? '/gift-tax' : tx.category === 'travel_tax' ? '/travel-tax' : '/all-taxes', { state: { reuseTxRef: tx.transactionRef } });
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-citizen-bg dark:bg-slate-950 text-citizen-text dark:text-slate-100 py-14 px-6">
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

  const greeting = formatTaxpayerGreeting(isBn ? 'bn' : 'en', new Date().getHours(), user.name, true);
  const nonGiftDraftsCount = drafts.filter((d) => d.category !== 'gift_tax').length;
  const scopedSelectedReceipt = selectedReceipt?.scope === activeScope ? selectedReceipt : null;
  const activeRecipientNotif = scopedSelectedReceipt?.recipientMode
    ? notifications.find((n) => n.id === scopedSelectedReceipt.notificationId || (n.kind === 'recipient' && n.targetRef === scopedSelectedReceipt.tx.transactionRef))
    : undefined;
  const loadState = notificationsError ? 'error' : 'ready';

  return (
    <div className="min-h-screen bg-citizen-bg dark:bg-slate-950 text-citizen-text dark:text-slate-100 py-6 sm:py-8 px-3 sm:px-6 lg:px-10">
      <div className="max-w-7xl mx-auto space-y-6 pb-8">
        <section data-testid="dashboard-greeting" aria-label={isBn ? 'স্বাগতম' : 'Welcome'} className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 px-0.5">
          <div className="space-y-1 min-w-0">
            <p className="text-sm text-citizen-muted dark:text-slate-400">{greeting.salutation}</p>
            <p className="text-lg font-semibold text-citizen-text dark:text-white break-words">{greeting.welcome}</p>
            <p className="text-sm text-citizen-muted dark:text-slate-400 break-words">
              TIN: <strong className="font-mono text-taxpay-primary dark:text-blue-400">{maskTinForDisplay(user.tin)}</strong> · {user.circle} · {user.zone} · {isBn ? 'নমুনা করদাতা' : 'Sample taxpayer'}
            </p>
          </div>
          <AppButton actionType="primary" geometry="action" startIcon={<Plus size={18} />} onClick={() => navigate('/all-taxes')}>
            {isBn ? 'নতুন কর পরিশোধ' : 'New Tax Payment'}
          </AppButton>
        </section>

        <div data-testid="taxpayer-overview-bento" className="space-y-6">
          <DashboardMetrics
            totalPaid={yearMetrics.totalPaid} completedChallansCount={yearMetrics.completedChallansCount}
            draftsCount={nonGiftDraftsCount} beneficiariesCount={beneficiaries.length} correctionsCount={corrections.length}
            selectedYear={yearMetrics.selectedYear} availableYears={availableYears} onYearChange={setSelectedAy}
            selfPaid={yearMetrics.selfPaid} paidForOthers={yearMetrics.paidForOthers} receivedTotal={yearMetrics.receivedTotal}
            serviceBreakdown={overviewProjections.serviceBreakdown} largestServiceShare={overviewProjections.largestServiceShare}
            latestPayment={overviewProjections.latestPayment} loadState={loadState} onRetry={retryLoadNotifications}
          />
          <DashboardCorrectionSummary corrections={corrections} unsolicitedReports={unsolicitedReports} accountEvents={accountEvents} drafts={drafts} eligibleWalkInTxs={eligibleWalkInTxs} />
          <DashboardRecipientsSection totalPaid={yearMetrics.totalPaid} selfPaid={yearMetrics.selfPaid} paidForOthers={yearMetrics.paidForOthers} topBeneficiaries={overviewProjections.topBeneficiaries} />
          <DashboardTaxJourneySection items={overviewProjections.journeyItems} onSelectTransaction={(tx) => handleOpenRecord(tx, false)} />
          <DashboardAccountServiceRecords transactions={transactions} receivedEntries={[]} activeScope={activeScope} notifications={notifications} loadState={loadState} onRetry={retryLoadNotifications} onOpenRecord={handleOpenRecord} onBrowseServices={() => navigate('/all-taxes')} />
        </div>

        <section className="bg-citizen-surface dark:bg-slate-900 rounded-2xl shadow-sm border border-citizen-border dark:border-slate-800 min-w-0 p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="taxpay-type-h3 font-semibold text-citizen-text dark:text-white">{t('recentActivity')}</h2>
              <p className="text-sm text-citizen-muted dark:text-slate-400">
                {isBn ? `করবর্ষ ${activeAy} এবং প্রাপ্ত পেমেন্ট নিবন্ধনের রেকর্ড।` : `Payer records for AY ${activeAy} and dedicated received-payment notice register.`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <AppButton actionType="secondary" surface="outlined" size="small" endIcon={<ArrowRight size={14} />} onClick={() => navigate('/history?tab=activity')}>
                {t('unifiedActivityTab')}
              </AppButton>
              <AppButton actionType="secondary" surface="ghost" size="small" endIcon={<ArrowRight size={14} />} onClick={() => navigate('/history')}>
                {isBn ? 'সম্পূর্ণ ইতিহাস দেখুন' : 'View All History'}
              </AppButton>
            </div>
          </div>
          <RecentPaymentsTable
            transactions={transactions}
            receivedEntries={receivedEntries}
            corrections={corrections}
            beneficiaries={beneficiaries}
            notifications={notifications}
            selectedYear={activeAy}
            userTin={user.tin}
            userName={user.name}
            isAuthenticated={isAuthenticated}
            onSelectTx={handleOpenRecord}
          />
        </section>
      </div>

      <ReceiptModal
        open={Boolean(scopedSelectedReceipt)}
        onClose={() => setSelectedReceipt(null)}
        transaction={scopedSelectedReceipt?.tx ?? null}
        recipientViewMode={Boolean(scopedSelectedReceipt?.recipientMode)}
        isAuthenticated={isAuthenticated}
        activeRecipientTin={user.tin}
        onPayAgain={handlePayAgain}
        isRecordRead={activeRecipientNotif ? Boolean(activeRecipientNotif.readAt) : undefined}
        onToggleRead={activeRecipientNotif ? () => toggleNotificationRead(activeRecipientNotif.id) : undefined}
      />
    </div>
  );
};
