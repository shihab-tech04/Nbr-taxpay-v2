import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Copy } from 'lucide-react';
import { useBrandLogos } from '../../features/home/hooks/useBrandLogos';
import { AppIconButton } from '../../design-system/buttons';
import type { PaymentCertificateRecord } from '../../shared/certificateUtils';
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
  onCopySuccess?: (refId: string) => void;
}

export const CertificatePaper: React.FC<CertificatePaperProps> = ({
  cert,
  paperRef,
  onCopySuccess,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n?.language === 'bn';
  const brand = useBrandLogos();
  const [logoFailed, setLogoFailed] = useState(false);
  const title = isBn ? 'পেমেন্ট সনদ' : 'Payment Certificate';
  const amount = (value: number) => `৳ ${formatTakaAmount(value)}`;
  const recipient = (item: PaymentCertificateRecord['items'][number]) => {
    const passenger = cert.travelDetails?.passengers?.find(p => p.id === item.passengerId);
    return { name: passenger?.passengerName || item.taxpayerName || cert.beneficiaryName || cert.taxpayerName || '—', tin: passenger ? passenger.taxpayerTin : item.taxpayerTin || cert.beneficiaryTin || cert.taxpayerTin, passport: passenger?.passportMasked };
  };
  const [copyStatus, setCopyStatus] = useState<'idle' | 'done' | 'failed'>('idle');
  const zeroTax = isZeroTaxRecord({
    totalAmount: cert.totalAmount,
    paymentChannel: cert.paymentChannel,
  });

  const handleCopyRef = async () => {
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(cert.certificateId);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok && typeof document !== 'undefined' && typeof document.execCommand === 'function') {
      const ta = document.createElement('textarea');
      ta.value = cert.certificateId;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        ok = document.execCommand('copy');
      } catch {
        ok = false;
      }
      document.body.removeChild(ta);
    }
    if (ok) {
      setCopyStatus('done');
      onCopySuccess?.(cert.certificateId);
      setTimeout(() => setCopyStatus('idle'), 2000);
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
      <header className="space-y-3 border-b border-slate-200 pb-4" data-testid="universal-certificate-header">
        <div className="grid grid-cols-2 items-center gap-3 min-[651px]:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)_minmax(0,1fr)] min-[651px]:items-start">
          <img src={brand.nbrLogoUrl} alt={isBn ? 'জাতীয় রাজস্ব বোর্ড, বাংলাদেশ' : 'National Board of Revenue, Bangladesh'} width={793} height={157} className="block w-full h-auto object-contain bg-white" />
          <div className="col-span-2 row-start-2 min-w-0 text-center break-words min-[651px]:col-span-1 min-[651px]:row-start-1">
            <h3 className="text-[clamp(18px,2.4vw,24px)] font-bold leading-tight">{zeroTax ? (isBn ? 'শূন্য-কর মূল্যায়ন বিবরণী' : 'Zero-Tax Assessment Summary') : title}</h3>
            <p className="mt-1 text-sm">{cert.travelDetails ? (isBn ? 'ভ্রমণ কর' : 'Travel Tax') : (isBn ? 'আয়কর পরিশোধ' : 'Income Tax Payment')}</p>
            <p className="text-sm">{t('assessmentYear')}: {cert.assessmentYears}</p>
          </div>
          <img src={logoFailed ? brand.sohojkorFallbackUrl : brand.sohojkorLogoUrl} onError={() => setLogoFailed(true)} alt={isBn ? 'সহজকর' : 'Sohojkor'} className="col-start-2 row-start-1 block w-full max-h-[52px] h-auto object-contain bg-white min-[651px]:col-start-3" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 bg-teal-50 border border-teal-200 rounded-lg p-3">
          <span className="font-semibold">{isBn ? 'মোট অর্থ' : 'Total amount'}</span>
          <strong data-testid="payment-certificate-total" className="text-xl font-bold font-mono break-all">{amount(cert.totalAmount)}</strong>
        </div>
      </header>
      <section className="grid grid-cols-1 min-[651px]:grid-cols-3 gap-3 rounded-lg bg-slate-50 border border-slate-200 p-3">
        <div data-testid="payment-certificate-reference">
          <span className="block text-slate-700">{isBn ? 'সনদ রেফারেন্স' : 'Certificate reference'}</span>
          <div className="flex flex-wrap items-center gap-1.5">
            <strong className="font-mono break-all">{cert.certificateId}</strong>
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
              <span role="alert" className="text-[11px] text-rose-600">
                {isBn ? 'কপি করা যায়নি।' : 'Copy failed.'}
              </span>
            )}
          </div>
          </div>
        </div>
        <div><span className="block text-slate-700">{isBn ? 'পেমেন্ট রেফারেন্স' : 'Payment reference'}</span><strong className="font-mono break-all">{cert.transactionRef}</strong></div>
        <div><span className="block text-slate-700">{isBn ? 'পেমেন্টের তারিখ' : 'Payment date'}</span><strong>{Number.isFinite(Date.parse(cert.createdAt)) ? new Intl.DateTimeFormat(isBn ? 'bn-BD' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Dhaka' }).format(new Date(cert.createdAt)) : '—'}</strong></div>
      </section>
      <section className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
        <div><span className="text-slate-500 block">{t('challanNumberLabel')}</span><strong className="font-mono break-all">{formatChallanDisplay(cert.challanNumber, zeroTax, isBn)}</strong></div>
        <div><span className="text-slate-500 block">{isBn ? 'ব্যাংক রেফারেন্স' : 'Bank Reference'}</span><strong className="font-mono break-all">{formatBankRefDisplay(cert.bankRef, zeroTax, isBn)}</strong></div>
        <div><span className="text-slate-500 block">{isBn ? 'তারিখ ও মাধ্যম' : 'Date & Channel'}</span><strong>{new Date(cert.createdAt).toLocaleDateString()} · {formatChannelSummary({ paymentChannel: cert.paymentChannel, paymentChannelMode: cert.paymentChannelMode, isZeroTax: zeroTax, isBn })}</strong></div>
        <div><span className="text-slate-500 block">{isBn ? 'প্রদানকারী' : 'Payer'}</span><strong className="break-words">{cert.taxpayerName || (isBn ? 'ওয়াক-ইন করদাতা' : 'Walk-In Taxpayer')}</strong></div>
        <div><span className="text-slate-500 block">{t('taxpayerTin')}</span><strong className="font-mono">{cert.taxpayerTin || 'Walk-In'}</strong></div>
        <div><span className="text-slate-500 block">{t('assessmentYear')}</span><strong className="font-mono">{cert.assessmentYears}</strong></div>
        {cert.beneficiaryTin && (
          <div className="col-span-2 sm:col-span-3">
            <span className="text-slate-500 block">{isBn ? 'সুবিধাভোগী / প্রাপক' : 'Recipient / Beneficiary'}</span>
            <strong className="break-words">{cert.beneficiaryName} (TIN: {cert.beneficiaryTin})</strong>
          </div>
        )}
        {cert.giftDate && (
          <div><span className="text-slate-500 block">{t('giftDate')}</span><strong className="font-mono">{cert.giftDate}</strong></div>
        )}
        {cert.travelDetails && (
          <TravelManifestBlock
            travelDetails={cert.travelDetails}
            totalAmount={cert.totalAmount}
            testId="certificate-travel-manifest"
          />
        )}
      </section>

      <section>
        <h3 className="mb-2 font-semibold">{isBn ? 'প্রাপক ও পেমেন্ট বরাদ্দ' : 'Recipients and payment allocations'}</h3>
        <div data-pdf-scroll="true" data-testid="payment-certificate-allocation-table-wrap" className="hidden min-[651px]:block print:block border border-slate-200 rounded-lg overflow-x-auto">
          <table data-testid="payment-certificate-allocation-table" className="w-full table-fixed border-collapse text-left break-words">
            <thead className="bg-slate-100 text-slate-700">
              <tr>
                <th scope="col" className="p-2 font-semibold">{isBn ? 'করদাতা / যাত্রী' : 'Taxpayer / passenger'}</th>
                <th scope="col" className="p-2 font-semibold">{isBn ? 'খাত / বিবরণ' : 'Tax head / description'}</th>
                <th scope="col" className="p-2 font-semibold">{isBn ? 'করবর্ষ / যাত্রার তারিখ' : 'Assessment year / travel date'}</th>
                <th scope="col" className="p-2 font-semibold text-right">{isBn ? 'বরাদ্দের পরিমাণ' : 'Allocated amount'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {cert.items.map((item, idx) => {
                const r = recipient(item);
                return <tr key={idx} data-testid="payment-certificate-line-row" className="break-inside-avoid">
                  <td className="p-2 align-top"><strong>{r.name}</strong>{r.tin && <span className="block font-mono break-all text-xs">{r.tin}</span>}{r.passport && <span className="block text-xs">{r.passport}</span>}</td>
                  <td className="p-2 align-top">{isBn ? item.headNameBn : item.headNameEn}<span className="block text-xs font-mono">{item.headCode}</span>{item.remarks && <p className="whitespace-pre-wrap break-words text-xs">{item.remarks}</p>}</td>
                  <td className="p-2 align-top">{cert.travelDetails?.travelDate || item.assessmentYear || '—'}</td>
                  <td className="p-2 align-top text-right font-mono font-semibold break-all">{amount(item.amount)}</td>
                </tr>;
              })}
            </tbody>
            <tfoot className="bg-teal-50 border-t border-slate-200 font-bold">
              <tr><th scope="row" colSpan={3} className="p-2 text-right">{isBn ? 'মোট অর্থ' : 'Total amount'}</th><td data-testid="payment-certificate-total-row" className="p-2 text-right font-mono break-all">{amount(cert.totalAmount)}</td></tr>
            </tfoot>
          </table>
        </div>
        <div data-testid="payment-certificate-mobile-lines" className="min-[651px]:hidden print:hidden rounded-lg border border-slate-200 overflow-hidden">
          {cert.items.map((item, idx) => {
            const r = recipient(item);
            return <article key={idx} data-testid="payment-certificate-line-card" className="border-b border-slate-200 px-3 py-3 break-inside-avoid">
              <strong className="block break-words">{r.name}</strong>{r.tin && <span className="block font-mono break-all text-xs">{r.tin}</span>}{r.passport && <span className="block text-xs">{r.passport}</span>}
              <dl className="mt-2 grid grid-cols-2 gap-2 text-xs">
                <div className="col-span-2"><dt className="text-slate-700">{isBn ? 'খাত / বিবরণ' : 'Tax head / description'}</dt><dd className="mt-1 break-words font-medium">{isBn ? item.headNameBn : item.headNameEn}<span className="block font-mono">{item.headCode}</span>{item.remarks && <p className="whitespace-pre-wrap break-words">{item.remarks}</p>}</dd></div>
                <div><dt className="text-slate-700">{isBn ? 'করবর্ষ / যাত্রার তারিখ' : 'Assessment year / travel date'}</dt><dd className="mt-1 font-medium">{cert.travelDetails?.travelDate || item.assessmentYear || '—'}</dd></div>
                <div className="text-right"><dt className="text-slate-700">{isBn ? 'বরাদ্দের পরিমাণ' : 'Allocated amount'}</dt><dd className="mt-1 font-bold font-mono break-all">{amount(item.amount)}</dd></div>
              </dl>
            </article>;
          })}
          <div className="flex items-center justify-between gap-3 bg-teal-50 px-3 py-3 font-bold"><span>{isBn ? 'মোট অর্থ' : 'Total amount'}</span><span className="font-mono break-all">{amount(cert.totalAmount)}</span></div>
        </div>
      </section>

      {Boolean(cert.remarks) && (
        <section className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
          <div className="font-semibold text-slate-800">{isBn ? 'পেমেন্ট মন্তব্য / চালান রেফারেন্স' : 'Payment Remarks / Invoice Reference'}</div>
          <p data-testid="certificate-payment-remarks" className="whitespace-pre-wrap break-words text-slate-700 m-0">{cert.remarks}</p>
        </section>
      )}

      <footer data-testid="certificate-lifecycle-note" className="border-t border-slate-200 pt-3 space-y-2 text-xs leading-relaxed text-slate-700">
        <p>{isBn ? cert.lifecycleNoteBn : cert.lifecycleNoteEn}</p>
        <p>{isBn ? 'এটি সরকারি কর-ক্রেডিট সনদ বা ব্যাংক/ট্রেজারি নিষ্পত্তির প্রমাণ নয়।' : 'This is not a government tax-credit certificate or proof of bank or Treasury settlement.'}</p>
        <p className="font-mono break-all">{cert.certificateId}</p>
      </footer>
    </article>
  );
};
