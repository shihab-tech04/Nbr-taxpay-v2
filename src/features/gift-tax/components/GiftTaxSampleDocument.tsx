import React, { useRef, useState } from 'react';
import { ArrowLeft, Download, Printer } from 'lucide-react';
import { CertificateBrandHeader } from '../../../components/certificates/CertificateBrandHeader';
import { AppButton } from '../../../design-system/buttons';
import { formatYmdDisplay, maskTinForDisplay } from '../../../design-system/forms';
import { exportHtmlElementToPdf } from '../../../shared/certificatePdfExport';
import { printHtmlElementDocument } from '../../../shared/printHtmlDocument';
import type { Language } from '../../../types/tax';
import { resolveGiftAssessmentYear } from '../giftTaxDate';
import { formatGiftTaka, getRelationshipLabel } from '../giftTaxLogic';
import {
  getGiftDeclaredRoleLabel,
  getGiftExemptionStatusDisplay,
  resolveDonorZoneCircleDisplay,
  type GiftDeclaredRole,
} from '../giftTaxRelationshipEligibility';
import type { GiftPartyRecord, GiftRelationship, GiftTaxCalculation } from '../giftTaxTypes';

interface GiftTaxSampleDocumentProps {
  language: Language;
  kind: 'zero-review' | 'payment-review';
  donor: GiftPartyRecord;
  donee: GiftPartyRecord;
  relationship: GiftRelationship | '';
  relationshipTag: string;
  giftDate: string;
  assessmentYear?: string;
  declaredRole?: GiftDeclaredRole;
  claimExemption?: boolean;
  description?: string;
  remarks: string;
  calculation: GiftTaxCalculation;
  sampleReference?: string;
  onBack?: () => void;
}

