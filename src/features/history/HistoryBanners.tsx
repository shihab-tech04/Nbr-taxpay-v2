import React from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle, Link2 } from 'lucide-react';
import { formatChallanDisplay, isZeroTaxRecord } from '../../components/payments/transactionDisplayUtils';
import { AppButton } from '../../design-system/buttons';
import type { PaymentTransaction } from '../../types/tax';

interface HistoryBannersProps {
  linkedRef: string;
  linkedRefTx: PaymentTransaction | null;
  onSelectTx: (tx: PaymentTransaction) => void;
  onClearParams: () => void;
  claimRef: string | null;
  isAuthenticated: boolean;
  pendingWalkInTx: PaymentTransaction | null;
  eligibleWalkInTxs: readonly PaymentTransaction[];
  claimError: string | null;
  onClearClaimError: () => void;
  onExplicitClaim: () => void;
  onClaimEligibleTx: (tx: PaymentTransaction) => void;
  onDismissEligibleTx: (transactionRef: string) => void;
}

export const HistoryBanners: React.FC<HistoryBannersProps> = ({
  linkedRef,
  linkedRefTx,
  onSelectTx,
  onClearParams,
  claimRef,
  isAuthenticated,
  pendingWalkInTx,
  eligibleWalkInTxs,
  claimError,
  onClearClaimError,
  onExplicitClaim,
  onClaimEligibleTx,
  onDismissEligibleTx,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const remainingEligible = eligibleWalkInTxs.filter((tx) => tx.transactionRef !== pendingWalkInTx?.transactionRef);

  return (
    <>
      {linkedRef && !linkedRefTx && (
        <div role="alert" data-testid="history-ref-inaccessible" className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-sm text-amber-800 dark:text-amber-200 flex items-center justify-between gap-2">
          <span>{isBn ? `সংযুক্ত লেনদেন (${linkedRef}) বর্তমান অ্যাকাউন্টে উপলব্ধ নয় বা অনুমোদিত নয়।` : `Linked record (${linkedRef}) is unavailable or does not belong to the active account.`}</span>
          <AppButton actionType="secondary" size="small" onClick={onClearParams}>{isBn ? 'সকল দেখুন' : 'Show All'}</AppButton>
        </div>
      )}
      {linkedRef && linkedRefTx && (
        <div data-testid="history-deeplink-banner" className="p-3 rounded-xl bg-[#eaf2ff] dark:bg-blue-950/30 border border-[#cfe0f8] dark:border-blue-800 text-sm flex flex-wrap items-center justify-between gap-2">
          <span>{isBn ? `বিজ্ঞপ্তি থেকে সংযুক্ত রেকর্ড: ${linkedRefTx.transactionRef}` : `Opened from notification: ${linkedRefTx.transactionRef}`}</span>
          <div className="flex items-center gap-2">
            <AppButton actionType="secondary" size="small" onClick={() => onSelectTx(linkedRefTx)}>{isBn ? 'রসিদ দেখুন' : 'Open Receipt'}</AppButton>
            <AppButton actionType="secondary" size="small" onClick={onClearParams}>{isBn ? 'ফিল্টার সরান' : 'Clear Filter'}</AppButton>
          </div>
        </div>
      )}
      {(claimError || (isAuthenticated && Boolean(claimRef) && !pendingWalkInTx)) && (
        <div role="alert" data-testid="walkin-claim-error" className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-sm text-rose-700 dark:text-rose-300 flex items-center justify-between gap-2">
          <span>{claimError || (isBn ? 'ভুল, মেয়াদোত্তীর্ণ বা ইতিমধ্যে দাবিকৃত ওয়াক-ইন রেফারেন্স।' : 'Claim rejected: invalid, stale, or already claimed walk-in reference.')}</span>
          <AppButton actionType="secondary" size="small" onClick={onClearClaimError}>{t('cancel')}</AppButton>
        </div>
      )}
      {pendingWalkInTx && (
        <div data-testid="walkin-claim-banner" className="p-4 rounded-2xl bg-[#eaf2ff] dark:bg-blue-950/30 border border-[#cfe0f8] dark:border-blue-800 flex flex-wrap items-center justify-between gap-3 text-sm">
          <div>
            <strong className="text-slate-900 dark:text-white block">{isBn ? 'ওয়াক-ইন লেনদেন অ্যাকাউন্টে যুক্ত করবেন?' : `Claim Walk-In Challan ${pendingWalkInTx.transactionRef}?`}</strong>
            <span className="text-slate-600 dark:text-slate-300 font-mono">
              {formatChallanDisplay(pendingWalkInTx.challanNumber, isZeroTaxRecord(pendingWalkInTx), isBn, pendingWalkInTx.status)} · ৳ {pendingWalkInTx.totalAmount.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <AppButton actionType="secondary" size="small" onClick={onClearParams}>{t('cancel')}</AppButton>
            <AppButton actionType="primary" size="small" startIcon={<CheckCircle size={14} />} onClick={onExplicitClaim}>{isBn ? 'অ্যাকাউন্টে যুক্ত করুন' : 'Claim Payment'}</AppButton>
          </div>
        </div>
      )}
      {isAuthenticated && remainingEligible.length > 0 && (
        <div data-testid="eligible-guest-claims-banner" className="p-4 rounded-2xl bg-[#eaf2ff]/80 dark:bg-blue-950/30 border border-[#cfe0f8] dark:border-blue-800 space-y-3 text-sm">
          <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
            <Link2 size={16} className="text-[#2c5ead] dark:text-blue-400" />
            <span>{t('claimGuestPaymentsTitle')} ({remainingEligible.length})</span>
          </div>
          <p className="text-slate-600 dark:text-slate-300">
            {isBn
              ? 'আপনার যাচাইকৃত টিআইএন বা মোবাইলের সাথে মিল থাকা পূর্ববর্তী ওয়াক-ইন পেমেন্ট পাওয়া গেছে। মূল রেফারেন্স অক্ষুণ্ণ রেখে যুক্ত করতে নিশ্চিত করুন।'
              : 'Previous walk-in payments matching your verified TIN or mobile were found. Confirm explicitly to link them while preserving original references.'}
          </p>
          <div className="space-y-2">
            {remainingEligible.map((tx) => (
              <div key={tx.transactionRef} data-testid={`eligible-guest-tx-${tx.transactionRef}`} className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-[#cfe0f8]/80 dark:border-blue-800/80 flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="font-mono font-bold text-slate-900 dark:text-white">{tx.transactionRef} · ৳ {tx.totalAmount.toLocaleString()}</div>
                  <div className="text-sm font-mono text-slate-500">
                    {formatChallanDisplay(tx.challanNumber, isZeroTaxRecord(tx), isBn, tx.status)} · {new Date(tx.createdAt).toLocaleDateString()}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <AppButton actionType="secondary" size="small" onClick={() => onDismissEligibleTx(tx.transactionRef)}>{isBn ? 'বাদ দিন' : 'Dismiss'}</AppButton>
                  <AppButton actionType="primary" size="small" data-testid={`claim-guest-tx-${tx.transactionRef}`} startIcon={<CheckCircle size={14} />} onClick={() => onClaimEligibleTx(tx)}>
                    {isBn ? 'অ্যাকাউন্টে যুক্ত করুন' : 'Claim Payment'}
                  </AppButton>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
};
