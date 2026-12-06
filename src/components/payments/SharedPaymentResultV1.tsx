import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, CheckCircle, Clock, FileText, LogIn } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { buildPaymentCertificateRecord } from '../../shared/certificateUtils';
import type { PaymentTransaction } from '../../types/tax';
import {
  formatBankRefDisplay,
  formatChallanDisplay,
  formatChannelSummary,
  formatTakaAmount,
  isZeroTaxRecord,
} from './transactionDisplayUtils';

interface SharedPaymentResultV1Props {
  transaction: PaymentTransaction;
  isAuthenticated: boolean;
  onViewReceipt: () => void;
  onSignInToClaim: () => void;
  onContinueWalkIn: () => void;
  onReturnDashboard: () => void;
}

export const SharedPaymentResultV1: React.FC<SharedPaymentResultV1Props> = ({
  transaction,
  isAuthenticated,
  onViewReceipt,
  onSignInToClaim,
  onContinueWalkIn,
  onReturnDashboard,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const zeroTax = isZeroTaxRecord(transaction);
  const isPending = !zeroTax && transaction.status === 'Pending';
  const challanLabel = formatChallanDisplay(transaction.challanNumber, zeroTax, isBn, transaction.status);
  const bankRefLabel = formatBankRefDisplay(transaction.bankRef, zeroTax, isBn, transaction.status);
  const channelLabel = formatChannelSummary({
    paymentChannel: transaction.paymentChannel,
    paymentChannelMode: transaction.paymentChannelMode,
    isZeroTax: zeroTax,
    isBn,
  });

  const headingTitle = zeroTax
    ? (isBn ? 'শূন্য-কর মূল্যায়ন সম্পন্ন' : 'Zero-Tax Assessment Completed')
    : isPending
      ? (isBn ? 'ওটিসি জমা নিশ্চিতকরণের অপেক্ষায়' : 'OTC Deposit Pending Confirmation')
      : t('paymentSuccess');

  const subtitle = zeroTax
    ? (isBn ? 'শূন্য-কর মূল্যায়নের প্রোটোটাইপ রেকর্ড — কোনো অর্থ পরিশোধ বা সরকারি চালান ইস্যু হয়নি।' : 'Illustrative zero-tax assessment record — no payment settlement, official challan, or tax credit occurred.')
    : isPending
      ? (isBn ? 'কাউন্টারে জমা দেওয়ার স্লিপ সংরক্ষিত হয়েছে — ব্যাংক নিশ্চিতকরণের আগে এটি সম্পন্ন পেমেন্ট নয়।' : 'Over-the-Counter (OTC) deposit slip recorded as Pending — NOT a completed payment until bank confirmation.')
      : (isBn ? 'কেবল প্রোটোটাইপ প্রদর্শনী রেকর্ড — কোনো আসল টাকা বা সরকারি এনবিআর লেনদেন সম্পন্ন হয়নি।' : 'Illustrative prototype record only — no real payment or official NBR gateway verification occurred.');

  const headingTone = isPending
    ? 'bg-amber-50/90 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
    : 'bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200';

  const hasCertificate = Boolean(buildPaymentCertificateRecord(transaction, isAuthenticated));
  const receiptLabel = isPending
    ? (isBn ? 'ওটিসি জমা স্লিপ দেখুন' : 'View OTC Deposit Slip')
    : zeroTax
      ? (isBn ? 'মূল্যায়ন বিবরণ ও ডাউনলোড' : 'Assessment Summary & Print')
      : hasCertificate
        ? (isBn ? 'পেমেন্ট সনদ দেখুন' : 'View Payment Certificate')
        : transaction.category === 'gift_tax'
          ? (isBn ? 'নমুনা সনদ দেখুন' : 'View sample certificate')
          : (isBn ? 'পেমেন্টের বিবরণ দেখুন' : 'View Payment Details');

  return (
    <section
      data-testid={isPending ? (isAuthenticated ? 'otc-pending-result' : 'walkin-otc-pending-result') : (isAuthenticated ? 'signedin-payment-result' : 'walkin-payment-result')}
      className="space-y-5"
    >
      <div className="rounded-xl border border-citizen-border bg-white dark:bg-slate-900 overflow-hidden">
        <div className={`px-5 py-4 border-b flex items-start gap-3 ${headingTone}`}>
          <span className="mt-0.5 shrink-0" aria-hidden="true">
            {isPending ? <Clock size={26} /> : <CheckCircle size={26} />}
          </span>
          <div className="space-y-1 min-w-0">
            <h2 className="text-xl font-bold m-0 text-current">{headingTitle}</h2>
            <p className="text-sm m-0 opacity-90 leading-relaxed">{subtitle}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-citizen-border border-b border-citizen-border">
          <div className="p-4 space-y-0.5">
            <span className="text-sm text-citizen-muted block">{isBn ? 'মোট পরিশোধ' : 'Amount'}</span>
            <strong className="text-2xl font-bold font-mono text-citizen-text">৳ {formatTakaAmount(transaction.totalAmount)}</strong>
          </div>
          <div className="p-4 space-y-0.5">
            <span className="text-sm text-citizen-muted block">{isBn ? 'লেনদেন রেফারেন্স' : 'Transaction Ref'}</span>
            <strong className="text-base font-mono font-bold text-citizen-text break-all">{transaction.transactionRef}</strong>
          </div>
        </div>

        <details open className="group border-b border-citizen-border">
          <summary className="px-5 py-3 text-sm font-semibold text-citizen-text bg-citizen-surface-subtle dark:bg-slate-800/60 cursor-pointer select-none">
            {isBn ? 'পেমেন্টের অগ্রগতি ও রেফারেন্স' : 'Payment progress and references'}
          </summary>
          <dl className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm m-0 font-mono">
            <div><dt className="text-slate-500 font-sans">{isBn ? 'চালান নম্বর' : 'Challan Number'}</dt><dd className="font-semibold text-citizen-text m-0 mt-0.5">{challanLabel}</dd></div>
            <div><dt className="text-slate-500 font-sans">{isBn ? 'ব্যাংক রেফারেন্স' : 'Bank Ref'}</dt><dd className="font-semibold text-citizen-text m-0 mt-0.5">{bankRefLabel}</dd></div>
            <div><dt className="text-slate-500 font-sans">{isBn ? 'মাধ্যম' : 'Channel'}</dt><dd className="font-semibold text-citizen-text m-0 mt-0.5">{channelLabel}</dd></div>
            {transaction.giftDetails && (
              <>
                <div><dt className="text-slate-500 font-sans">{isBn ? 'প্রকৃত পেমেন্টকারী' : 'Actual Payer'}</dt><dd className="font-semibold text-citizen-text m-0 mt-0.5 font-sans">{transaction.taxpayerName}{transaction.taxpayerTin ? ` (${transaction.taxpayerTin})` : ''}</dd></div>
                <div><dt className="text-slate-500 font-sans">{isBn ? 'দাতা (On Behalf Of)' : 'Donor (On Behalf Of)'}</dt><dd className="font-semibold text-citizen-text m-0 mt-0.5 font-sans">{transaction.giftDetails.onBehalfOfName} ({transaction.giftDetails.onBehalfOfTin})</dd></div>
                <div><dt className="text-slate-500 font-sans">{isBn ? 'গ্রহীতা (Through)' : 'Donee (Through)'}</dt><dd className="font-semibold text-citizen-text m-0 mt-0.5 font-sans">{transaction.giftDetails.throughName} ({transaction.giftDetails.throughTin})</dd></div>
              </>
            )}
            {transaction.travelDetails && (
              <div className="sm:col-span-2" data-testid="result-travel-details">
                <dt className="text-slate-500 font-sans">{isBn ? 'ভ্রমণ ও যাত্রী' : 'Travel Route & Passengers'}</dt>
                <dd className="font-semibold text-citizen-text m-0 mt-0.5 font-sans">
                  {transaction.travelDetails.passengers && transaction.travelDetails.passengers.length > 0
                    ? transaction.travelDetails.passengers.map((p) => `${p.passengerName} (${p.passportMasked})`).join(', ')
                    : (transaction.travelDetails.passengerName || '—')}
                  {[transaction.travelDetails.travelMode, transaction.travelDetails.departurePort, transaction.travelDetails.destination].filter(Boolean).length > 0 && (
                    <span className="block text-sm font-normal text-citizen-muted mt-0.5">
                      {[
                        transaction.travelDetails.travelMode,
                        [transaction.travelDetails.departurePort, transaction.travelDetails.destination].filter(Boolean).join(' → '),
                        transaction.travelDetails.travelDate,
                      ].filter(Boolean).join(' · ')}
                    </span>
                  )}
                </dd>
              </div>
            )}
            {(transaction.receiptMobile || transaction.travelDetails?.contactMobile) && (
              <div><dt className="text-slate-500 font-sans">{isBn ? 'রসিদ মোবাইল' : 'Receipt Mobile'}</dt><dd className="font-semibold text-citizen-text m-0 mt-0.5">{transaction.receiptMobile || transaction.travelDetails?.contactMobile}</dd></div>
            )}
          </dl>
        </details>

        {zeroTax && (
          <div data-testid="zero-tax-result-notice" className="mx-5 my-3 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-sm font-medium text-emerald-800 dark:text-emerald-300">
            {isBn ? 'শূন্য-কর মূল্যায়ন সম্পন্ন — কোনো আর্থিক নিষ্পত্তি, সরকারি চালান বা কর ক্রেডিট ইস্যু করা হয়নি।' : 'Zero-tax assessment completed — no financial settlement, official challan, or tax credit was issued.'}
          </div>
        )}
        {isPending && (
          <div data-testid="pending-otc-result-notice" className="mx-5 my-3 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-sm font-medium text-amber-800 dark:text-amber-300">
            {isBn ? 'কাউন্টারে জমা (OTC) নিশ্চিত না হওয়া পর্যন্ত পেমেন্ট "অপেক্ষমাণ (Pending)" থাকবে এবং কোনো সরকারি চালান বা পেমেন্ট সনদ ইস্যু হবে না।' : 'Payment remains Pending until confirmed at the bank counter (OTC). No official challan or Payment Certificate is issued yet.'}
          </div>
        )}

        <div data-testid="walkin-challan-action" className="p-5 taxpay-modal-footer-row">
          {isAuthenticated && (
            <AppButton actionType="secondary" surface="outlined" geometry="action" onClick={onReturnDashboard}>
              {isBn ? 'ড্যাশবোর্ডে ফিরুন' : 'Return to Dashboard'}
            </AppButton>
          )}
          <AppButton actionType="primary" geometry="action" startIcon={<FileText size={16} />} endIcon={<ArrowRight size={15} />} onClick={onViewReceipt} sx={isAuthenticated ? { flex: '1 1 0' } : undefined}>
            {receiptLabel}
          </AppButton>
        </div>
      </div>

      {!isAuthenticated && (
        <aside data-testid="walkin-result-benefits" className="rounded-xl border border-citizen-border bg-citizen-surface-subtle dark:bg-slate-900/70 p-5 space-y-3">
          <h3 className="text-base font-bold text-citizen-text m-0">
            {isBn ? 'সহজকর অ্যাকাউন্টে আরও সুবিধা পান' : 'Get More with a Sohojkor Account'}
          </h3>
          <ul className="list-disc pl-5 space-y-1 text-sm text-citizen-muted dark:text-slate-300 m-0">
            {transaction.category !== 'gift_tax' && <li>{isBn ? 'উপলব্ধ পেমেন্ট সনদ দেখুন' : 'Access Payment Certificates'}</li>}
            <li>{isBn ? 'আগের পেমেন্ট রেকর্ড ও চালান দেখুন' : 'View previous payment records and challans'}</li>
            <li>{isBn ? 'পেমেন্টের ইতিহাস অনুসরণ করুন' : 'Track payment history'}</li>
          </ul>
          <div className="taxpay-modal-footer-row pt-1">
            <AppButton actionType="secondary" surface="ghost" geometry="action" endIcon={<ArrowRight size={15} />} onClick={onContinueWalkIn}>
              {isBn ? 'লগইন ছাড়াই চালিয়ে যান' : 'Continue without Login'}
            </AppButton>
            <AppButton actionType="secondary" surface="outlined" geometry="action" startIcon={<LogIn size={15} />} onClick={onSignInToClaim} sx={{ flex: '1 1 0' }}>
              {isBn ? 'অ্যাকাউন্টে যুক্ত করতে লগইন করুন' : 'Login to claim payment'}
            </AppButton>
          </div>
          <p className="text-sm text-citizen-muted m-0">
            {isBn ? 'এই ওয়াক-ইন পেমেন্ট স্বয়ংক্রিয়ভাবে কোনো অ্যাকাউন্টে যুক্ত হবে না।' : 'This walk-in payment is not automatically linked to an account.'}
          </p>
        </aside>
      )}
    </section>
  );
};
