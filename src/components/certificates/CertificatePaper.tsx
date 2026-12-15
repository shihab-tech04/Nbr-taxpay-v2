import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Copy } from 'lucide-react';
import { CertificateAllocations } from './CertificateAllocations';
import { CertificateBrandHeader } from './CertificateBrandHeader';
import { AppIconButton } from '../../design-system/buttons';
import type { PaymentCertificateRecord } from '../../shared/certificateUtils';
import { maskTinForDisplay } from '../../shared/tinDisplay';
import { TravelManifestBlock } from '../payments/TravelManifestBlock';
import {
  formatBankRefDisplay,
  formatChallanDisplay,
  formatChannelSummary,
  formatTakaAmount,
  isZeroTaxRecord,
} from '../payments/transactionDisplayUtils';

interface CertificatePaperProps {
  cert: PaymentCertificateRecord;
  paperRef?: React.Ref<HTMLElement>;
  focusedTin?: string;
  maskPayerTin?: boolean;
  onCopySuccess?: (refId: string) => void;
}

export const CertificatePaper: React.FC<CertificatePaperProps> = ({
  cert,
  paperRef,
  focusedTin,
  maskPayerTin = false,
  onCopySuccess,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n?.language === 'bn';
  const title = isBn ? 'পেমেন্ট সনদ' : 'Payment Certificate';
  const amount = (value: number) => `৳ ${formatTakaAmount(value)}`;
  const [copyStatus, setCopyStatus] = useState<'idle' | 'done' | 'failed'>('idle');
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyEpochRef = useRef(0);
  const clearCopyTimer = () => { if (copyTimerRef.current !== null) { clearTimeout(copyTimerRef.current); copyTimerRef.current = null; } };
  useEffect(() => {
    copyEpochRef.current += 1;
    clearCopyTimer();
    setCopyStatus('idle');
    return () => { copyEpochRef.current += 1; clearCopyTimer(); };
  }, [cert.certificateId]);
  const zeroTax = isZeroTaxRecord({ totalAmount: cert.totalAmount, paymentChannel: cert.paymentChannel });
  const serviceSubtitle = cert.travelDetails || cert.category === 'travel_tax'
    ? (isBn ? 'ভ্রমণ কর' : 'Travel Tax')
    : cert.category === 'source_tax'
      ? (isBn ? 'উৎসে কর (টিডিএস)' : 'Source Tax (TDS)')
      : cert.category === 'gift_tax'
        ? (isBn ? 'দানকর' : 'Gift Tax')
        : (isBn ? 'আয়কর পরিশোধ' : 'Income Tax Payment');

  const handleCopyRef = async () => {
    const seq = ++copyEpochRef.current;
    clearCopyTimer();
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(cert.certificateId); ok = true; }
    } catch { ok = false; }
    if (copyEpochRef.current !== seq) return;
    if (!ok && typeof document !== 'undefined' && typeof document.execCommand === 'function') {
      const ta = document.createElement('textarea');
      ta.value = cert.certificateId;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      document.body.removeChild(ta);
    }
    if (copyEpochRef.current !== seq) return;
    if (ok) {
      setCopyStatus('done');
      onCopySuccess?.(cert.certificateId);
      copyTimerRef.current = setTimeout(() => { if (copyEpochRef.current === seq) { copyTimerRef.current = null; setCopyStatus('idle'); } }, 2000);
    } else {
      setCopyStatus('failed');
    }
  };

  return (
    <article
      ref={paperRef}
      lang={isBn ? 'bn' : 'en'}
      data-testid="payment-certificate-paper"
      aria-label={title}
      className="payment-certificate-paper payment-certificate-document bg-white text-slate-900 rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4 text-sm"
    >
      <CertificateBrandHeader
        isBn={isBn}
        title={zeroTax ? (isBn ? 'শূন্য-কর মূল্যায়ন বিবরণী' : 'Zero-Tax Assessment Summary') : title}
        subtitle={serviceSubtitle}
        assessmentYearLine={`${t('assessmentYear')}: ${cert.assessmentYears}`}
      >
        <div data-certificate-continuation-hide="true" className="flex flex-wrap items-center justify-between gap-2 bg-[#eaf2ff] border border-[#cfe0f8] rounded-lg p-3">
          <span className="font-normal">{isBn ? 'মোট অর্থ' : 'Total amount'}</span>
          <strong data-testid="payment-certificate-total" className="text-xl font-normal font-mono break-all">{amount(cert.totalAmount)}</strong>
        </div>
      </CertificateBrandHeader>
      <section className="grid grid-cols-1 min-[651px]:grid-cols-3 gap-3 rounded-lg bg-slate-50 border border-slate-200 p-3">
        <div data-testid="payment-certificate-reference">
          <span className="block text-slate-700">{isBn ? 'সনদ রেফারেন্স' : 'Certificate reference'}</span>
          <div className="flex flex-wrap items-center gap-1.5">
            <strong className="font-mono font-normal break-all">{cert.certificateId}</strong>
          <div className="flex items-center gap-1.5 no-print">
            <AppIconButton
              size="small"
              surface="tinted"
              aria-label={isBn ? 'সনদ রেফারেন্স কপি করুন' : 'Copy certificate reference'}
              onClick={handleCopyRef}
            >
              {copyStatus === 'done' ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
            </AppIconButton>
            {copyStatus === 'failed' && (
              <span role="alert" className="text-sm text-rose-600">
                {isBn ? 'কপি করা যায়নি।' : 'Copy failed.'}
              </span>
            )}
          </div>
          </div>
        </div>
        <div><span className="block text-slate-700">{isBn ? 'পেমেন্ট রেফারেন্স' : 'Payment reference'}</span><strong className="font-mono font-normal break-all">{cert.transactionRef}</strong></div>
        <div><span className="block text-slate-700">{isBn ? 'পেমেন্টের তারিখ' : 'Payment date'}</span><strong className="font-normal">{Number.isFinite(Date.parse(cert.createdAt)) ? new Intl.DateTimeFormat(isBn ? 'bn-BD' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Dhaka' }).format(new Date(cert.createdAt)) : '—'}</strong></div>
      </section>
      <section data-certificate-continuation-hide="true" className="grid grid-cols-1 sm:grid-cols-2 min-[651px]:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
        <div><span className="text-slate-600 block">{t('challanNumberLabel')}</span><strong className="font-mono font-normal break-all">{formatChallanDisplay(cert.challanNumber, zeroTax, isBn)}</strong></div>
        <div><span className="text-slate-600 block">{isBn ? 'ব্যাংক রেফারেন্স' : 'Bank reference'}</span><strong className="font-mono font-normal break-all">{formatBankRefDisplay(cert.bankRef, zeroTax, isBn)}</strong></div>
        <div><span className="text-slate-600 block">{isBn ? 'পেমেন্ট পদ্ধতি' : 'Payment method'}</span><strong className="font-normal">{formatChannelSummary({ paymentChannel: cert.paymentChannel, paymentChannelMode: cert.paymentChannelMode, isZeroTax: zeroTax, isBn })}</strong></div>
        <div><span className="text-slate-600 block">{isBn ? 'প্রদানকারী' : 'Payer'}</span><strong className="font-normal break-words">{cert.taxpayerName || (isBn ? 'ওয়াক-ইন করদাতা' : 'Walk-in taxpayer')}</strong></div>
        <div><span className="text-slate-600 block">{t('taxpayerTin')}</span><strong className="font-mono font-normal">{cert.taxpayerTin ? (maskPayerTin ? maskTinForDisplay(cert.taxpayerTin) : cert.taxpayerTin) : 'Walk-In'}</strong></div>
        <div><span className="text-slate-600 block">{t('assessmentYear')}</span><strong className="font-mono font-normal">{cert.assessmentYears}</strong></div>
        {cert.receiptMobile && (
          <div><span className="text-slate-600 block">{isBn ? 'রসিদ মোবাইল' : 'Receipt mobile'}</span><strong className="font-mono font-normal break-all">{cert.receiptMobile}</strong></div>
        )}
        {cert.receiptEmail && (
          <div><span className="text-slate-600 block">{isBn ? 'পেমেন্টের ইমেইল' : 'Payment email'}</span><strong className="font-normal break-all">{cert.receiptEmail}</strong></div>
        )}
        {cert.nbrNoticeReference && (
          <div><span className="text-slate-600 block">{isBn ? 'রেফারেন্স' : 'Payer reference'}</span><strong className="font-normal break-words">{cert.nbrNoticeReference}</strong></div>
        )}
        {cert.beneficiaryTin && (
          <div className="sm:col-span-2 min-[651px]:col-span-3">
            <span className="text-slate-600 block">{isBn ? 'সুবিধাভোগী / প্রাপক' : 'Recipient / Beneficiary'}</span>
            <strong className="font-normal break-words">{cert.beneficiaryName} (TIN: {cert.beneficiaryTin})</strong>
          </div>
        )}
        {cert.giftDate && (
          <div><span className="text-slate-600 block">{t('giftDate')}</span><strong className="font-mono font-normal">{cert.giftDate}</strong></div>
        )}
        {cert.travelDetails && (
          <TravelManifestBlock
            travelDetails={cert.travelDetails}
            totalAmount={cert.totalAmount}
            testId="certificate-travel-manifest"
          />
        )}
      </section>

      <CertificateAllocations cert={cert} isBn={isBn} focusedTin={focusedTin} />

      {Boolean(cert.remarks) && (
        <section data-testid="certificate-payment-remarks" data-certificate-continuation-hide="true" className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
          <div className="font-normal text-slate-800">{isBn ? 'পেমেন্টের মন্তব্য' : 'Payment remarks'}</div>
          <p data-testid="receipt-payment-remarks" className="whitespace-pre-wrap break-words text-slate-700 m-0">{cert.remarks}</p>
        </section>
      )}

      <footer data-testid="certificate-lifecycle-note" className="border-t border-slate-200 pt-3 space-y-1.5 text-sm leading-relaxed text-slate-700">
        <p data-testid="certificate-record-type">
          {zeroTax
            ? (isBn ? 'রেকর্ডের ধরন: শূন্য-কর মূল্যায়ন।' : 'Record type: Zero-tax assessment.')
            : (isBn ? 'রেকর্ডের ধরন: নমুনা পেমেন্ট · ট্রেজারি স্ক্রল ইস্যু হয়নি।' : 'Record type: Simulated payment · No Treasury scroll issued.')}
        </p>
        <p>{isBn ? 'এটি সরকারি কর-ক্রেডিট সনদ বা ব্যাংক/ট্রেজারি নিষ্পত্তির প্রমাণ নয়।' : 'This is not a government tax-credit certificate or proof of bank or Treasury settlement.'}</p>
        {cert.category === 'source_tax' && (
          <p data-testid="certificate-source-tax-notice">
            {isBn ? 'এই রেকর্ডে কর কর্তনকারীর ব্যক্তিগত কর ক্রেডিট প্রতিষ্ঠিত হয় না।' : 'Withholding-agent tax credit is not established by this record.'}
          </p>
        )}
        <p>{isBn ? 'এই নমুনার জন্য কোনো সরকারি যাচাইকরণ কিউআর কোড ইস্যু করা হয় না।' : 'No official verification QR is issued for this sample.'}</p>
        <div data-testid="certificate-verification" className="pt-1 flex flex-wrap items-center justify-between gap-2">
          <span>{isBn ? 'পেমেন্ট রেকর্ড যাচাইকরণ · অনুমোদিত অ্যাক্সেস প্রয়োজন।' : 'Payment record verification · Authorized access required.'}</span>
          <a href={`/verify?ref=${encodeURIComponent(cert.transactionRef)}`} className="no-print underline text-citizen-primary" data-testid="certificate-verification-link">
            {isBn ? 'পেমেন্ট রেকর্ড খুলুন' : 'Open payment record'}
          </a>
        </div>
        <p className="font-mono break-all">{cert.certificateId}</p>
      </footer>
    </article>
  );
};
