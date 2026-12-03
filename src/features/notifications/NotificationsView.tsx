import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, LogIn, RefreshCw } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppSkeleton, AppStateView } from '../../design-system/feedback';
import { isDateWithinInclusiveRange, type DateRangeFilterValue } from '../../design-system/forms';
import { useApp } from '../../shared/AppContext';
import { PUBLIC_PREVIEW } from '../../shared/previewMode';
import type { AppNotification } from '../../types/tax';
import { NotificationItemCard } from './NotificationItemCard';
import { NotificationsFiltersBar } from './NotificationsFiltersBar';

const INITIAL_DATE_RANGE: DateRangeFilterValue = { from: '', to: '' };

export const NotificationsView: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const {
    isAuthenticated,
    notifications,
    unreadNotificationCount,
    notificationsError,
    retryLoadNotifications,
    markNotificationRead,
    toggleNotificationRead,
    markAllNotificationsRead,
  } = useApp();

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
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 py-14 px-6">
        <div className="max-w-2xl mx-auto">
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
        </div>
      </div>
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
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 py-10 px-6 lg:px-12">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <h1 className="taxpay-type-h1 font-bold flex items-center gap-2">
              <Bell className="text-[#2c5ead] dark:text-blue-400" size={26} />
              <span>{t('notifications')}</span>
              {unreadNotificationCount > 0 && (
                <span data-testid="notifications-unread-badge" className="px-2.5 py-0.5 rounded-full bg-[#2c5ead] text-white text-sm font-mono">
                  {unreadNotificationCount}
                </span>
              )}
            </h1>
            <p className="text-sm text-slate-500">
              {isBn
                ? 'আপনার অ্যাকাউন্টের পেমেন্ট, প্রাপ্ত পেমেন্ট, খসড়া, সংশোধন ও যাচাইকৃত ঘটনার হালনাগাদ।'
                : 'Account-isolated payment confirmations, recipient notices, drafts, corrections, and verified events.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <AppButton actionType="secondary" surface="outlined" size="small" startIcon={<RefreshCw size={14} />} onClick={() => { retryLoadNotifications(); setIsLoading(true); }}>
              {t('refreshAction')}
            </AppButton>
            <AppButton
              actionType="secondary"
              surface="soft"
              size="small"
              data-testid="notifications-mark-all"
              disabled={unreadNotificationCount === 0}
              startIcon={<CheckCheck size={14} />}
              onClick={markAllNotificationsRead}
            >
              {t('markAllAsRead')}
            </AppButton>
          </div>
        </div>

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
          <AppStateView
            variant="error"
            title={t('notificationsLoadErrorTitle')}
            description={t('notificationsLoadErrorDesc')}
            onRetry={() => { retryLoadNotifications(); setIsLoading(true); }}
            retryLabel={t('retryAction')}
          />
        ) : isLoading ? (
          <div data-testid="notifications-loading">
            <AppSkeleton variant="card" count={3} />
          </div>
        ) : filtered.length === 0 ? (
          <AppStateView
            variant="empty"
            title={emptyTitle}
            description={emptyDesc}
            action={
              hasActiveFilters ? (
                <AppButton actionType="secondary" surface="outlined" size="small" onClick={resetFilters}>
                  {isBn ? 'ফিল্টার রিসেট' : 'Reset Filters'}
                </AppButton>
              ) : undefined
            }
          />
        ) : (
          <div className="space-y-3" data-testid="notifications-list">
            {filtered.map((item) => (
              <NotificationItemCard
                key={item.id}
                item={item}
                onMarkRead={markNotificationRead}
                onToggleRead={toggleNotificationRead}
                onOpenTarget={handleOpenTarget}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
