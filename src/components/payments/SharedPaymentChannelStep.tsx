import React from 'react';
import { useTranslation } from 'react-i18next';
import Alert from '@mui/material/Alert';
import { CheckCircle, ShieldCheck } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppCheckbox, AppRadioCard, AppRadioGroup } from '../../design-system/selection';
import {
  getMethodsForChannelMode,
  isChannelMethodCompatible,
  PAYMENT_CHANNEL_MODE_OPTIONS,
  type ActivePaymentChannel,
  type PaymentChannelMode,
} from './paymentChannels';

export interface SharedPaymentChannelStepProps {
  channelMode: PaymentChannelMode | '';
  paymentChannel: ActivePaymentChannel | '';
  totalAmount: number;
  itemCount: number;
  itemCountLabel?: string;
  testId?: string;
  reviewSummary?: React.ReactNode;
  channelError?: string;
  requireAcknowledgement?: boolean;
  acknowledged?: boolean;
  acknowledgementLabel?: string;
  acknowledgementError?: string;
  submitError?: string;
  isSubmitting?: boolean;
  onChangeAcknowledged?: (checked: boolean) => void;
  onChangeChannelMode: (mode: PaymentChannelMode) => void;
  onChangeChannel: (channel: ActivePaymentChannel) => void;
  onBack: () => void;
  onConfirmPayment: () => void;
}

