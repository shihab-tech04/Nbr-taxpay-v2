import React from 'react';
import { ArrowRight } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';

interface DashboardRecentFallbackCardProps {
  title: string;
  subtitle: string;
  unifiedActivityLabel: string;
  viewAllLabel: string;
  tableState: 'loading' | 'error' | 'unlinked' | 'unauthorized';
  isBn: boolean;
  onNavigateActivity: () => void;
  onNavigateHistory: () => void;
  onRetry: () => void;
}

export const DashboardRecentFallbackCard: React.FC<DashboardRecentFallbackCardProps> = ({
  title,
  subtitle,
  unifiedActivityLabel,
  viewAllLabel,
  tableState,
  isBn,
  onNavigateActivity,
  onNavigateHistory,
  onRetry,
}) => (
  <section className="taxpay-card-flat min-w-0 p-5 sm:p-6 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h2 className="taxpay-type-h3 text-citizen-text">{title}</h2>
        <p className="text-sm text-citizen-muted">{subtitle}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <AppButton actionType="secondary" surface="outlined" size="small" endIcon={<ArrowRight size={14} />} onClick={onNavigateActivity}>
          {unifiedActivityLabel}
        </AppButton>
        <AppButton actionType="secondary" surface="ghost" size="small" endIcon={<ArrowRight size={14} />} onClick={onNavigateHistory}>
          {viewAllLabel}
        </AppButton>
      </div>
    </div>
    <div role={tableState === 'error' || tableState === 'unauthorized' ? 'alert' : 'status'} data-testid="dashboard-recent-table-state" className="taxpay-surface-subtle p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
      <span className="text-citizen-text font-normal">
        {tableState === 'loading'
          ? (isBn ? 'সাম্প্রতিক কার্যক্রম লোড হচ্ছে…' : 'Loading recent activity…')
          : tableState === 'error'
            ? (isBn ? 'সাম্প্রতিক কার্যক্রম লোড করা যায়নি।' : 'Could not load recent activity.')
            : tableState === 'unlinked'
              ? (isBn ? 'টিআইএন প্রোফাইল যুক্ত না থাকায় রেকর্ড অনুপলব্ধ।' : 'Recent records unavailable until taxpayer profile is linked.')
              : (isBn ? 'পুনরায় লগইন প্রয়োজন।' : 'Session expired — login required.')}
      </span>
      {tableState === 'error' && (
        <AppButton actionType="secondary" surface="outlined" size="small" onClick={onRetry}>
          {isBn ? 'আবার চেষ্টা করুন' : 'Retry'}
        </AppButton>
      )}
    </div>
  </section>
);
