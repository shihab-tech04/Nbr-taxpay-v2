import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Award, CheckCircle, FileText, LogIn } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import type { PaymentTransaction } from '../../types/tax';
import { PaymentSuccessCard } from './PaymentSuccessCard';
import {
  formatBankRefDisplay,
  formatChallanDisplay,
  formatChannelSummary,
  isZeroTaxRecord,
} from './transactionDisplayUtils';

export interface SharedPaymentResultStepProps {
  transaction: PaymentTransaction;
  isAuthenticated: boolean;
  onViewReceipt: () => void;
  onViewCertificate: () => void;
  onSignInToClaim: () => void;
  onContinueWalkIn: () => void;
  onReturnDashboard: () => void;
}

export const SharedPaymentResultStep: React.FC<SharedPaymentResultStepProps> = ({
  transaction,
  isAuthenticated,
  onViewReceipt,
  onViewCertificate,
  onSignInToClaim,
  onContinueWalkIn,
  onReturnDashboard,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const zeroTax = isZeroTaxRecord(transaction);
  const challanLabel = formatChallanDisplay(transaction.challanNumber, zeroTax, isBn);
  const bankRefLabel = formatBankRefDisplay(transaction.bankRef, zeroTax, isBn);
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
    </div>
  );

  const headingTitle = zeroTax
    ? (isBn ? 'শূন্য-কর মূল্যায়ন সম্পন্ন' : 'Zero-Tax Assessment Completed')
    : t('paymentSuccess');

  if (isAuthenticated) {
    return (
      <PaymentSuccessCard
        title={headingTitle}
        subtitle={
          zeroTax
            ? (isBn
                ? 'শূন্য-কর মূল্যায়নের প্রোটোটাইপ রেকর্ড — কোনো অর্থ পরিশোধ বা সরকারি চালান ইস্যু হয়নি।'
                : 'Illustrative zero-tax assessment record — no payment settlement, official challan, or tax credit occurred.')
            : (isBn
                ? 'কেবল প্রোটোটাইপ প্রদর্শনী রেকর্ড — কোনো আসল টাকা বা সরকারি এনবিআর লেনদেন সম্পন্ন হয়নি।'
                : 'Illustrative prototype record only — no real payment or official NBR gateway verification occurred.')
        }
        details={detailsBox}
        onViewReceipt={onViewReceipt}
        onViewCertificate={onViewCertificate}
        onReturnDashboard={onReturnDashboard}
      />
    );
  }

  return (
    <div
      data-testid="walkin-payment-result"
      className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-6"
    >
      <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
        <CheckCircle size={36} />
      </div>
      <div className="space-y-2">
        <h2 className="text-2xl font-bold">{headingTitle}</h2>
        <p className="text-xs text-slate-500 max-w-lg mx-auto">
          {zeroTax
            ? (isBn
                ? 'ওয়াক-ইন শূন্য-কর মূল্যায়ন সম্পন্ন হয়েছে। কোনো আর্থিক লেনদেন বা সরকারি চালান তৈরি হয়নি।'
                : 'Walk-in zero-tax assessment recorded without account login, financial settlement, official challan, or tax credit.')
            : (isBn
                ? 'ওয়াক-ইন প্রিভিউ সম্পন্ন হয়েছে। স্বয়ংক্রিয়ভাবে কোনো অ্যাকাউন্টে যুক্ত হয়নি — আপনি চালান প্রিন্ট/ডাউনলোড করতে পারেন অথবা সাইন ইন করে দাবি (Claim) করতে পারেন।'
                : 'Walk-in preview recorded without automatic account claim. Download/print your challan or sign in explicitly to claim this record.')}
        </p>
      </div>

      {detailsBox}

      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <AppButton actionType="primary" startIcon={<FileText size={15} />} onClick={onViewReceipt}>
          {zeroTax
            ? (isBn ? 'মূল্যায়ন বিবরণ ও ডাউনলোড' : 'Assessment Summary & Print')
            : (isBn ? 'চালান বিবরণ ও ডাউনলোড' : 'Challan Details & Print')}
        </AppButton>
        <AppButton actionType="secondary" surface="soft" startIcon={<Award size={15} />} onClick={onViewCertificate}>
          {zeroTax
            ? (isBn ? 'মূল্যায়ন সনদ দেখুন' : 'View Assessment Summary')
            : (isBn ? 'পেমেন্ট সনদ দেখুন' : 'View Payment Certificate')}
        </AppButton>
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
