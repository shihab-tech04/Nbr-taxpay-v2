import React from 'react';
import { useTranslation } from 'react-i18next';
import Alert from '@mui/material/Alert';
import { ArrowLeft, ArrowRight, CheckCircle, Pencil, Save } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { AppTextArea, formatYmdDisplay, maskTinForDisplay } from '../../../design-system/forms';
import { AppCheckbox } from '../../../design-system/selection';
import { amountInTakaWords } from '../../../components/payments/amountInWords';
import { GIFT_MAX_REMARKS_UNITS, formatGiftTaka, getRelationshipLabel } from '../giftTaxLogic';
import type { GiftPartyRecord, GiftRelationship, GiftTaxCalculation } from '../giftTaxTypes';

interface GiftTaxPreviewStepProps {
  donor: GiftPartyRecord;
  donee: GiftPartyRecord;
  relationship: GiftRelationship;
  relationshipTag: string;
  giftDate: string;
  description: string;
  remarks: string;
  remarksError?: string;
  calculation: GiftTaxCalculation;
  acknowledged: boolean;
  ackError?: string;
  submitError?: string;
  isAuthenticated: boolean;
  hideInlineFooter?: boolean;
  onChangeRemarks?: (val: string) => void;
  onChangeAcknowledged: (checked: boolean) => void;
  onEditParties: () => void;
  onEditValuation: () => void;
  onSaveDraft: () => void;
  onBack: () => void;
  onProceed: () => void;
  onClosePreview?: () => void;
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
      {p.submitError && <Alert severity="error" data-testid="payment-submit-error">{p.submitError}</Alert>}

