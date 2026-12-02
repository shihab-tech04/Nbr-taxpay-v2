import React from 'react';
import { useTranslation } from 'react-i18next';
import Alert from '@mui/material/Alert';
import { ArrowLeft, ArrowRight, ShieldCheck } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { AppDatePicker, getDhakaTodayYmd } from '../../../design-system/dates';
import { AppAutocomplete, AppTextField } from '../../../design-system/forms';
import { AppRadioCard, AppRadioGroup } from '../../../design-system/selection';
import {
  calculateTravelBreakdown,
  getPortsForMode,
  isPortValidForMode,
  resolvePortForModeSwitch,
} from '../travelTaxLogic';
import { getTravelRateBandLabel } from '../travelTaxMessages';
import { WATER_PORT_MAX_LENGTH } from '../travelTaxPorts';
import type {
  ConfirmedPassenger,
  TravelDetailsErrors,
  TravelDetailsInput,
  TravelMode,
} from '../travelTaxTypes';

interface TravelDetailsStepProps {
  passengers: readonly ConfirmedPassenger[];
  details: TravelDetailsInput;
  errors: TravelDetailsErrors;
  isAuthenticated: boolean;
  onChangeDetails: (next: TravelDetailsInput) => void;
  onBack: () => void;
  onSaveDraft: () => void;
  onProceed: () => void;
  hideInlineFooter?: boolean;
}

