import React from 'react';
import { useTranslation } from 'react-i18next';
import Alert from '@mui/material/Alert';
import { ArrowRight, CheckCircle, Edit3 } from 'lucide-react';
import {
  PaymentReviewDetails,
  PaymentReviewTotal,
} from '../../../components/payments/PaymentPreviewSections';
import { SignedInFacilitatorDetailsCard } from '../../../components/payments/SignedInFacilitatorDetailsCard';
import { AppButton } from '../../../design-system/buttons';
import { AppTextField } from '../../../design-system/forms';
import { AppCheckbox } from '../../../design-system/selection';
import { AppUnifiedPreviewTable } from '../../../design-system/tables';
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
  const notAvailable = isBn ? 'পাওয়া যায়নি' : 'Not available';

  return (
    <div data-testid="travel-stage-3" className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <h2 className="text-lg font-bold">{isBn ? 'ধাপ ৩: চূড়ান্ত পর্যালোচনা' : 'Stage 3: Final preview'}</h2>
        <span className="text-sm font-mono text-slate-500">
          {t('travelTaxYearLabel')}: {TRAVEL_TAX_YEAR} · {t('travelEconomicCodeLabel')}: {TRAVEL_TAX_ECONOMIC_CODE}
        </span>
      </div>

      {submitError ? <Alert severity="error" data-testid="travel-presubmit-error">{submitError}</Alert> : null}

      <PaymentReviewDetails
        language={lang}
        actions={
          <>
            <AppButton actionType="secondary" surface="ghost" size="small" startIcon={<Edit3 size={13} />} onClick={onEditPassengers}>
              {isBn ? 'যাত্রী সম্পাদনা' : 'Edit passengers'}
            </AppButton>
            <AppButton actionType="secondary" surface="ghost" size="small" startIcon={<Edit3 size={13} />} onClick={onEditDetails}>
              {t('edit')}
            </AppButton>
          </>
        }
      >
        <AppUnifiedPreviewTable
          variant="kv"
          testId="travel-preview-jurisdiction"
          ariaLabel={isBn ? 'ভ্রমণের বিবরণ' : 'Travel details'}
        >
          <tbody>
            <tr>
              <th scope="row">{isBn ? 'ভ্রমণ' : 'Travel'}</th>
              <td className="font-mono">{modeDisplay}</td>
            </tr>
            <tr>
              <th scope="row">{isBn ? 'যাত্রা বন্দর' : 'Departure port'}</th>
              <td className="font-mono">{details.departurePort}</td>
            </tr>
            <tr>
              <th scope="row">{isBn ? 'গন্তব্য / তারিখ' : 'Destination / date'}</th>
              <td className="font-mono">{details.destination} / {details.travelDate}</td>
            </tr>
            <tr>
              <th scope="row">{isBn ? 'কর অঞ্চল:' : 'Tax Zone:'}</th>
              <td className="font-mono">{notAvailable}</td>
            </tr>
            <tr>
              <th scope="row">{isBn ? 'কর সার্কেল:' : 'Tax Circle:'}</th>
              <td className="font-mono">{notAvailable}</td>
            </tr>
            <tr>
              <th scope="row">{isBn ? 'করবর্ষ:' : 'Assessment Year:'}</th>
              <td className="font-mono">{TRAVEL_TAX_YEAR}</td>
            </tr>
          </tbody>
        </AppUnifiedPreviewTable>

        <div className="px-4 py-2.5 bg-[#fafbfc] dark:bg-slate-800/40 flex flex-wrap items-center justify-between gap-2 text-sm">
          <strong className="text-[#17243c] dark:text-slate-200">
            {isBn ? 'যাত্রীভিত্তিক নমুনা বিবরণ ও ব্যক্তিগত নিশ্চিতকরণ' : 'Passenger-Wise Illustrative Breakdown & Individual Confirmation'}
          </strong>
          <span data-testid="individual-confirm-progress" className="text-sm text-slate-500 font-mono">
            {isBn ? `${confirmedCount} / ${passengers.length} জন নিশ্চিতকৃত` : `${confirmedCount} of ${passengers.length} confirmed`}
          </span>
        </div>

        <AppUnifiedPreviewTable
          variant="columnar"
          ariaLabel={isBn ? 'যাত্রীভিত্তিক ভ্রমণ কর' : 'Passenger-wise travel tax amounts'}
        >
          <thead>
            <tr>
              <th scope="col">{isBn ? 'যাত্রী' : 'Passenger'}</th>
              <th scope="col">{isBn ? 'পাসপোর্ট' : 'Passport'}</th>
              <th scope="col">{isBn ? 'বয়স ও হার' : 'Age & rate'}</th>
              <th scope="col" className="text-right">{isBn ? 'কর' : 'Tax'}</th>
            </tr>
          </thead>
          <tbody>
            {passengers.map((p, idx) => (
              <tr key={p.id}>
                <td>
                  <div className="space-y-1">
                    <strong className="text-slate-900 dark:text-white block">#{idx + 1} {p.passengerName}</strong>
                    <div className="text-sm text-slate-500">
                      {p.passportType}{p.nationality ? ` (${p.nationality})` : ''} · DOB {p.dob}
                    </div>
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
                </td>
                <td className="font-mono">{p.passportMasked}</td>
                <td className="font-mono">
                  <div>{isBn ? `বয়স ${p.ageOnTravelDate}` : `Age ${p.ageOnTravelDate}`}</div>
                  <div className="text-[#2c5ead] dark:text-blue-300 font-semibold">
                    {getTravelRateBandLabel(p.ageOnTravelDate, lang)}
                  </div>
                </td>
                <td className="text-right font-mono font-bold text-[#2c5ead] dark:text-blue-300 whitespace-nowrap">
                  ৳ {p.amount.toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </AppUnifiedPreviewTable>

        <PaymentReviewTotal
          language={lang}
          amount={totalAmount}
          label={isBn ? 'সমন্বিত মোট ভ্রমণ কর:' : 'Combined Illustrative Travel Tax:'}
          formattedValue={`৳ ${totalAmount.toLocaleString()}`}
          amountTestId="travel-preview-total"
          inWordsTestId="travel-preview-total-in-words"
        />
      </PaymentReviewDetails>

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
