import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, LogIn, RefreshCw } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppSkeleton, AppStateView } from '../../design-system/feedback';
import { isDateWithinInclusiveRange, type DateRangeFilterValue } from '../../design-system/forms';
import { AppPageContainer, AppPageHeader } from '../../design-system/layout';
import { ConnectedSourceStateView } from '../../components/ConnectedSourceStateView';
import { useApp } from '../../shared/AppContext';
import { PUBLIC_PREVIEW } from '../../shared/previewMode';
import { useV1DashboardRead } from '../../shared/v1Backend/useV1DashboardRead';
import type { AppNotification } from '../../types/tax';
import { NotificationItemCard } from './NotificationItemCard';
import { NotificationsFiltersBar } from './NotificationsFiltersBar';

const INITIAL_DATE_RANGE: DateRangeFilterValue = { from: '', to: '' };

export const NotificationsView: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const {
    isAuthenticated, activeScope, notifications, unreadNotificationCount, notificationsError,
    retryLoadNotifications, markNotificationRead, toggleNotificationRead, markAllNotificationsRead,
  } = useApp();
  const v1Read = useV1DashboardRead(isAuthenticated && !PUBLIC_PREVIEW, activeScope);
  const isConnected = v1Read.isConnectedMode;

  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [kindFilter, setKindFilter] = useState<string>('all');
  const [dateRange, setDateRange] = useState<DateRangeFilterValue>(INITIAL_DATE_RANGE);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isLoading) return undefined;
    const timer = setTimeout(() => setIsLoading(false), 180);
    return () => clearTimeout(timer);
  }, [isLoading]);

  const hasActiveFilters = filter !== 'all' || kindFilter !== 'all' || Boolean(dateRange.from || dateRange.to);

  const filtered = useMemo(() => {
    return notifications.filter((n) => {
      if (filter === 'unread' && n.readAt) return false;
      if (kindFilter !== 'all' && n.kind !== kindFilter) return false;
      if (!isDateWithinInclusiveRange(n.createdAt, dateRange)) return false;
      return true;
    });
  }, [dateRange, filter, kindFilter, notifications]);

  const resetFilters = () => {
    setFilter('all');
    setKindFilter('all');
    setDateRange(INITIAL_DATE_RANGE);
  };

  if (!isAuthenticated) {
    return (
      <AppPageContainer innerClassName="max-w-2xl py-8">
        <AppStateView
          variant="empty"
          title={t('notificationsSignInRequired')}
          description={
            isBn
              ? 'লগইন না করলে কোনো ব্যক্তিগত বিজ্ঞপ্তি প্রদর্শিত হয় না।'
              : 'Account notifications remain isolated behind TIN authentication.'
          }
          action={
            !PUBLIC_PREVIEW ? (
              <AppButton actionType="primary" startIcon={<LogIn size={16} />} onClick={() => navigate('/login?returnTo=/notifications')}>
                {t('signIn')}
              </AppButton>
            ) : undefined
          }
        />
      </AppPageContainer>
    );
  }

  const handleOpenTarget = (item: AppNotification) => {
    if (!item.readAt) markNotificationRead(item.id);
    if (item.targetRoute) navigate(item.targetRoute);
  };

  const emptyTitle =
    notifications.length === 0
      ? t('noNotificationsTitle')
      : filter === 'unread' && kindFilter === 'all' && !dateRange.from && !dateRange.to
        ? t('noUnreadNotificationsTitle')
        : t('noFilteredNotificationsTitle');

  const emptyDesc =
    notifications.length === 0
      ? t('noNotificationsDesc')
      : filter === 'unread' && kindFilter === 'all' && !dateRange.from && !dateRange.to
        ? t('noUnreadNotificationsDesc')
        : t('noFilteredNotificationsDesc');

  return (
    <AppPageContainer>
      <AppPageHeader
        icon={<Bell size={26} />}
        title={t('notifications')}
        badge={
          !isConnected && unreadNotificationCount > 0 ? (
            <span data-testid="notifications-unread-badge" className="px-2.5 py-0.5 rounded-full bg-citizen-primary text-white text-sm font-normal tabular-nums">
              {unreadNotificationCount}
            </span>
          ) : undefined
        }
        subtitle={
          isBn
            ? 'আপনার অ্যাকাউন্টের পেমেন্ট, প্রাপ্ত পেমেন্ট, খসড়া, সংশোধন ও যাচাইকৃত ঘটনার হালনাগাদ।'
            : 'Account-isolated payment confirmations, recipient notices, drafts, corrections, and verified events.'
        }
        actions={
          !isConnected ? (
            <>
              <AppButton actionType="secondary" surface="outlined" size="small" startIcon={<RefreshCw size={14} />} onClick={() => { retryLoadNotifications(); setIsLoading(true); }}>
                {t('refreshAction')}
              </AppButton>
              <AppButton actionType="secondary" surface="soft" size="small" data-testid="notifications-mark-all" disabled={unreadNotificationCount === 0} startIcon={<CheckCheck size={14} />} onClick={markAllNotificationsRead}>
                {t('markAllAsRead')}
              </AppButton>
            </>
          ) : undefined
        }
      />

        {isConnected ? (
          <ConnectedSourceStateView
            state={v1Read.connectedState !== 'ready' ? v1Read.connectedState : 'unavailable'}
            resource="notifications"
            errorReason={v1Read.errorReason}
            onRetry={v1Read.retryConnectedRead}
            onLogin={() => navigate('/login?returnTo=/notifications')}
          />
        ) : (
          <>
            <NotificationsFiltersBar
              readFilter={filter}
              kindFilter={kindFilter}
              dateRange={dateRange}
              totalCount={notifications.length}
              unreadCount={unreadNotificationCount}
              onChangeReadFilter={setFilter}
              onChangeKindFilter={setKindFilter}
              onChangeDateRange={setDateRange}
              onReset={resetFilters}
            />
            {notificationsError ? (
              <AppStateView variant="error" title={t('notificationsLoadErrorTitle')} description={t('notificationsLoadErrorDesc')} onRetry={() => { retryLoadNotifications(); setIsLoading(true); }} retryLabel={t('retryAction')} />
            ) : isLoading ? (
              <div data-testid="notifications-loading"><AppSkeleton variant="card" count={3} /></div>
            ) : filtered.length === 0 ? (
              <AppStateView variant="empty" title={emptyTitle} description={emptyDesc} action={hasActiveFilters ? <AppButton actionType="secondary" surface="outlined" size="small" onClick={resetFilters}>{isBn ? 'ফিল্টার রিসেট' : 'Reset Filters'}</AppButton> : undefined} />
            ) : (
              <div className="space-y-3" data-testid="notifications-list">
                {filtered.map((item) => (
                  <NotificationItemCard key={item.id} item={item} onMarkRead={markNotificationRead} onToggleRead={toggleNotificationRead} onOpenTarget={handleOpenTarget} />
                ))}
              </div>
            )}
          </>
        )}
    </AppPageContainer>
  );
};