export const TravelDetailsStep: React.FC<TravelDetailsStepProps> = ({
  passengers, details, errors, isAuthenticated,
  onChangeDetails, onBack, onSaveDraft, onProceed, hideInlineFooter = false,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const lang = isBn ? 'bn' : 'en';
  const todayDhaka = getDhakaTodayYmd();

  const handleModeChange = (mode: TravelMode) => {
    onChangeDetails({
      ...details,
      travelMode: mode,
      departurePort: resolvePortForModeSwitch(details.departurePort, mode),
    });
  };

  const landPortOptions = getPortsForMode('Land').map((port) => ({
    value: port.nameEn,
    label: isBn ? `${port.nameBn} (${port.districtBn})` : `${port.nameEn} — ${port.districtEn}`,
    keywords: [port.nameEn, port.nameBn, port.districtEn, port.districtBn],
  }));

  const hasValidRoute =
    isPortValidForMode(details.departurePort, details.travelMode) &&
    Boolean(details.destination.trim()) &&
    Boolean(details.travelDate) &&
    details.travelDate >= todayDhaka;
  const breakdown = hasValidRoute
    ? calculateTravelBreakdown(passengers, details.travelDate)
    : { items: [], totalAmount: 0, valid: false };

  return (
    <div data-testid="travel-stage-2" className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-6">
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold">{isBn ? 'ধাপ ২: ভ্রমণের তথ্য' : 'Stage 2: Travel Details'}</h2>
          <p className="text-sm text-slate-500">
            {isBn ? 'স্থল বা জলপথ, বন্দর, গন্তব্য এবং ভ্রমণের তারিখ নির্বাচন করুন (ঢাকা সময়)।' : 'Choose Land or Water mode, departure port, destination, and planned travel date (Dhaka timezone).'}
          </p>
        </div>
        <AppButton actionType="secondary" surface="ghost" size="small" startIcon={<ArrowLeft size={14} />} onClick={onBack}>
          {isBn ? 'যাত্রী তথ্য' : 'Passengers'}
        </AppButton>
      </div>

      <div>
        <AppRadioGroup label={isBn ? 'ভ্রমণের মাধ্যম' : 'Travel Mode'} value={details.travelMode} onChange={(_, val) => handleModeChange(val as TravelMode)} columns={2}>
          <AppRadioCard value="Land" title={isBn ? 'স্থলপথ (By Land)' : 'By Land'} description={isBn ? 'অনুমোদিত ১৬টি স্থলবন্দর (নমুনা প্রাপ্তবয়স্ক হার ৳ ১,০০০)' : '16 approved land ports (Illustrative adult rate ৳ 1,000)'} />
          <AppRadioCard value="Water" title={isBn ? 'জলপথ (By Water)' : 'By Water'} description={isBn ? 'যেকোনো জলপথ বন্দরের নাম লিখুন (নমুনা হার ৳ ১,০০০)' : 'Type any waterway terminal or port name (Illustrative rate ৳ 1,000)'} />
        </AppRadioGroup>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
        {details.travelMode === 'Land' ? (
          <AppAutocomplete
            label={isBn ? 'স্থল বন্দর' : 'Land Port'}
            value={isPortValidForMode(details.departurePort, 'Land') ? details.departurePort : null}
            previewRestricted
            onChange={(val) => onChangeDetails({ ...details, departurePort: val })}
            options={landPortOptions}
            error={Boolean(errors.departurePort)}
            helperText={errors.departurePort || (isBn ? 'অনুমোদিত ১৬টি স্থলবন্দর থেকে খুঁজুন ও নির্বাচন করুন।' : 'Search and select from 16 approved land ports.')}
            required
          />
        ) : (
          <AppTextField
            label={isBn ? 'জলপথ বহির্গমন বন্দর' : 'Water Departure Port'}
            value={details.departurePort}
            previewRestricted
            onChange={(e) => onChangeDetails({ ...details, departurePort: e.target.value })}
            placeholder={isBn ? 'যেমন: চট্টগ্রাম বন্দর বা সদরঘাট' : 'e.g., Chattogram Port or Sadarghat'}
            error={Boolean(errors.departurePort)}
            helperText={errors.departurePort || (isBn ? 'জলপথ বহির্গমন বন্দরের নাম লিখুন (কোনো কর অঞ্চল অনুমান করা হয় না)।' : 'Enter water departure port name (no predefined list or tax zone guessed).')}
            slotProps={{ htmlInput: { maxLength: WATER_PORT_MAX_LENGTH } }}
            required
          />
        )}

        <AppTextField
          label={t('travelDestination')}
          value={details.destination}
          previewRestricted
          onChange={(e) => onChangeDetails({ ...details, destination: e.target.value })}
          placeholder={isBn ? 'যেমন: কলকাতা, ভারত' : 'e.g., Kolkata, India'}
          error={Boolean(errors.destination)}
          helperText={errors.destination}
          required
        />

        <div className="md:col-span-2">
          <AppDatePicker
            label={isBn ? 'ভ্রমণের তারিখ' : 'Planned Travel Date'}
            value={details.travelDate}
            minDate={todayDhaka}
            previewRestricted
            onChange={(travelDate) => onChangeDetails({ ...details, travelDate })}
            error={Boolean(errors.travelDate)}
            helperText={errors.travelDate || (isBn ? 'আজ বা ভবিষ্যতের তারিখ নির্বাচন করুন (ঢাকা সময়)। ০–৫ বছর: ৳০, ৬–১২: ৳৫০০, ১৩+: ৳১,০০০।' : 'Select today or a future date (Asia/Dhaka). Ages 0–5: ৳0, 6–12: ৳500, 13+: ৳1,000.')}
            required
          />
        </div>
      </div>

      <Alert severity="info" data-testid="travel-port-zone-notice">
        {isBn
          ? 'সরকারি এনবিআর বন্দর ও কর অঞ্চল তালিকা লাইভ ব্যাকএন্ডের সাথে সংযুক্ত; এখানে কোনো কর অঞ্চল অনুমান না করে শুধুমাত্র প্রযোজ্য নমুনা ভ্রমণ কর হার দেখানো হচ্ছে।'
          : 'Official NBR port tax-zone classification requires live tariff sync; illustrative statutory Travel Tax age bands are shown without guessing official tax zones.'}
      </Alert>

      {breakdown.valid && (
        <div data-testid="travel-calculated-breakdown" className="p-4 rounded-xl bg-[#eaf2ff] dark:bg-blue-950/40 border border-[#cfe0f8] dark:border-blue-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[#1c3d70] dark:text-blue-200">
              {isBn ? 'ভ্রমণের তারিখে বয়সভিত্তিক নমুনা হিসাব' : 'Age-on-Travel-Date Illustrative Calculation'}
            </span>
            <ShieldCheck className="text-[#2c5ead] dark:text-blue-400" size={22} />
          </div>
          <div className="space-y-1 text-sm font-mono">
            {breakdown.items.map((item) => (
              <div key={item.id} className="flex flex-wrap justify-between gap-2">
                <span>
                  {item.passengerName} ({isBn ? `বয়স ${item.ageOnTravelDate}` : `Age ${item.ageOnTravelDate}`}) · {getTravelRateBandLabel(item.ageOnTravelDate, lang)}
                </span>
                <strong>৳ {item.amount.toLocaleString()}</strong>
              </div>
            ))}
          </div>
          <div className="flex justify-between pt-2 border-t border-[#cfe0f8] dark:border-blue-800 text-sm font-bold font-mono text-[#1c3d70] dark:text-blue-100">
            <span>{isBn ? 'সমন্বিত নমুনা মোট' : 'Combined Illustrative Total'}</span>
            <span>৳ {breakdown.totalAmount.toLocaleString()}</span>
          </div>
        </div>
      )}

      {!hideInlineFooter && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          {isAuthenticated ? (
            <AppButton type="button" actionType="secondary" previewRestricted onClick={onSaveDraft}>{t('saveDraft')}</AppButton>
          ) : <span />}
          <AppButton type="button" actionType="primary" previewRestricted endIcon={<ArrowRight size={16} />} onClick={onProceed}>
            {t('proceedToPreview')}
          </AppButton>
        </div>
      )}
    </div>
  );
};
