import React from 'react';
import { useTranslation } from 'react-i18next';
import Alert from '@mui/material/Alert';
import { ArrowLeft, ArrowRight, CheckCircle, Pencil, Save } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { formatYmdDisplay, maskTinForDisplay } from '../../../design-system/forms';
import { AppCheckbox } from '../../../design-system/selection';
import { amountInTakaWords } from '../../../components/payments/amountInWords';
import { getRelationshipLabel } from '../giftTaxLogic';
import type { GiftPartyRecord, GiftRelationship, GiftTaxCalculation } from '../giftTaxTypes';

interface GiftTaxPreviewStepProps {
  donor: GiftPartyRecord;
  donee: GiftPartyRecord;
  relationship: GiftRelationship;
  relationshipTag: string;
  giftDate: string;
  description: string;
  remarks: string;
  calculation: GiftTaxCalculation;
  acknowledged: boolean;
  ackError?: string;
  submitError?: string;
  isAuthenticated: boolean;
  onChangeAcknowledged: (checked: boolean) => void;
  onEditParties: () => void;
  onEditValuation: () => void;
  onSaveDraft: () => void;
  onBack: () => void;
  onProceed: () => void;
}

export const GiftTaxPreviewStep: React.FC<GiftTaxPreviewStepProps> = (p) => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const isBn = lang === 'bn';
  const isZeroTax = p.calculation.calculatedTax === 0;
  const relSummary =
    p.relationship === 'Others' && p.relationshipTag.trim()
      ? `${getRelationshipLabel(p.relationship, lang)} · ${p.relationshipTag.trim()}`
      : getRelationshipLabel(p.relationship, lang);
  const taxWords = amountInTakaWords(p.calculation.calculatedTax, lang);

  return (
    <div className="space-y-5" data-testid="gift-stage-3">
      <h3 className="text-base font-bold text-[#17243c] dark:text-white m-0">
        {isBn ? 'ধাপ ৩: চূড়ান্ত দানকর প্রিভিউ' : 'Stage 3 — Final Gift Tax Preview'}
      </h3>

      {p.submitError && <Alert severity="error" data-testid="payment-submit-error">{p.submitError}</Alert>}

      <section className="rounded-xl border border-[#dbe3ef] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="min-h-[48px] px-4 py-2.5 bg-[#fafbfc] dark:bg-slate-800/70 border-b border-[#e2e7ec] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-[#17243c] dark:text-white m-0">
            {isBn ? 'দানকরের চূড়ান্ত বিবরণ' : 'Gift Tax Payment Summary'}
          </h4>
          <div className="flex flex-wrap items-center gap-2">
            <AppButton actionType="secondary" surface="outlined" size="small" startIcon={<Pencil size={13} />} onClick={p.onEditParties} data-testid="gift-edit-parties-btn">
              {isBn ? 'পক্ষ সম্পাদনা' : 'Edit Parties'}
            </AppButton>
            <AppButton actionType="secondary" surface="outlined" size="small" startIcon={<Pencil size={13} />} onClick={p.onEditValuation} data-testid="gift-edit-valuation-btn">
              {t('edit')}
            </AppButton>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <tbody className="divide-y divide-[#e4eaf3] dark:divide-slate-800">
              <tr>
                <th className="w-[42%] px-4 py-3 text-left font-semibold text-[#566982] dark:text-slate-400 align-top">
                  {isBn ? 'দাতা (কর ক্রেডিট ও পক্ষভুক্তি / On Behalf Of)' : 'Donor (Credit Attribution & On Behalf Of)'}
                </th>
                <td className="px-4 py-3 text-right font-semibold text-[#1a2b47] dark:text-white">
                  {p.donor.name} <span className="font-mono font-normal text-[#566982] dark:text-slate-400">({maskTinForDisplay(p.donor.tin)})</span>
                </td>
              </tr>
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-[#566982] dark:text-slate-400 align-top">
                  {isBn ? 'গ্রহীতা (যার মাধ্যমে / Through)' : 'Donee (Through)'}
                </th>
                <td className="px-4 py-3 text-right font-semibold text-[#1a2b47] dark:text-white">
                  {p.donee.name} <span className="font-mono font-normal text-[#566982] dark:text-slate-400">({maskTinForDisplay(p.donee.tin)})</span>
                </td>
              </tr>
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-[#566982] dark:text-slate-400">{t('relationship')}</th>
                <td className="px-4 py-3 text-right font-semibold text-[#1a2b47] dark:text-white">{relSummary}</td>
              </tr>
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-[#566982] dark:text-slate-400">{t('giftValueBdt')}</th>
                <td className="px-4 py-3 text-right font-mono font-semibold text-[#1a2b47] dark:text-white">৳ {p.calculation.giftAmount.toLocaleString()}</td>
              </tr>
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-[#566982] dark:text-slate-400">{t('giftDate')}</th>
                <td className="px-4 py-3 text-right font-mono font-semibold text-[#1a2b47] dark:text-white">{formatYmdDisplay(p.giftDate, lang)}</td>
              </tr>
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-[#566982] dark:text-slate-400">{t('giftDescription')}</th>
                <td className="px-4 py-3 text-right font-semibold text-[#1a2b47] dark:text-white">{p.description}</td>
              </tr>
              {p.remarks.trim() && (
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-[#566982] dark:text-slate-400">{t('giftRemarksOptional')}</th>
                  <td className="px-4 py-3 text-right font-medium text-[#1a2b47] dark:text-white whitespace-pre-wrap break-words">{p.remarks.trim()}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3.5 bg-[#fafbfc] dark:bg-slate-800/40 border-t border-[#e2e7ec] dark:border-slate-800 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold text-[#17243c] dark:text-slate-200">
              {isBn ? 'উদাহরণমূলক প্রাক্কলন (সরকারি দায় নয়):' : 'Illustrative Gift Tax Estimate (Not Official):'}
            </span>
            <strong className="text-xl font-bold font-mono text-[#6c3e9e] dark:text-purple-300">
              ৳ {p.calculation.calculatedTax.toLocaleString()}
            </strong>
          </div>
          {taxWords && <p className="text-sm text-[#66788c] dark:text-slate-400 m-0 text-right">{taxWords}</p>}
        </div>
      </section>

      <div className="p-3.5 rounded-xl border border-[#e8ca91] bg-[#fff8ea] text-[#704719] dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-200 text-sm leading-relaxed">
        {t('giftTaxDonorCreditNote')}
      </div>

      {isZeroTax && (
        <div className="space-y-3">
          <Alert severity="info" data-testid="gift-zero-tax-notice">
            {isBn
              ? 'ঘোষিত দানের মূল্য ২০,০০০ টাকার অব্যাহতি সীমার মধ্যে রয়েছে (প্রাক্কলিত কর ৳ ০)। কোনো পেমেন্ট মাধ্যম ছাড়াই শূন্য-কর ঘোষণা সম্পন্ন করা যাবে।'
              : 'Declared gift value falls within the ৳20,000 exempt allowance (৳0 estimated tax). No payment channel is needed to record this zero-tax declaration.'}
          </Alert>
          <AppCheckbox
            data-testid="gift-preview-ack-checkbox"
            checked={p.acknowledged}
            previewRestricted
            onChange={(_, checked) => p.onChangeAcknowledged(checked)}
            label={isBn
              ? 'আমি নিশ্চিত করছি যে দাতার ক্রেডিট, গ্রহীতার (Through) তথ্য ও শূন্য-কর প্রাক্কলন সঠিক এবং এটি কেবল একটি নমুনা ঘোষণা।'
              : 'I confirm Donor credit attribution (On Behalf Of), Donee (Through), and understand this zero-tax summary is an illustrative non-statutory preview.'}
          />
          {p.ackError && <Alert severity="error" data-testid="gift-ack-error">{p.ackError}</Alert>}
        </div>
      )}

      <div className="flex flex-wrap justify-between items-center gap-3 pt-1">
        <div className="flex items-center gap-2">
          <AppButton actionType="secondary" startIcon={<ArrowLeft size={15} />} onClick={p.onBack} sx={{ minHeight: 45, borderRadius: '9px' }}>{t('back')}</AppButton>
          {p.isAuthenticated && <AppButton actionType="secondary" surface="outlined" startIcon={<Save size={15} />} onClick={p.onSaveDraft} previewRestricted sx={{ minHeight: 45, borderRadius: '9px' }}>{t('saveDraft')}</AppButton>}
        </div>
        <AppButton
          actionType="primary"
          intent={isZeroTax ? 'confirm' : undefined}
          previewRestricted
          endIcon={isZeroTax ? <CheckCircle size={16} /> : <ArrowRight size={16} />}
          onClick={p.onProceed}
          data-testid="gift-proceed-channel-btn"
          sx={{ minHeight: 45, px: 3, borderRadius: '9px', flex: '1 1 240px', ...(isZeroTax ? {} : { bgcolor: '#2d5eac', '&:hover': { bgcolor: '#194780' } }) }}
        >
          {isZeroTax
            ? (isBn ? 'শূন্য-কর ঘোষণা সম্পন্ন করুন' : 'Complete Zero-Tax Declaration')
            : (isBn ? 'পেমেন্ট মাধ্যমে এগিয়ে যান' : 'Proceed to Payment Channel')}
        </AppButton>
      </div>
    </div>
  );
};
