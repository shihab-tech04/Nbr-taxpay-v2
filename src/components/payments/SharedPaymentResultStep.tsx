import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Award, CheckCircle, Clock, FileText, LogIn } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { isCertificateEligibleTransaction } from '../../shared/certificateUtils';
import type { PaymentTransaction } from '../../types/tax';
import { PaymentSuccessCard } from './PaymentSuccessCard';
import {
  formatBankRefDisplay,
  formatChallanDisplay,
  formatChannelSummary,
  isZeroTaxRecord,
} from './transactionDisplayUtils';

import { SharedPaymentResultV1 } from './SharedPaymentResultV1';

export interface SharedPaymentResultStepProps {
  transaction: PaymentTransaction;
  isAuthenticated: boolean;
  uiVariant?: 'legacy' | 'v1';
  onViewReceipt: () => void;
  onViewCertificate?: () => void;
  onSignInToClaim: () => void;
  onContinueWalkIn: () => void;
  onReturnDashboard: () => void;
}

export const SharedPaymentResultStep: React.FC<SharedPaymentResultStepProps> = (props) => {
  const { t, i18n } = useTranslation();
  if (props.uiVariant === 'v1') {
    return (
      <SharedPaymentResultV1
        transaction={props.transaction}
        isAuthenticated={props.isAuthenticated}
        onViewReceipt={props.onViewReceipt}
        onViewCertificate={props.onViewCertificate}
        onSignInToClaim={props.onSignInToClaim}
        onContinueWalkIn={props.onContinueWalkIn}
        onReturnDashboard={props.onReturnDashboard}
      />
    );
  }
  const {
    transaction,
    isAuthenticated,
    onViewReceipt,
    onViewCertificate,
    onSignInToClaim,
    onContinueWalkIn,
    onReturnDashboard,
  } = props;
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

  const detailsBox = (
    <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-xl max-w-md mx-auto text-left space-y-2 text-xs font-mono">
      <div className="flex justify-between gap-2">
        <span className="text-slate-500">{isBn ? 'লেনদেন রেফারেন্স:' : 'Transaction Ref:'}</span>
        <strong>{transaction.transactionRef}</strong>
      </div>
      <div className="flex justify-between gap-2">
        <span className="text-slate-500">{isBn ? 'চালান নম্বর:' : 'Challan Number:'}</span>
        <strong>{challanLabel}</strong>
      </div>
      <div className="flex justify-between gap-2">
        <span className="text-slate-500">{isBn ? 'ব্যাংক রেফারেন্স:' : 'Bank Ref:'}</span>
        <strong>{bankRefLabel}</strong>
      </div>
      <div className="flex justify-between gap-2">
        <span className="text-slate-500">{isBn ? 'মাধ্যম:' : 'Channel:'}</span>
        <strong>{channelLabel}</strong>
      </div>
      {transaction.travelDetails?.contactMobile && (
        <div className="flex justify-between gap-2">
          <span className="text-slate-500">{isBn ? 'রসিদ মোবাইল:' : 'Receipt Mobile:'}</span>
          <strong>{transaction.travelDetails.contactMobile}</strong>
        </div>
      )}
      <div className="flex justify-between gap-2">
        <span className="text-slate-500">{isBn ? 'নমুনা মোট:' : 'Sample Total:'}</span>
        <strong className="text-teal-700 dark:text-teal-300">৳ {transaction.totalAmount.toLocaleString()}</strong>
      </div>
      {zeroTax && (
        <div
          data-testid="zero-tax-result-notice"
          className="pt-2 border-t border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-300 font-semibold font-sans"
        >
          {isBn
            ? 'শূন্য-কর মূল্যায়ন সম্পন্ন — কোনো আর্থিক নিষ্পত্তি, সরকারি চালান বা কর ক্রেডিট ইস্যু করা হয়নি।'
            : 'Zero-tax assessment completed — no financial settlement, official challan, or tax credit was issued.'}
        </div>
      )}
      {isPending && (
        <div
          data-testid="pending-otc-result-notice"
          className="pt-2 border-t border-slate-200 dark:border-slate-700 text-amber-800 dark:text-amber-300 font-semibold font-sans"
        >
          {isBn
            ? 'কাউন্টারে জমা (OTC) নিশ্চিত না হওয়া পর্যন্ত পেমেন্ট "অপেক্ষমাণ (Pending)" থাকবে এবং কোনো সরকারি চালান বা পেমেন্ট সনদ ইস্যু হবে না।'
            : 'Payment remains Pending until confirmed at the bank counter (OTC). No official challan or Payment Certificate is issued yet.'}
        </div>
      )}
    </div>
  );

  const headingTitle = zeroTax
    ? (isBn ? 'শূন্য-কর মূল্যায়ন সম্পন্ন' : 'Zero-Tax Assessment Completed')
    : isPending
      ? (isBn ? 'ওটিসি জমা নিশ্চিতকরণের অপেক্ষায়' : 'OTC Deposit Pending Confirmation')
      : t('paymentSuccess');

  if (isAuthenticated) {
    return (
      <PaymentSuccessCard
        tone={isPending ? 'pending' : 'success'}
        title={headingTitle}
        subtitle={
          zeroTax
            ? (isBn ? 'শূন্য-কর মূল্যায়নের প্রোটোটাইপ রেকর্ড — কোনো অর্থ পরিশোধ বা সরকারি চালান ইস্যু হয়নি।' : 'Illustrative zero-tax assessment record — no payment settlement, official challan, or tax credit occurred.')
            : isPending
              ? (isBn ? 'কাউন্টারে জমা দেওয়ার স্লিপ সংরক্ষিত হয়েছে — ব্যাংক নিশ্চিতকরণের আগে এটি সম্পন্ন পেমেন্ট নয়।' : 'Over-the-Counter (OTC) deposit slip recorded as Pending — NOT a completed payment until bank confirmation.')
              : (isBn ? 'কেবল প্রোটোটাইপ প্রদর্শনী রেকর্ড — কোনো আসল টাকা বা সরকারি এনবিআর লেনদেন সম্পন্ন হয়নি।' : 'Illustrative prototype record only — no real payment or official NBR gateway verification occurred.')
        }
        receiptButtonLabel={isPending ? (isBn ? 'ওটিসি জমা স্লিপ দেখুন' : 'View OTC Deposit Slip') : undefined}
        details={detailsBox}
        onViewReceipt={onViewReceipt}
        onViewCertificate={!isPending && isCertificateEligibleTransaction(transaction) ? onViewCertificate : undefined}
        onReturnDashboard={onReturnDashboard}
      />
    );
  }

  return (
    <div
      data-testid={isPending ? 'walkin-otc-pending-result' : 'walkin-payment-result'}
      className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-6"
    >
      <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto ${isPending ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' : 'bg-emerald-100 text-emerald-700'}`}>
        {isPending ? <Clock size={36} /> : <CheckCircle size={36} />}
      </div>
      <div className="space-y-2">
        <h2 className="text-2xl font-bold">{headingTitle}</h2>
        <p className="text-xs text-slate-500 max-w-lg mx-auto">
          {zeroTax
            ? (isBn ? 'ওয়াক-ইন শূন্য-কর মূল্যায়ন সম্পন্ন হয়েছে। কোনো আর্থিক লেনদেন বা সরকারি চালান তৈরি হয়নি।' : 'Walk-in zero-tax assessment recorded without account login, financial settlement, official challan, or tax credit.')
            : isPending
              ? (isBn ? 'ওয়াক-ইন ওটিসি জমা স্লিপ তৈরি হয়েছে। ব্যাংক কাউন্টারে জমা নিশ্চিত না হওয়া পর্যন্ত পেমেন্ট সম্পন্ন হবে না।' : 'Walk-in OTC deposit slip created. Payment stays Pending until confirmed at the bank counter and cannot issue a Payment Certificate yet.')
              : (isBn ? 'ওয়াক-ইন প্রিভিউ সম্পন্ন হয়েছে। স্বয়ংক্রিয়ভাবে কোনো অ্যাকাউন্টে যুক্ত হয়নি — আপনি চালান প্রিন্ট/ডাউনলোড করতে পারেন অথবা সাইন ইন করে দাবি (Claim) করতে পারেন।' : 'Walk-in preview recorded without automatic account claim. Download/print your challan or sign in explicitly to claim this record.')}
        </p>
      </div>

      {detailsBox}

      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <AppButton actionType="primary" startIcon={<FileText size={15} />} onClick={onViewReceipt}>
          {zeroTax
            ? (isBn ? 'মূল্যায়ন বিবরণ ও ডাউনলোড' : 'Assessment Summary & Print')
            : isPending
              ? (isBn ? 'ওটিসি স্লিপ ও প্রিন্ট' : 'OTC Deposit Slip & Print')
              : (isBn ? 'চালান বিবরণ ও ডাউনলোড' : 'Challan Details & Print')}
        </AppButton>
        {!isPending && isCertificateEligibleTransaction(transaction) && onViewCertificate && (
          <AppButton actionType="secondary" surface="soft" startIcon={<Award size={15} />} onClick={onViewCertificate}>
            {zeroTax
              ? (isBn ? 'মূল্যায়ন সনদ দেখুন' : 'View Assessment Summary')
              : (isBn ? 'পেমেন্ট সনদ দেখুন' : 'View Payment Certificate')}
          </AppButton>
        )}
        <AppButton actionType="secondary" surface="outlined" startIcon={<LogIn size={15} />} onClick={onSignInToClaim}>
          {isBn ? 'অ্যাকাউন্টে যুক্ত করতে সাইন ইন করুন' : 'Sign in to Claim Payment'}
        </AppButton>
        <AppButton actionType="secondary" surface="ghost" endIcon={<ArrowRight size={15} />} onClick={onContinueWalkIn}>
          {isBn ? 'সাইন-ইন ছাড়া চালিয়ে যান' : 'Continue without signing in'}
        </AppButton>
      </div>
    </div>
  );
};
