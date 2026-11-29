import React from 'react';
import { useTranslation } from 'react-i18next';
import { RotateCcw } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppDateRangeFilter, AppSelectField, type DateRangeFilterValue } from '../../design-system/forms';

interface NotificationsFiltersBarProps {
  readFilter: 'all' | 'unread';
  kindFilter: string;
  dateRange: DateRangeFilterValue;
  totalCount: number;
  unreadCount: number;
  onChangeReadFilter: (next: 'all' | 'unread') => void;
  onChangeKindFilter: (next: string) => void;
  onChangeDateRange: (next: DateRangeFilterValue) => void;
  onReset: () => void;
}

export const NotificationsFiltersBar: React.FC<NotificationsFiltersBarProps> = ({
  readFilter,
  kindFilter,
  dateRange,
  totalCount,
  unreadCount,
  onChangeReadFilter,
  onChangeKindFilter,
  onChangeDateRange,
  onReset,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const hasFilters = readFilter !== 'all' || kindFilter !== 'all' || Boolean(dateRange.from || dateRange.to);

  const kindOptions = [
    { value: 'all', label: isBn ? 'সকল ধরন' : 'All Event Types' },
    { value: 'payment', label: isBn ? 'পেমেন্ট' : 'Payments' },
    { value: 'recipient', label: isBn ? 'প্রাপ্ত পেমেন্ট' : 'Received Payments' },
    { value: 'correction', label: isBn ? 'সংশোধন' : 'Corrections' },
    { value: 'unsolicited', label: isBn ? 'অযাচিত প্রতিবেদন' : 'Unsolicited Reports' },
    { value: 'draft', label: isBn ? 'খসড়া' : 'Drafts' },
    { value: 'system', label: isBn ? 'অ্যাকাউন্ট / বাহ্যিক ঘটনা' : 'Account & Verified Events' },
  ];

  return (
    <div
      data-testid="notifications-filters-bar"
      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {([
            ['all', 'notifications-filter-all', `${t('allNotifications')} (${totalCount})`],
            ['unread', 'notifications-filter-unread', `${t('unreadNotifications')} (${unreadCount})`],
          ] as const).map(([value, testId, label]) =>
            readFilter === value ? (
              <AppButton key={value} actionType="primary" size="small" data-testid={testId} onClick={() => onChangeReadFilter(value)}>{label}</AppButton>
            ) : (
              <AppButton key={value} actionType="secondary" surface="outlined" size="small" data-testid={testId} onClick={() => onChangeReadFilter(value)}>{label}</AppButton>
            )
          )}
        </div>

        <div className="w-full sm:w-64">
          <AppSelectField
            label={t('notificationEventTypeLabel')}
            value={kindFilter}
            data-testid="notifications-filter-type"
            onChange={(e) => onChangeKindFilter(String(e.target.value))}
            options={kindOptions}
          />
        </div>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
        <div className="flex-1 min-w-0">
          <AppDateRangeFilter
            value={dateRange}
            onChange={onChangeDateRange}
            fromTestId="notifications-date-from"
            toTestId="notifications-date-to"
            clearTestId="notifications-date-clear"
          />
        </div>
        {hasFilters && (
          <div className="flex items-center shrink-0">
            <AppButton
              actionType="secondary"
              surface="ghost"
              size="small"
              data-testid="notifications-reset-filters"
              startIcon={<RotateCcw size={14} />}
              onClick={onReset}
            >
              {isBn ? 'ফিল্টার রিসেট' : 'Reset Filters'}
            </AppButton>
          </div>
        )}
      </div>
    </div>
  );
};
