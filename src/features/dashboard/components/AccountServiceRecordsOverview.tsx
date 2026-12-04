import React from 'react';
import { formatTakaAmount } from '../../../components/payments/transactionDisplayUtils';
import { AppButton } from '../../../design-system/buttons';
import type { PaymentTransaction } from '../../../types/tax';
import {
  ACCOUNT_SERVICE_LABELS,
  getNextActionDescription,
  type AccountServiceNextAction,
  type AccountServiceSummary,
} from '../accountServiceRecordsLogic';

interface AccountServiceRecordsOverviewProps {
  summary: AccountServiceSummary;
  nextActions: readonly AccountServiceNextAction[];
  isBn: boolean;
  onOpenRecord: (tx: PaymentTransaction, recipientMode: boolean, notificationId?: string) => void;
  onBrowseServices?: () => void;
}

export const AccountServiceRecordsOverview: React.FC<AccountServiceRecordsOverviewProps> = ({
  summary,
  nextActions,
  isBn,
  onOpenRecord,
  onBrowseServices,
}) => {

  const kpiCards = [
    {
      key: 'records',
      title: isBn ? 'সেবার রেকর্ড' : 'Service records',
      value: String(summary.totalCount),
      detail: isBn ? `৮টি সেবার মধ্যে ${summary.distinctCoreServices}টি` : `${summary.distinctCoreServices} of 8 service types`,
    },
    {
      key: 'income',
      title: isBn ? 'আয়কর রেকর্ড' : 'Income-tax records',
      value: summary.hasIncomeTax ? `৳ ${formatTakaAmount(summary.incomeTaxMinor / 100)}` : '—',
      detail: isBn ? 'সাত ধরনের আয়কর সেবা' : 'Seven income-tax service types',
    },
    {
      key: 'travel',
      title: isBn ? 'ভ্রমণ কর রেকর্ড' : 'Travel-tax records',
      value: summary.hasTravelTax ? `৳ ${formatTakaAmount(summary.travelTaxMinor / 100)}` : '—',
      detail: isBn ? 'আয়করের হিসাব থেকে পৃথক' : 'Separate from income-tax amounts',
    },
    {
      key: 'attention',
      title: isBn ? 'অন্যান্য অবস্থা' : 'Other statuses',
      value: String(summary.attentionCount),
      detail: isBn ? 'অপেক্ষমাণ বা ব্যর্থ রেকর্ড' : 'Pending or failed records',
    },
  ];

  return (
    <div className="space-y-4">
      <div data-testid="dashboard-service-kpi-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {kpiCards.map((card) => (
          <div key={card.key} className="rounded-xl border border-citizen-border dark:border-slate-800 bg-citizen-surface-subtle dark:bg-slate-800/40 p-3.5 space-y-1">
            <div className="text-sm font-medium text-citizen-muted dark:text-slate-400">{card.title}</div>
            <div className="text-xl font-bold text-citizen-text dark:text-white taxpay-type-financial">{card.value}</div>
            <div className="text-sm text-citizen-muted dark:text-slate-400">{card.detail}</div>
          </div>
        ))}
      </div>

      <div data-testid="dashboard-service-next-steps" className="space-y-2.5">
        <h3 className="text-base font-semibold text-citizen-text dark:text-white">
          {isBn ? 'আপনার কার্যক্রমের ভিত্তিতে পরবর্তী পদক্ষেপ' : 'Next steps from your activity'}
        </h3>
        <ul className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {nextActions.map((action) => {
            const svcLabel = action.serviceKey
              ? ACCOUNT_SERVICE_LABELS[action.serviceKey][isBn ? 'bn' : 'en']
              : (isBn ? 'সব কর সেবা' : 'Tax services');
            return (
              <li key={action.id} className="flex flex-col justify-between gap-3 rounded-xl border border-citizen-border dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-citizen-text dark:text-white">{svcLabel}</div>
                  <p className="text-sm text-citizen-muted dark:text-slate-400 leading-snug">{getNextActionDescription(action, isBn)}</p>
                </div>
                <div>
                  <AppButton
                    actionType="secondary"
                    surface="outlined"
                    size="small"
                    onClick={() =>
                      action.kind === 'review' && action.row
                        ? onOpenRecord(action.row.sourceTx, action.row.role === 'recipient', action.row.notificationId)
                        : onBrowseServices?.()
                    }
                  >
                    {action.kind === 'review'
                      ? (isBn ? 'এই রেকর্ড দেখুন' : 'View this record')
                      : (isBn ? 'সেবার বিকল্প দেখুন' : 'View service options')}
                  </AppButton>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
};
