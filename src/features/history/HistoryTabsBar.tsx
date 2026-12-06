import React from 'react';
import { useTranslation } from 'react-i18next';
import { AppButton } from '../../design-system/buttons';

export type HistoryTabKey = 'mine' | 'received' | 'activity' | 'ledger';

interface HistoryTabsBarProps {
  effectiveTab: HistoryTabKey;
  mineCount: number;
  receivedCount: number;
  activityCount: number;
  ledgerCount: number;
  isBn: boolean;
  onSwitchTab: (next: HistoryTabKey) => void;
}

export const HistoryTabsBar: React.FC<HistoryTabsBarProps> = ({
  effectiveTab,
  mineCount,
  receivedCount,
  activityCount,
  ledgerCount,
  isBn,
  onSwitchTab,
}) => {
  const { t } = useTranslation();

  return (
    <div data-testid="history-view-tabs" className="inline-flex flex-wrap gap-2">
      {([
        ['mine', 'history-tab-mine', isBn ? `আমার পেমেন্ট (${mineCount})` : `My Payments (${mineCount})`],
        ['received', 'history-tab-received', isBn ? `প্রাপ্ত পেমেন্ট (${receivedCount})` : `Received Payments (${receivedCount})`],
        ['activity', 'history-tab-activity', `${t('unifiedActivityTab')} (${activityCount})`],
        ['ledger', 'history-tab-ledger', `${isBn ? 'কর লেজার' : 'Tax Ledger'} (${ledgerCount})`],
      ] as const).map(([tabKey, testId, label]) =>
        effectiveTab === tabKey ? (
          <AppButton key={tabKey} actionType="primary" size="small" data-testid={testId} onClick={() => onSwitchTab(tabKey)}>
            {label}
          </AppButton>
        ) : (
          <AppButton key={tabKey} actionType="secondary" surface="outlined" size="small" data-testid={testId} onClick={() => onSwitchTab(tabKey)}>
            {label}
          </AppButton>
        )
      )}
    </div>
  );
};
