import React from 'react';
import { useTranslation } from 'react-i18next';
import { formatBankRefDisplay, formatChallanDisplay, formatChannelSummary, formatTakaAmount, isZeroTaxRecord } from './payments/transactionDisplayUtils';
import type { PaymentTransaction } from '../types/tax';

interface ReceiptExportPaperProps {
  transaction: PaymentTransaction;
  paperRef: React.Ref<HTMLElement>;
}

export const ReceiptExportPaper: React.FC<ReceiptExportPaperProps> = ({ transaction, paperRef }) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n?.language === 'bn';
  const zeroTax = isZeroTaxRecord(transaction);
  const payerTinLabel = transaction.taxpayerTin || (transaction.originMode === 'signed_in' ? (isBn ? 'অপ্রদত্ত' : 'Not provided') : 'Walk-In');

  return (
    <article
      ref={paperRef}
      lang={isBn ? 'bn' : 'en'}
      data-testid="receipt-export-paper"
      className="bg-white text-slate-900 rounded-xl border border-slate-200 p-5 space-y-4 text-xs"
    >
      <header className="border-b border-slate-200 pb-3 flex items-center justify-between gap-2">
        <div>
          <div className="text-sm font-bold text-slate-900">
            {isBn ? 'সহজকর · নমুনা চালান রসিদ (প্রিভিউ)' : 'Sohojkor · Sample Challan Receipt (Preview)'}
          </div>
          <div className="font-mono text-[11px] text-slate-600">{transaction.transactionRef}</div>
        </div>
        <span className="font-mono text-[11px] text-slate-600">{new Date(transaction.createdAt).toLocaleString()}</span>
      </header>

      <section className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
        <div><span className="text-slate-500 block">{t('challanNumberLabel')}</span><strong className="font-mono break-all">{formatChallanDisplay(transaction.challanNumber, zeroTax, isBn, transaction.status)}</strong></div>
        <div><span className="text-slate-500 block">{isBn ? 'ব্যাংক রেফারেন্স' : 'Bank Reference'}</span><strong className="font-mono break-all">{formatBankRefDisplay(transaction.bankRef, zeroTax, isBn, transaction.status)}</strong></div>
        <div><span className="text-slate-500 block">{isBn ? 'পেমেন্ট মাধ্যম' : 'Payment Channel'}</span><strong>{formatChannelSummary({ paymentChannel: transaction.paymentChannel, paymentChannelMode: transaction.paymentChannelMode, isZeroTax: zeroTax, isBn })}</strong></div>
        <div><span className="text-slate-500 block">{isBn ? 'প্রদানকারী (Payer)' : 'Actual Payer'}</span><strong>{transaction.taxpayerName || 'Walk-In'}</strong></div>
        <div><span className="text-slate-500 block">{t('taxpayerTin')}</span><strong className="font-mono">{payerTinLabel}</strong></div>
        {transaction.receiptMobile && <div><span className="text-slate-500 block">{isBn ? 'রসিদ মোবাইল' : 'Receipt Mobile'}</span><strong className="font-mono">{transaction.receiptMobile}</strong></div>}
        {transaction.receiptEmail && <div><span className="text-slate-500 block">{isBn ? 'ইমেইল' : 'Payer Email'}</span><strong className="break-all">{transaction.receiptEmail}</strong></div>}
        {transaction.nbrNoticeReference && <div><span className="text-slate-500 block">{isBn ? 'রেফারেন্স' : 'Payer Reference'}</span><strong className="break-words">{transaction.nbrNoticeReference}</strong></div>}
        {transaction.giftDetails && (
          <div className="col-span-2 sm:col-span-3 pt-2 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div><span className="text-slate-500 block">{isBn ? 'দাতা (On Behalf Of)' : 'Donor (On Behalf Of)'}</span><strong>{transaction.giftDetails.onBehalfOfName} ({transaction.giftDetails.onBehalfOfTin})</strong></div>
            <div><span className="text-slate-500 block">{isBn ? 'গ্রহীতা (Through)' : 'Donee (Through)'}</span><strong>{transaction.giftDetails.throughName} ({transaction.giftDetails.throughTin}) · {transaction.giftDetails.relationshipTag}</strong></div>
            <div><span className="text-slate-500 block">{isBn ? 'দানের মূল্য ও তারিখ' : 'Gift Value & Date'}</span><strong className="font-mono">৳ {formatTakaAmount(transaction.giftDetails.giftValue)} · {transaction.giftDetails.giftDate}</strong></div>
            <div><span className="text-slate-500 block">{isBn ? 'দাতার অঞ্চল ও সার্কেল' : 'Donor Zone & Circle'}</span><strong>{transaction.giftDetails.donorZone?.trim() || (isBn ? 'যাচাইকৃত নয়' : 'Not verified')} · {transaction.giftDetails.donorCircle?.trim() || (isBn ? 'যাচাইকৃত নয়' : 'Not verified')}</strong></div>
            {Boolean(transaction.giftDetails.description?.trim()) && (
              <div><span className="text-slate-500 block">{t('giftDescription')}</span><strong className="whitespace-pre-wrap break-words">{transaction.giftDetails.description}</strong></div>
            )}
          </div>
        )}
      </section>

      <section data-pdf-scroll="true" className="border border-slate-200 rounded-xl overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-100 text-slate-700">
            <tr><th className="p-2 font-semibold">{t('taxHead')}</th><th className="p-2 font-semibold">{t('assessmentYear')}</th><th className="p-2 font-semibold text-right">{t('amountBdt')}</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {transaction.items.map((item, idx) => (
              <tr key={`${transaction.id}-exp-${idx}`}>
                <td className="p-2">{isBn ? item.headNameBn : item.headNameEn} ({item.headCode})</td>
                <td className="p-2 font-mono">{item.assessmentYear}</td>
                <td className="p-2 text-right font-mono font-semibold">৳ {formatTakaAmount(item.amount)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-teal-50/70 border-t border-slate-200 font-bold text-teal-900">
            <tr><td colSpan={2} className="p-2 text-right">{isBn ? 'নমুনা মোট' : 'Sample Total'}</td><td className="p-2 text-right font-mono">৳ {formatTakaAmount(transaction.totalAmount)}</td></tr>
          </tfoot>
        </table>
      </section>

      {Boolean(transaction.remarks) && (
        <section className="p-3 rounded-xl bg-slate-50 border border-slate-200">
          <strong className="block mb-1">{isBn ? 'মন্তব্য' : 'Remarks'}</strong>
          <p className="whitespace-pre-wrap break-words m-0">{transaction.remarks}</p>
        </section>
      )}
      <footer className="p-2.5 rounded-lg bg-slate-100 text-slate-600">
        {isBn ? 'এটি কেবল একটি নমুনা চালান রসিদ — সরকারি চালান বা আসল অর্থ পরিশোধের প্রমাণ নয়।' : 'Illustrative sample receipt only — not an official NBR challan or settlement proof.'}
      </footer>
    </article>
  );
};
