import React from 'react';
import { useTranslation } from 'react-i18next';
import { AppTextField } from '../../../design-system/forms';
import { GIFT_MAX_PAYER_EMAIL, GIFT_MAX_PAYER_REF, type GiftActualPayerInput } from '../giftTaxPayerValidation';
import type { GiftFormErrors } from '../giftTaxTypes';

interface GiftTaxPayerFieldsSectionProps {
  payer: GiftActualPayerInput;
  errors: GiftFormErrors;
  isAuthenticated: boolean;
  onChange: (field: keyof GiftActualPayerInput, val: string) => void;
}

export const GiftTaxPayerFieldsSection: React.FC<GiftTaxPayerFieldsSectionProps> = ({
  payer,
  errors,
  isAuthenticated,
  onChange,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';

  return (
    <section
      className="rounded-xl border border-[#dbe3ef] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
      data-testid="gift-actual-payer-section"
    >
      <div className="px-4 py-2.5 bg-[#fafbfc] dark:bg-slate-800/70 border-b border-[#e2e7ec] dark:border-slate-800 space-y-0.5">
        <h3 className="text-sm font-bold text-[#17243c] dark:text-white m-0">
          {isBn ? 'প্রকৃত পেমেন্টকারীর তথ্য (Actual Payer)' : 'Actual Payer Information'}
        </h3>
        <p className="text-xs text-[#526880] dark:text-slate-400 m-0">
          {isBn
            ? 'দাতা (On Behalf Of) ও গ্রহীতা (Through) থেকে পৃথকভাবে যিনি বাস্তবে অর্থ পরিশোধ করছেন।'
            : 'Identity of the person submitting payment, maintained separately from Donor (On Behalf Of) and Donee (Through).'}
        </p>
      </div>

      <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
        <AppTextField
          id="gift-payer-name"
          label={isBn ? 'প্রকৃত পেমেন্টকারীর আইনি নাম' : 'Actual payer legal name'}
          value={payer.payerName}
          required
          fullWidth
          onChange={(e) => onChange('payerName', e.target.value)}
          placeholder={isBn ? 'যেমন: মো. করিম উদ্দিন' : 'e.g. Md. Karim Uddin'}
          error={Boolean(errors.payerName)}
          helperText={errors.payerName || (isBn ? 'কমপক্ষে ২ অক্ষর' : 'Minimum 2 characters')}
          slotProps={{ htmlInput: { maxLength: 120, 'data-testid': 'gift-payer-name-input' } }}
        />

        <AppTextField
          id="gift-payer-mobile"
          label={isBn ? 'রসিদ মোবাইল নম্বর' : 'Receipt mobile number'}
          value={payer.payerMobile}
          required
          fullWidth
          onChange={(e) => onChange('payerMobile', e.target.value.replace(/[^\d]/g, '').slice(0, 11))}
          placeholder="017XXXXXXXX"
          error={Boolean(errors.payerMobile)}
          helperText={errors.payerMobile || (isBn ? '01[3-9] দিয়ে শুরু ১১ সংখ্যার নম্বর' : '01[3-9] followed by 8 digits')}
          slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 11, 'data-testid': 'gift-payer-mobile-input' } }}
        />

        <AppTextField
          id="gift-payer-email"
          type="email"
          label={isBn ? 'পেমেন্টকারীর ইমেইল (ঐচ্ছিক)' : 'Payer email (optional)'}
          value={payer.payerEmail}
          fullWidth
          onChange={(e) => onChange('payerEmail', e.target.value)}
          placeholder="payer@example.com"
          error={Boolean(errors.payerEmail)}
          helperText={errors.payerEmail || (isBn ? 'সর্বোচ্চ ২৫৪ অক্ষর' : 'Optional · max 254 characters')}
          slotProps={{ htmlInput: { maxLength: GIFT_MAX_PAYER_EMAIL, 'data-testid': 'gift-payer-email-input' } }}
        />

        <AppTextField
          id="gift-payer-tin"
          label={isBn ? 'পেমেন্টকারীর টিআইএন (ঐচ্ছিক)' : 'Payer TIN (optional)'}
          value={payer.payerTin}
          fullWidth
          onChange={(e) => onChange('payerTin', e.target.value.replace(/\D/g, '').slice(0, 13))}
          placeholder={isBn ? '১২ বা ১৩ সংখ্যার টিআইএন' : '12 or 13-digit TIN'}
          error={Boolean(errors.payerTin)}
          helperText={
            errors.payerTin ||
            (isAuthenticated
              ? (isBn ? 'ঐচ্ছিক · কেবল আপনার নিজস্ব যাচাইকৃত টিআইএন' : 'Optional · own verified TIN only')
              : (isBn ? 'ঐচ্ছিক · ১২ বা ১৩ সংখ্যার টিআইএন' : 'Optional · 12 or 13 digits'))
          }
          slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 13, 'data-testid': 'gift-payer-tin-input' } }}
        />

        <div className="sm:col-span-2">
          <AppTextField
            id="gift-payer-reference"
            label={isBn ? 'পেমেন্টকারীর রেফারেন্স (ঐচ্ছিক)' : 'Payer reference (optional)'}
            value={payer.payerReference}
            fullWidth
            onChange={(e) => onChange('payerReference', e.target.value)}
            placeholder={isBn ? 'যেমন: ব্যাংক বা নোটিশ রেফারেন্স' : 'e.g. Receipt / Notice reference'}
            error={Boolean(errors.payerReference)}
            helperText={errors.payerReference || `${payer.payerReference.length}/${GIFT_MAX_PAYER_REF}`}
            slotProps={{ htmlInput: { maxLength: GIFT_MAX_PAYER_REF, 'data-testid': 'gift-payer-reference-input' } }}
          />
        </div>
      </div>
    </section>
  );
};
