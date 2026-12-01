import React from 'react';
import { useTranslation } from 'react-i18next';
import Alert from '@mui/material/Alert';
import { ArrowRight, CheckCircle, Edit3 } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { AppTextField } from '../../../design-system/forms';
import { AppCheckbox } from '../../../design-system/selection';
import { SignedInFacilitatorDetailsCard } from '../../../components/payments/SignedInFacilitatorDetailsCard';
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
  passengerConfirmations: Readonly<Record<string, boolean>>;
  isAuthenticated: boolean;
  accountUser?: { name: string; tin: string; phone: string; email: string };
  onTogglePassengerConfirmation: (passengerId: string, checked: boolean) => void;
  onChangeReceiptMobile: (val: string) => void;
  onEditPassengers: () => void;
  onEditDetails: () => void;
  onSaveDraft: () => void;
  onProceed: () => void;
  hideInlineFooter?: boolean;
}

export const TravelTaxPreviewStep: React.FC<TravelTaxPreviewStepProps> = ({
  passengers, details, totalAmount, receiptMobile, mobileError, submitError,
  passengerConfirmations, isAuthenticated, accountUser, onTogglePassengerConfirmation,
  onChangeReceiptMobile, onEditPassengers, onEditDetails, onSaveDraft, onProceed, hideInlineFooter = false,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const lang = isBn ? 'bn' : 'en';
  const modeDisplay = details.travelMode === 'Water'
    ? (isBn ? 'জলপথ (Water)' : 'Water')
    : (isBn ? 'স্থলপথ (Land)' : 'Land');
  const confirmedCount = passengers.filter((p) => Boolean(passengerConfirmations[p.id])).length;

  return (
    <div data-testid="travel-stage-3" className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <h2 className="text-lg font-bold">{isBn ? 'ধাপ ৩: চূড়ান্ত ভ্রমণ কর প্রিভিউ' : 'Stage 3: Final Travel Tax Preview'}</h2>
        <span className="text-sm font-mono text-slate-500">
          {t('travelTaxYearLabel')}: {TRAVEL_TAX_YEAR} · {t('travelEconomicCodeLabel')}: {TRAVEL_TAX_ECONOMIC_CODE}
        </span>
      </div>

      {submitError && <Alert severity="error" data-testid="travel-presubmit-error">{submitError}</Alert>}

      <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-xl space-y-2.5 text-sm">
        <div className="flex items-center justify-between">
          <strong className="text-slate-900 dark:text-white">{isBn ? 'ভ্রমণের পথ, তারিখ ও কর তথ্য' : 'Route, Travel Date & Tax Details'}</strong>
          <AppButton actionType="secondary" surface="ghost" size="small" startIcon={<Edit3 size={13} />} onClick={onEditDetails}>{t('edit')}</AppButton>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 font-mono text-slate-600 dark:text-slate-300">
          <div>{isBn ? 'মাধ্যম:' : 'Mode:'} <strong>{modeDisplay}</strong></div>
          <div>{isBn ? 'বন্দর:' : 'Port:'} <strong>{details.departurePort}</strong></div>
          <div>{isBn ? 'গন্তব্য:' : 'Destination:'} <strong>{details.destination}</strong></div>
          <div>{isBn ? 'তারিখ:' : 'Date:'} <strong>{details.travelDate}</strong></div>
        </div>
        <div data-testid="travel-preview-jurisdiction" className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-700 font-mono text-slate-600 dark:text-slate-300">
          <div>{isBn ? 'কর অঞ্চল:' : 'Tax Zone:'} <strong>{isBn ? 'পাওয়া যায়নি' : 'Not available'}</strong></div>
          <div>{isBn ? 'কর সার্কেল:' : 'Tax Circle:'} <strong>{isBn ? 'পাওয়া যায়নি' : 'Not available'}</strong></div>
          <div>{isBn ? 'করবর্ষ:' : 'Assessment Year:'} <strong>{TRAVEL_TAX_YEAR}</strong></div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <strong className="text-sm text-slate-700 dark:text-slate-200 block">
              {isBn ? 'যাত্রীভিত্তিক নমুনা বিবরণ ও ব্যক্তিগত নিশ্চিতকরণ' : 'Passenger-Wise Illustrative Breakdown & Individual Confirmation'}
            </strong>
            <span data-testid="individual-confirm-progress" className="text-sm text-slate-500 font-mono">
              {isBn ? `${confirmedCount} / ${passengers.length} জন নিশ্চিতকৃত` : `${confirmedCount} of ${passengers.length} confirmed`}
            </span>
          </div>
          <AppButton actionType="secondary" surface="ghost" size="small" startIcon={<Edit3 size={13} />} onClick={onEditPassengers}>{t('edit')}</AppButton>
        </div>

        {passengers.map((p, idx) => (
          <div key={p.id} className="p-3.5 bg-slate-50 dark:bg-slate-800 rounded-xl space-y-2 text-sm font-mono border border-slate-200/80 dark:border-slate-700">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-0.5">
                <strong className="text-slate-900 dark:text-white block">#{idx + 1} {p.passengerName}</strong>
                <div className="text-sm text-slate-500 break-words">
                  {p.passportType}{p.nationality ? ` (${p.nationality})` : ''} · {p.passportMasked} · DOB {p.dob} · {isBn ? `বয়স ${p.ageOnTravelDate}` : `Age ${p.ageOnTravelDate}`}
                </div>
                <div className="text-sm text-[#2c5ead] dark:text-blue-300">
                  {getTravelRateBandLabel(p.ageOnTravelDate, lang)}
                </div>
              </div>
              <strong className="shrink-0 text-[#2c5ead] dark:text-blue-300 whitespace-nowrap">৳ {p.amount.toLocaleString()}</strong>
            </div>
            <div className="pt-1.5 border-t border-slate-200 dark:border-slate-700 font-sans">
              <AppCheckbox
                data-testid={`confirm-passenger-${idx}`}
                checked={Boolean(passengerConfirmations[p.id])}
                previewRestricted
                onChange={(_, checked) => onTogglePassengerConfirmation(p.id, checked)}
                label={
                  isBn
                    ? `#${idx + 1} ${p.passengerName} (${p.passportMasked}) ও কর ৳ ${p.amount.toLocaleString()} নিশ্চিত করছি`
                    : `Confirm passenger #${idx + 1}: ${p.passengerName} (${p.passportMasked}) — ৳ ${p.amount.toLocaleString()}`
                }
              />
            </div>
          </div>
        ))}
      </div>

      <div className="p-4 bg-[#eaf2ff] dark:bg-blue-950/40 rounded-xl border border-[#cfe0f8] dark:border-blue-800 flex justify-between items-center gap-3">
        <span className="text-sm font-bold text-slate-900 dark:text-slate-100">{isBn ? 'সমন্বিত মোট ভ্রমণ কর:' : 'Combined Illustrative Travel Tax:'}</span>
        <strong className="shrink-0 text-xl font-mono text-[#2c5ead] dark:text-blue-300">৳ {totalAmount.toLocaleString()}</strong>
      </div>

      {totalAmount === 0 && (
        <Alert severity="info" data-testid="travel-zero-tax-preview-notice">
          {isBn
            ? 'শূন্য-কর মূল্যায়ন: কোনো অনলাইন পেমেন্ট, আর্থিক নিষ্পত্তি, সরকারি চালান বা কর ক্রেডিট ইস্যু করা হবে না।'
            : 'Zero-tax outcome: no online payment, financial settlement, official challan, or tax credit will be issued.'}
        </Alert>
      )}

      {isAuthenticated && accountUser ? (
        <SignedInFacilitatorDetailsCard
          name={accountUser.name}
          tin={accountUser.tin}
          mobile={receiptMobile || accountUser.phone}
          email={accountUser.email}
          facilitator
        />
      ) : (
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
      )}

      {!hideInlineFooter && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          {isAuthenticated ? <AppButton type="button" actionType="secondary" previewRestricted onClick={onSaveDraft}>{t('saveDraft')}</AppButton> : <span />}
          <AppButton type="button" actionType="primary" intent="confirm" previewRestricted endIcon={totalAmount > 0 ? <ArrowRight size={16} /> : <CheckCircle size={16} />} onClick={onProceed}>
            {totalAmount > 0 ? (isBn ? 'পেমেন্ট মাধ্যমে এগিয়ে যান' : 'Proceed to Payment Channel') : (isBn ? 'শূন্য-কর মূল্যায়ন সম্পন্ন করুন' : 'Complete Zero-Tax Assessment')}
          </AppButton>
        </div>
      )}
    </div>
  );
};