export const SharedPaymentChannelStep: React.FC<SharedPaymentChannelStepProps> = ({
  channelMode, paymentChannel, totalAmount, itemCount, itemCountLabel, testId = 'all-tax-channel-step',
  reviewSummary, channelError, requireAcknowledgement = true, acknowledged = false, acknowledgementLabel,
  acknowledgementError, submitError, isSubmitting = false, onChangeAcknowledged,
  onChangeChannelMode, onChangeChannel, onBack, onConfirmPayment,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const modeMethods = getMethodsForChannelMode(channelMode);
  const selectedMethodOption = modeMethods.find((m) => m.value === paymentChannel);
  const selectedModeOption = PAYMENT_CHANNEL_MODE_OPTIONS.find((m) => m.value === channelMode);
  const hasValidSelection = isChannelMethodCompatible(channelMode, paymentChannel);

  return (
    <div data-testid={testId} className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 flex flex-col gap-6">
      <div>
        <h3 className="text-lg font-bold">
          {isBn ? 'পেমেন্ট চ্যানেল ও মাধ্যম নির্বাচন' : 'Select Payment Channel & Method'}
        </h3>
        <p className="text-xs text-slate-500 mt-1">
          {itemCountLabel ?? (isBn
            ? `${itemCount}টি কর খাতের সমন্বিত পরিশোধের জন্য Pay Now অথবা OTC ও মাধ্যম বেছে নিন।`
            : `Choose Pay Now or Over the Counter (OTC) and an explicit method for ${itemCount} item(s).`)}
        </p>
      </div>

      {reviewSummary}
      {submitError && <Alert severity="error" data-testid="payment-submit-error">{submitError}</Alert>}
      {channelError && <Alert severity="error" data-testid="channel-selection-error">{channelError}</Alert>}

      <AppRadioGroup
        label={isBn ? '১. পেমেন্ট চ্যানেল ধরন (Pay Now / OTC)' : '1. Payment Channel (Pay Now / OTC)'}
        helperText={isBn
          ? 'অনলাইন তাৎক্ষণিক পরিশোধ (Pay Now) অথবা ব্যাংক কাউন্টার (OTC) নির্বাচন করুন।'
          : 'Explicitly select instant online settlement (Pay Now) or Over the Counter (OTC).'}
        value={channelMode}
        onChange={(_, value) => onChangeChannelMode(value as PaymentChannelMode)}
        columns={2}
        palette="brand"
      >
        {PAYMENT_CHANNEL_MODE_OPTIONS.map((modeOpt) => (
          <AppRadioCard
            key={modeOpt.value}
            value={modeOpt.value}
            title={isBn ? modeOpt.titleBn : modeOpt.titleEn}
            description={isBn ? modeOpt.descriptionBn : modeOpt.descriptionEn}
            palette="brand"
          />
        ))}
      </AppRadioGroup>

      {channelMode === '' ? (
        <div
          data-testid="channel-method-prompt"
          className="p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-600 dark:text-slate-300"
        >
          {isBn
            ? 'প্রযোজ্য পেমেন্ট মাধ্যমগুলো দেখতে প্রথমে উপরে "এখনই পরিশোধ (Pay Now)" অথবা "কাউন্টারে পরিশোধ (OTC)" নির্বাচন করুন।'
            : 'Select "Pay Now" or "Over the Counter (OTC)" above to view and choose a compatible payment method.'}
        </div>
      ) : (
        <AppRadioGroup
          label={isBn ? '২. পেমেন্ট মাধ্যম নির্বাচন (Method)' : '2. Payment Method'}
          helperText={t('selectPaymentChannelHelper')}
          value={paymentChannel}
          onChange={(_, value) => onChangeChannel(value as ActivePaymentChannel)}
          columns={modeMethods.length === 1 ? 1 : 3}
          palette="brand"
        >
          {modeMethods.map((channel) => (
            <AppRadioCard
              key={channel.value}
              value={channel.value}
              title={isBn ? channel.titleBn : channel.title}
              description={isBn ? channel.descriptionBn : channel.description}
              palette="brand"
            />
          ))}
        </AppRadioGroup>
      )}

      {hasValidSelection && selectedModeOption && selectedMethodOption && (
        <div
          data-testid="selected-channel-summary"
          className="px-4 py-3 rounded-xl bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 text-xs text-teal-900 dark:text-teal-200 flex flex-wrap justify-between gap-2"
        >
          <span>{isBn ? 'নির্বাচিত চ্যানেল ও মাধ্যম:' : 'Selected Channel & Method:'}</span>
          <strong className="font-mono">
            {isBn ? selectedModeOption.titleBn : selectedModeOption.titleEn} · {isBn ? selectedMethodOption.titleBn : selectedMethodOption.title}
          </strong>
        </div>
      )}

      <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-800 flex items-center justify-between">
        <div>
          <span className="text-xs text-emerald-800 dark:text-emerald-300 font-medium">
            {isBn ? 'সমন্বিত নমুনা মোট' : 'Total Amount to Settle'}
          </span>
          <div className="text-2xl font-bold font-mono text-emerald-900 dark:text-emerald-100">
            ৳ {totalAmount.toLocaleString()}
          </div>
        </div>
        <ShieldCheck className="text-emerald-600" size={32} />
      </div>

      {requireAcknowledgement && onChangeAcknowledged && (
        <div className="space-y-2">
          <AppCheckbox
            data-testid="channel-acknowledgement-checkbox"
            checked={acknowledged}
            previewRestricted
            onChange={(_, checked) => onChangeAcknowledged(checked)}
            label={acknowledgementLabel ?? (isBn
              ? 'আমি উপরের করের বিবরণ, পেমেন্ট মাধ্যম এবং উদাহরণমূলক প্রিভিউ শর্তাবলি নিশ্চিত করছি।'
              : 'I confirm all reviewed details, chosen payment channel, and understand this is an illustrative prototype submission.')}
          />
          {acknowledgementError && <Alert severity="error" data-testid="channel-acknowledgement-error">{acknowledgementError}</Alert>}
        </div>
      )}

      <div className="flex gap-4 pt-2">
        <AppButton actionType="secondary" onClick={onBack} disabled={isSubmitting} sx={{ width: '33.333%', borderRadius: '12px', py: 1.5, fontSize: '0.75rem' }}>
          {t('back')}
        </AppButton>
        <AppButton
          actionType="primary"
          intent="confirm"
          previewRestricted
          disabled={isSubmitting}
          endIcon={<CheckCircle size={16} />}
          onClick={onConfirmPayment}
          data-testid="confirm-channel-payment-btn"
          sx={{ width: '66.667%', borderRadius: '12px', py: 1.5, fontSize: '0.75rem', boxShadow: 2 }}
        >
          {isSubmitting ? (isBn ? 'জমা হচ্ছে...' : 'Submitting...') : submitError ? (isBn ? 'আবার চেষ্টা করুন' : 'Retry Payment') : t('confirmPayment')}
        </AppButton>
      </div>
    </div>
  );
};
