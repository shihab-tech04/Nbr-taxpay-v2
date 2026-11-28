import React from 'react';
import { useTranslation } from 'react-i18next';
import Alert from '@mui/material/Alert';
import { ArrowRight, CheckCircle, Edit3 } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { AppTextField } from '../../../design-system/forms';
import { AppCheckbox } from '../../../design-system/selection';
import { getTravelRateBandLabel } from '../travelTaxMessages';
import {
  TRAVEL_TAX_ECONOMIC_CODE,
  TRAVEL_TAX_YEAR,
  type ConfirmedPassenger,
  type TravelDetailsInput,
} from '../travelTaxTypes';

interface TravelTaxPreviewStepProps {
  passengers: ReadonlyArray<ConfirmedPassenger & { ageOnTravelDate: number; amount: number }>;
  details: TravelDetailsInput;
  totalAmount: number;
  receiptMobile: string;
  mobileError?: string;
  submitError?: string;
  passengersConfirmed?: boolean;
  isAuthenticated: boolean;
  onChangePassengersConfirmed?: (checked: boolean) => void;
  onChangeReceiptMobile: (val: string) => void;
  onEditPassengers: () => void;
  onEditDetails: () => void;
  onSaveDraft: () => void;
  onProceed: () => void;
}

export const TravelTaxPreviewStep: React.FC<TravelTaxPreviewStepProps> = ({
  passengers, details, totalAmount, receiptMobile, mobileError, submitError,
  passengersConfirmed = true, isAuthenticated, onChangePassengersConfirmed,
  onChangeReceiptMobile, onEditPassengers, onEditDetails, onSaveDraft, onProceed,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const lang = isBn ? 'bn' : 'en';
  const modeDisplay = details.travelMode === 'Water'
    ? (isBn ? 'জলপথ (Water)' : 'Water')
    : (isBn ? 'স্থলপথ (Land)' : 'Land');

  return (
    <div data-testid="travel-stage-3" className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <h2 className="text-lg font-bold">{isBn ? 'ধাপ ৩: চূড়ান্ত ভ্রমণ কর প্রিভিউ' : 'Stage 3: Final Travel Tax Preview'}</h2>
        <span className="text-xs font-mono text-slate-500">
          {t('travelTaxYearLabel')}: {TRAVEL_TAX_YEAR} · {t('travelEconomicCodeLabel')}: {TRAVEL_TAX_ECONOMIC_CODE}
        </span>
      </div>

      {submitError && <Alert severity="error" data-testid="travel-presubmit-error">{submitError}</Alert>}

      <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-xl space-y-2 text-xs">
        <div className="flex items-center justify-between">
          <strong className="text-slate-900 dark:text-white">{isBn ? 'ভ্রমণের পথ ও তারিখ' : 'Route & Travel Date'}</strong>
          <AppButton actionType="secondary" surface="ghost" size="small" startIcon={<Edit3 size={13} />} onClick={onEditDetails}>{t('edit')}</AppButton>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 font-mono text-slate-600 dark:text-slate-300">
          <div>{isBn ? 'মাধ্যম:' : 'Mode:'} <strong>{modeDisplay}</strong></div>
          <div>{isBn ? 'বন্দর:' : 'Port:'} <strong>{details.departurePort}</strong></div>
          <div>{isBn ? 'গন্তব্য:' : 'Destination:'} <strong>{details.destination}</strong></div>
          <div>{isBn ? 'তারিখ:' : 'Date:'} <strong>{details.travelDate}</strong></div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <strong className="text-xs text-slate-700 dark:text-slate-200">{isBn ? 'যাত্রীভিত্তিক নমুনা বিবরণ' : 'Passenger-Wise Illustrative Breakdown'}</strong>
          <AppButton actionType="secondary" surface="ghost" size="small" startIcon={<Edit3 size={13} />} onClick={onEditPassengers}>{t('edit')}</AppButton>
        </div>
        {passengers.map((p, idx) => (
          <div key={p.id} className="p-3.5 bg-slate-50 dark:bg-slate-800 rounded-xl flex items-start justify-between gap-3 text-xs font-mono">
            <div className="min-w-0 flex-1 space-y-0.5">
              <strong className="text-slate-900 dark:text-white block">#{idx + 1} {p.passengerName}</strong>
              <div className="text-[11px] text-slate-500 break-words">
                {p.passportType}{p.nationality ? ` (${p.nationality})` : ''} · {p.passportMasked} · DOB {p.dob} · {isBn ? `বয়স ${p.ageOnTravelDate}` : `Age ${p.ageOnTravelDate}`}
              </div>
              <div className="text-[11px] text-teal-700 dark:text-teal-300">
                {getTravelRateBandLabel(p.ageOnTravelDate, lang)}
              </div>
            </div>
            <strong className="shrink-0 text-teal-700 dark:text-teal-300 whitespace-nowrap">৳ {p.amount.toLocaleString()}</strong>
          </div>
        ))}
      </div>

      <div className="p-4 bg-teal-50 dark:bg-teal-950/40 rounded-xl border border-teal-200 dark:border-teal-800 flex justify-between items-center gap-3">
        <span className="text-sm font-bold text-slate-900 dark:text-slate-100">{isBn ? 'সমন্বিত মোট ভ্রমণ কর:' : 'Combined Illustrative Travel Tax:'}</span>
        <strong className="shrink-0 text-xl font-mono text-teal-700 dark:text-teal-300">৳ {totalAmount.toLocaleString()}</strong>
      </div>

      <AppTextField
        label={isBn ? 'রসিদের জন্য মোবাইল নম্বর' : 'Receipt Mobile Number'}
        value={receiptMobile}
        previewRestricted
        required={totalAmount > 0}
        onChange={(e) => onChangeReceiptMobile(e.target.value)}
        placeholder="01XXXXXXXXX"
        error={Boolean(mobileError)}
        helperText={mobileError || (totalAmount > 0 ? (isBn ? 'পরিশোধযোগ্য চালানের জন্য ১১ ডিজিটের মোবাইল নম্বর বাধ্যতামূলক (ইমেইল বাধ্যতামূলক নয়)।' : 'Required 11-digit BD mobile (01XXXXXXXXX) for payable challan. Email not required.') : (isBn ? 'শূন্য-কর মূল্যায়নের জন্য ঐচ্ছিক।' : 'Optional for zero-tax assessments.'))}
        slotProps={{ htmlInput: { inputMode: 'tel', maxLength: 15 } }}
      />

      {onChangePassengersConfirmed && (
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
          <AppCheckbox
            checked={passengersConfirmed}
            previewRestricted
            onChange={(e) => onChangePassengersConfirmed(e.target.checked)}
            label={isBn ? 'আমি নিশ্চিত করছি যে তালিকাভুক্ত সকল যাত্রীর নাম, পাসপোর্ট, বন্দর এবং ভ্রমণের তারিখ সঠিক।' : 'I confirm that all listed passenger details, departure port, and travel date are accurate.'}
          />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        {isAuthenticated ? <AppButton type="button" actionType="secondary" previewRestricted onClick={onSaveDraft}>{t('saveDraft')}</AppButton> : <span />}
        <AppButton type="button" actionType="primary" intent="confirm" previewRestricted endIcon={totalAmount > 0 ? <ArrowRight size={16} /> : <CheckCircle size={16} />} onClick={onProceed}>
          {totalAmount > 0 ? (isBn ? 'পেমেন্ট মাধ্যমে এগিয়ে যান' : 'Proceed to Payment Channel') : (isBn ? 'শূন্য-কর মূল্যায়ন সম্পন্ন করুন' : 'Complete Zero-Tax Assessment')}
        </AppButton>
      </div>
    </div>
  );
};