export const GiftTaxSampleDocument: React.FC<GiftTaxSampleDocumentProps> = ({
  language, kind, donor, donee, relationship, relationshipTag, giftDate,
  assessmentYear, declaredRole = 'donor', claimExemption = false, description = '',
  remarks, calculation, sampleReference, onBack,
}) => {
  const isBn = language === 'bn';
  const tr = (en: string, bn: string) => (isBn ? bn : en);
  const [downloading, setDownloading] = useState(false);
  const [exportError, setExportError] = useState(false);
  const paperRef = useRef<HTMLDivElement>(null);

  const ay = resolveGiftAssessmentYear(assessmentYear, giftDate) ?? '—';
  const relLabel = relationship
    ? (relationship === 'Others' && relationshipTag.trim() ? `${getRelationshipLabel(relationship, language)} · ${relationshipTag.trim()}` : getRelationshipLabel(relationship, language))
    : '—';
  const { zoneText, circleText } = resolveDonorZoneCircleDisplay(donor, isBn);
  const warning = tr(
    'SIMULATION ONLY — NOT AN OFFICIAL CERTIFICATE. No government issuance, tax payment, legal exemption, Treasury settlement or donor credit is established.',
    'শুধু সিমুলেশন — সরকারি সনদ নয়। সরকারি ইস্যু, কর পরিশোধ, আইনগত অব্যাহতি, ট্রেজারি নিষ্পত্তি বা দাতার কর ক্রেডিট প্রতিষ্ঠিত হয়নি।'
  );
  const rows: Array<[string, string]> = [
    [tr('Donor', 'দাতা'), `${donor.name} · ${maskTinForDisplay(donor.tin)}`],
    [tr('Donor Zone & Circle', 'দাতার অঞ্চল ও সার্কেল'), `${zoneText} · ${circleText}`],
    [tr('Donee', 'গ্রহীতা'), `${donee.name} · ${maskTinForDisplay(donee.tin)}`],
    [tr('Relationship', 'সম্পর্ক'), relLabel],
    [tr('Declared Role', 'ঘোষিত ভূমিকা'), getGiftDeclaredRoleLabel(declaredRole, isBn)],
    [tr('Exemption Status', 'অব্যাহতির অবস্থা'), getGiftExemptionStatusDisplay(claimExemption, calculation.exemptionApplied, isBn)],
    [tr('Gift date', 'দানের তারিখ'), giftDate ? formatYmdDisplay(giftDate, language) : '—'],
    [tr('Assessment year', 'করবর্ষ'), ay],
    ...(description.trim() ? [[tr('Description', 'বিবরণ'), description.trim()] as [string, string]] : []),
    [tr('Remarks', 'মন্তব্য'), remarks || '—'],
    [tr('Review status', 'পর্যালোচনার অবস্থা'), kind === 'zero-review'
      ? tr('Zero payable in sample — no payment initiated', 'নমুনায় শূন্য পরিশোধযোগ্য — কোনো পেমেন্ট শুরু হয়নি')
      : tr('Sample payment record only — no settlement', 'শুধু নমুনা পেমেন্ট রেকর্ড — কোনো নিষ্পত্তি নয়')],
    ...(sampleReference ? [[tr('Sample reference', 'নমুনা রেফারেন্স'), sampleReference] as [string, string]] : []),
  ];

  const handleDownload = async () => {
    if (downloading) return;
    setDownloading(true);
    setExportError(false);
    const hasDisclosure = Boolean(paperRef.current?.querySelector('[data-testid="gift-tax-sample-disclosure"]'));
    const ok = hasDisclosure && await exportHtmlElementToPdf({
      paperElement: paperRef.current,
      fileName: 'Sohojkor-GIFT_TAX_SAMPLE_ONLY.pdf',
      title: 'SIMULATION ONLY - NOT AN OFFICIAL CERTIFICATE',
    });
    if (!ok) setExportError(true);
    setDownloading(false);
  };

  const handlePrint = () => {
    const ok = printHtmlElementDocument({
      paperElement: paperRef.current,
      title: 'SIMULATION ONLY — Sample Gift Tax review',
      lang: language,
      frameId: 'gift-tax-sample-print-frame',
    });
    setExportError(!ok);
  };

  return (
    <div className="space-y-4" data-testid="gift-tax-sample-certificate">
      <div className={`flex flex-wrap items-center ${onBack ? 'justify-between' : 'justify-end'} gap-2 no-print`}>
        {onBack && (
          <AppButton actionType="secondary" size="small" startIcon={<ArrowLeft size={15} />} onClick={onBack}>
            {tr('Back to payment result', 'পেমেন্টের ফলে ফিরুন')}
          </AppButton>
        )}
        <div className="flex flex-wrap gap-2">
          <AppButton actionType="secondary" surface="outlined" size="small" startIcon={<Download size={16} />} disabled={downloading} onClick={() => void handleDownload()}>
            {tr('Download sample', 'নমুনা ডাউনলোড')}
          </AppButton>
          <AppButton actionType="secondary" size="small" startIcon={<Printer size={16} />} onClick={handlePrint}>
            {tr('Print sample', 'নমুনা প্রিন্ট')}
          </AppButton>
        </div>
      </div>
      {exportError && <p role="alert" className="text-sm text-citizen-status-error m-0">{tr('Unable to download or print the sample. Try again.', 'নমুনা ডাউনলোড বা প্রিন্ট করা যায়নি। আবার চেষ্টা করুন।')}</p>}

      <div ref={paperRef} className="bg-white text-slate-900 rounded-xl border border-slate-200 p-5 space-y-4 text-sm" lang={language}>
        <article className="space-y-4">
          <CertificateBrandHeader
            isBn={isBn}
            title={tr('Sample Gift Tax certificate', 'নমুনা দানকর সনদ')}
            subtitle={tr('Illustrative review only — not issued', 'শুধু নমুনা পর্যালোচনা — ইস্যু করা হয়নি')}
            assessmentYearLine={`${tr('Assessment year', 'করবর্ষ')}: ${ay}`}
          />

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 m-0">
            {rows.map(([label, val]) => (
              <div key={label}>
                <dt className="text-slate-600">{label}</dt>
                <dd className="m-0 mt-0.5 font-semibold text-slate-900 break-words whitespace-pre-wrap">{val}</dd>
              </div>
            ))}
          </dl>

          <section className="border border-slate-200 rounded-xl overflow-hidden bg-white">
            <h4 className="px-3.5 py-2.5 bg-[#f3f4f6] text-sm font-semibold text-slate-900 m-0">{tr('Payment breakdown', 'পেমেন্টের বিবরণ')}</h4>
            <table className="w-full border-separate border-spacing-[2px] text-sm" data-testid="gift-tax-sample-breakdown">
              <thead className="bg-[#f3f4f6] text-slate-600">
                <tr><th scope="col" className="p-1.5 rounded bg-[#f3f4f6] text-left font-normal">{tr('Description', 'বিবরণ')}</th><th scope="col" className="p-1.5 rounded bg-[#f3f4f6] text-right font-normal">{tr('Amount', 'পরিমাণ')}</th></tr>
              </thead>
              <tbody>
                <tr><th scope="row" className="p-1.5 rounded bg-white text-left font-normal text-slate-700">{tr('Gift amount', 'দানের পরিমাণ')}</th><td className="p-1.5 rounded bg-white text-right font-mono tabular-nums font-normal">৳ {formatGiftTaka(calculation.giftAmount)}</td></tr>
                <tr><th scope="row" className="p-1.5 rounded bg-white text-left font-normal text-slate-700">{tr('Actual exempted amount', 'প্রকৃত অব্যাহতিপ্রাপ্ত পরিমাণ')}</th><td className="p-1.5 rounded bg-white text-right font-mono tabular-nums font-normal">৳ {formatGiftTaka(calculation.actualExemptedAmount)}</td></tr>
                <tr><th scope="row" className="p-1.5 rounded bg-white text-left font-normal text-slate-700">{tr('Taxable amount', 'করযোগ্য পরিমাণ')}</th><td className="p-1.5 rounded bg-white text-right font-mono tabular-nums font-normal">৳ {formatGiftTaka(calculation.taxableAmount)}</td></tr>
              </tbody>
              <tfoot className="bg-[#f6f0fc] font-semibold text-slate-900">
                <tr><th scope="row" className="p-1.5 rounded bg-[#f6f0fc] text-left font-semibold">{tr('Estimated Gift Tax', 'আনুমানিক দানকর')}</th><td className="p-1.5 rounded bg-[#f6f0fc] text-right font-mono tabular-nums font-semibold">৳ {formatGiftTaka(calculation.calculatedTax)}</td></tr>
              </tfoot>
            </table>
          </section>

          <footer className="border-t border-slate-200 pt-3 space-y-1.5 text-sm text-slate-700">
            <p className="font-semibold m-0" data-testid="gift-tax-sample-disclosure">{warning}</p>
            <p className="m-0">{tr('No official verification QR is issued for this sample.', 'এই নমুনার জন্য কোনো সরকারি যাচাইকরণ কিউআর কোড ইস্যু করা হয় না।')}</p>
            <p className="font-mono m-0">{tr('Page 1 / 1', 'পৃষ্ঠা ১ / ১')}</p>
          </footer>
        </article>
      </div>
    </div>
  );
};