      <section className="rounded-xl border border-[#dbe3ef] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="min-h-[48px] px-4 py-2.5 bg-[#fafbfc] dark:bg-slate-800/70 border-b border-[#e2e7ec] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#17243c] dark:text-white m-0">
            {isBn ? 'পেমেন্টের বিবরণ' : 'Payment details'}
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <AppButton actionType="secondary" surface="outlined" size="small" startIcon={<Pencil size={13} />} onClick={p.onEditParties} data-testid="gift-edit-parties-btn">
              {isBn ? 'দাতা / গ্রহীতা' : 'Donor / Donee'}
            </AppButton>
            <AppButton actionType="secondary" surface="outlined" size="small" startIcon={<Pencil size={13} />} onClick={p.onEditValuation} data-testid="gift-edit-valuation-btn">
              {isBn ? 'দান ও পরিমাণ' : 'Gift & amount'}
            </AppButton>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <tbody className="divide-y divide-[#e4eaf3] dark:divide-slate-800">
              <tr>
                <th className="w-[42%] px-4 py-3 text-left font-semibold text-[#566982] dark:text-slate-400 align-top">
                  {isBn ? 'দাতা (যার পক্ষে — চালানের ৩য় কলাম)' : 'Donor (On Behalf Of — challan column 3)'}
                </th>
                <td className="px-4 py-3 text-right font-semibold text-[#1a2b47] dark:text-white">
                  {p.donor.name} <span className="font-mono font-normal text-[#566982] dark:text-slate-400">({maskTinForDisplay(p.donor.tin)})</span>
                </td>
              </tr>
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-[#566982] dark:text-slate-400 align-top">
                  {isBn ? 'গ্রহীতা (মাধ্যম — চালানের ২য় কলাম)' : 'Donee (Through — challan column 2)'}
                </th>
                <td className="px-4 py-3 text-right font-semibold text-[#1a2b47] dark:text-white">
                  {p.donee.name} <span className="font-mono font-normal text-[#566982] dark:text-slate-400">({maskTinForDisplay(p.donee.tin)})</span>
                </td>
              </tr>
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-[#566982] dark:text-slate-400">{isBn ? 'ট্যাগ / সম্পর্ক' : 'Tag / Relationship'}</th>
                <td className="px-4 py-3 text-right font-semibold text-[#1a2b47] dark:text-white">{relSummary}</td>
              </tr>
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-[#566982] dark:text-slate-400">{isBn ? 'দানের পরিমাণ' : 'Gift amount'}</th>
                <td className="px-4 py-3 text-right font-mono font-semibold text-[#1a2b47] dark:text-white">৳ {formatGiftTaka(p.calculation.giftAmount)}</td>
              </tr>
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-[#566982] dark:text-slate-400">{isBn ? 'দানের তারিখ' : 'Date of gift'}</th>
                <td className="px-4 py-3 text-right font-mono font-semibold text-[#1a2b47] dark:text-white">{formatYmdDisplay(p.giftDate, lang)}</td>
              </tr>
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-[#566982] dark:text-slate-400">{isBn ? 'দানের বিবরণ' : 'Gift description'}</th>
                <td className="px-4 py-3 text-right font-semibold text-[#1a2b47] dark:text-white whitespace-pre-wrap break-words">{p.description.trim() || '—'}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3.5 bg-[#fafbfc] dark:bg-slate-800/40 border-t border-[#e2e7ec] dark:border-slate-800 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold text-[#17243c] dark:text-slate-200">
              {isBn ? 'আনুমানিক দানকরের মোট (সরকারি দায় নয়):' : 'Estimated Gift Tax total (Illustrative, Not Official):'}
            </span>
            <strong className="text-xl font-bold font-mono text-[#6c3e9e] dark:text-purple-300" data-testid="gift-preview-tax-total">
              ৳ {formatGiftTaka(p.calculation.calculatedTax)}
            </strong>
          </div>
          {taxWords && <p className="text-sm text-[#66788c] dark:text-slate-400 m-0 text-right">{taxWords}</p>}
        </div>
      </section>

      <section className="rounded-xl border border-[#dbe3ef] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden" data-testid="gift-preview-remarks-section">
        <div className="px-4 py-2.5 bg-[#fafbfc] dark:bg-slate-800/70 border-b border-[#e2e7ec] dark:border-slate-800 flex items-center justify-between gap-2">
          <label htmlFor="gift-tax-final-remarks" className="text-sm font-bold text-[#17243c] dark:text-white">
            {isBn ? 'পেমেন্টের মন্তব্য / ইনভয়েস রেফারেন্স' : 'Payment Remarks / Invoice Reference'}{' '}
            <span className="font-normal text-[#566982] dark:text-slate-400">{isBn ? '(ঐচ্ছিক)' : '(Optional)'}</span>
          </label>
          <span className="text-xs font-mono text-[#566982] dark:text-slate-400">{p.remarks.length}/{GIFT_MAX_REMARKS_UNITS}</span>
        </div>
        <div className="p-4 space-y-1.5">
          <AppTextArea
            id="gift-tax-final-remarks"
            rows={4}
            value={p.remarks}
            onChange={(e) => p.onChangeRemarks?.(e.target.value)}
            placeholder={isBn ? 'যেমন দানের দলিল বা পেমেন্ট রেফারেন্স' : 'e.g. Gift document or payment reference'}
            error={Boolean(p.remarksError)}
            helperText={p.remarksError || (isBn ? 'সর্বোচ্চ ৪,০০০ অক্ষর (অক্ষত অবস্থায় সংরক্ষিত)' : 'Maximum 4,000 characters (exact text preserved)')}
            slotProps={{ htmlInput: { maxLength: GIFT_MAX_REMARKS_UNITS, 'data-testid': 'gift-final-remarks-textarea', 'aria-label': isBn ? 'মন্তব্য' : 'Remarks' } }}
          />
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

      {p.onClosePreview && (
        <div className="flex justify-start">
          <AppButton actionType="secondary" surface="ghost" size="small" onClick={p.onClosePreview} data-testid="gift-close-preview-btn">
            {isBn ? 'পর্যালোচনা বন্ধ করুন' : 'Close preview'}
          </AppButton>
        </div>
      )}

      {!p.hideInlineFooter && (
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
      )}
    </div>
  );
};
