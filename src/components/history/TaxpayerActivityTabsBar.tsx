import React from 'react';
import { AppButton } from '../../design-system/buttons';

export type HistoryTabKey = 'mine' | 'received' | 'activity' | 'corrections' | 'certificates' | 'ledger';

interface TaxpayerActivityTabsBarProps {
  effectiveTab: HistoryTabKey;
  isBn: boolean;
  onSwitchTab: (next: HistoryTabKey) => void;
}

/**
 * Exact V1 5-tab Activity navigation (A01-A07):
 * Transactions | Received payments | Tax journey | Issues & corrections | Receipts & certificates
 * Zero counts in tab labels and no Ledger tab (Tax ledger lives as a separate rail/page).
 */
export const TaxpayerActivityTabsBar: React.FC<TaxpayerActivityTabsBarProps> = ({
  effectiveTab,
  isBn,
  onSwitchTab,
}) => {
  const tabs: readonly [Exclude<HistoryTabKey, 'ledger'>, string, string][] = [
    ['mine', 'history-tab-mine', isBn ? 'লেনদেনসমূহ' : 'Transactions'],
    ['received', 'history-tab-received', isBn ? 'প্রাপ্ত পেমেন্ট' : 'Received payments'],
    ['activity', 'history-tab-activity', isBn ? 'কর যাত্রা' : 'Tax journey'],
    ['corrections', 'history-tab-corrections', isBn ? 'সমস্যা ও সংশোধন' : 'Issues & corrections'],
    ['certificates', 'history-tab-certificates', isBn ? 'রসিদ ও সনদপত্র' : 'Receipts & certificates'],
  ];

  return (
    <nav
      data-testid="history-view-tabs"
      aria-label={isBn ? 'লেনদেনের বিভাগ' : 'Activity sections'}
      className="inline-flex flex-wrap gap-2"
    >
      {tabs.map(([tabKey, testId, label]) =>
        effectiveTab === tabKey ? (
          <AppButton
            key={tabKey}
            actionType="primary"
            size="small"
            data-testid={testId}
            aria-current="page"
            onClick={() => onSwitchTab(tabKey)}
          >
            {label}
          </AppButton>
        ) : (
          <AppButton
            key={tabKey}
            actionType="secondary"
            surface="outlined"
            size="small"
            data-testid={testId}
            onClick={() => onSwitchTab(tabKey)}
          >
            {label}
          </AppButton>
        )
      )}
    </nav>
  );
};
