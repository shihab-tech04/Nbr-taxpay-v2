import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { AppDatePicker, getDhakaTodayYmd } from '../../../design-system/dates';
import { AppAlert } from '../../../design-system/feedback';
import { AppAutocomplete, AppTextField } from '../../../design-system/forms';
import { AppRadioCard, AppRadioGroup } from '../../../design-system/selection';
import {
  getPortsForMode,
  isPortValidForMode,
  resolvePortForModeSwitch,
} from '../travelTaxLogic';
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
  details, errors, isAuthenticated,
  onChangeDetails, onBack, onSaveDraft, onProceed, hideInlineFooter = false,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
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
    label: isBn ? port.nameBn : port.nameEn,
    secondary: isBn ? port.districtBn : port.districtEn,
    keywords: [port.nameEn, port.nameBn, port.districtEn, port.districtBn],
  }));

  return (
    <div data-testid="travel-stage-2" className="bg-citizen-surface rounded-2xl shadow-xl border border-citizen-border p-6 sm:p-8 space-y-6">
      <div className="flex items-center justify-between border-b border-citizen-border pb-4">
        <div>
          <h2 className="text-lg font-semibold text-citizen-text">{isBn ? 'ভ্রমণের তথ্য' : 'Travel details'}</h2>
          <p className="text-sm text-citizen-muted">
            {isBn ? 'স্থল বা জলপথ, বন্দর, গন্তব্য এবং ভ্রমণের তারিখ নির্বাচন করুন (ঢাকা সময়)।' : 'Choose Land or Water mode, departure port, destination, and planned travel date (Dhaka timezone).'}
          </p>
        </div>
        <AppButton actionType="secondary" surface="ghost" size="medium" startIcon={<ArrowLeft size={14} />} onClick={onBack} sx={{ minHeight: 44 }}>
          {isBn ? 'যাত্রী তথ্য' : 'Passengers'}
        </AppButton>
      </div>

      <div>
        <AppRadioGroup label={isBn ? 'যাতায়াতের মাধ্যম' : 'Travel mode'} value={details.travelMode} onChange={(_, val) => handleModeChange(val as TravelMode)} columns={2}>
          <AppRadioCard value="Land" title={isBn ? 'স্থলপথ (By Land)' : 'By Land'} description={isBn ? 'অনুমোদিত ১৬টি স্থলবন্দর (নমুনা প্রাপ্তবয়স্ক হার ৳ ১,০০০)' : '16 approved land ports (Illustrative adult rate ৳ 1,000)'} />
          <AppRadioCard value="Water" title={isBn ? 'জলপথ (By Water)' : 'By Water'} description={isBn ? 'যেকোনো জলপথ বন্দরের নাম লিখুন (নমুনা হার ৳ ১,০০০)' : 'Type any waterway terminal or port name (Illustrative rate ৳ 1,000)'} />
        </AppRadioGroup>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
        {details.travelMode === 'Land' ? (
          <AppAutocomplete
            label={isBn ? 'স্থলবন্দর' : 'Departure land port'}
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
            label={isBn ? 'জলপথ বহির্গমন বন্দর' : 'Departure water port'}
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

      <AppAlert severity="info" data-testid="travel-port-zone-notice">
        {isBn
          ? 'সরকারি এনবিআর বন্দর ও কর অঞ্চল তালিকা লাইভ ব্যাকএন্ডের সাথে সংযুক্ত; এখানে কোনো কর অঞ্চল অনুমান না করে শুধুমাত্র প্রযোজ্য নমুনা ভ্রমণ কর হার দেখানো হচ্ছে।'
          : 'Official NBR port tax-zone classification requires live tariff sync; illustrative statutory Travel Tax age bands are shown without guessing official tax zones.'}
      </AppAlert>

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
