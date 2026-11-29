import React from 'react';
import { useTranslation } from 'react-i18next';
import Alert from '@mui/material/Alert';
import { CheckCircle, Info, ShieldCheck } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppCheckbox, AppRadioCard, AppRadioGroup } from '../../design-system/selection';
import { amountInTakaWords } from './amountInWords';
import {
  getMethodsForChannelMode,
  isChannelMethodCompatible,
  PAYMENT_CHANNEL_MODE_OPTIONS,
  type ActivePaymentChannel,
  type PaymentChannelMode,
} from './paymentChannels';
import { formatTakaAmount } from './transactionDisplayUtils';

export interface SharedPaymentChannelStepProps {
  channelMode: PaymentChannelMode | '';
  paymentChannel: ActivePaymentChannel | '';
  totalAmount: number;
  itemCount: number;
  itemCountLabel?: string;
  testId?: string;
  uiVariant?: 'legacy' | 'v1';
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

export const SharedPaymentChannelV1: React.FC<SharedPaymentChannelStepProps> = ({
  channelMode, paymentChannel, totalAmount, itemCount, itemCountLabel, testId = 'all-tax-channel-step',
  reviewSummary, channelError, requireAcknowledgement = true, acknowledged = false, acknowledgementLabel,
  acknowledgementError, submitError, isSubmitting = false, onChangeAcknowledged,
  onChangeChannelMode, onChangeChannel, onBack, onConfirmPayment,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const modeMethods = getMethodsForChannelMode(channelMode);
  const selectedMethod = modeMethods.find((m) => m.value === paymentChannel);
  const selectedMode = PAYMENT_CHANNEL_MODE_OPTIONS.find((m) => m.value === channelMode);
  const hasValidSelection = isChannelMethodCompatible(channelMode, paymentChannel);
  const totalWords = amountInTakaWords(totalAmount, isBn ? 'bn' : 'en');
  const groups: ReadonlyArray<{ id: 'mfs' | 'bank' | 'card'; label: string }> = [
    { id: 'mfs', label: isBn ? 'মোবাইল ব্যাংকিং' : 'Mobile banking' },
    { id: 'bank', label: isBn ? 'ইন্টারনেট ব্যাংকিং' : 'Internet banking' },
    { id: 'card', label: isBn ? 'কার্ড' : 'Cards' },
  ];

  return (
    <section data-testid={testId} className="space-y-5">
      <div className="rounded-xl border border-[#dbe3ef] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="min-h-[48px] px-4 py-3 bg-[#fafbfc] dark:bg-slate-800/70 border-b border-[#e2e7ec] dark:border-slate-800">
          <h2 className="text-base font-bold text-[#17243c] dark:text-white m-0">
            {isBn ? 'পেমেন্ট চ্যানেল বেছে নিন' : 'Choose payment channel'}
          </h2>
          <p className="text-sm text-[#5c6d84] dark:text-slate-400 m-0 mt-0.5">
            {itemCountLabel ?? (isBn
              ? `${itemCount}টি কর খাতের সমন্বিত পরিশোধের জন্য অনলাইন পেমেন্ট বা ব্যাংক শাখা বেছে নিন।`
              : `Choose online payment or a bank branch for ${itemCount} item(s).`)}
          </p>
        </div>

        <div className="p-4 sm:p-5 space-y-5">
          {reviewSummary}
          {submitError && <Alert severity="error" data-testid="payment-submit-error">{submitError}</Alert>}
          {channelError && <Alert severity="error" data-testid="channel-selection-error">{channelError}</Alert>}

          <AppRadioGroup
            label={isBn ? '১. পেমেন্ট চ্যানেল ধরন (Pay Now / OTC)' : '1. Payment Channel (Pay Now / OTC)'}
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
            <div data-testid="channel-method-prompt" className="p-4 rounded-xl border border-dashed border-[#c7d4e6] dark:border-slate-700 bg-[#fafbfc] dark:bg-slate-800/50 text-sm text-[#526880] dark:text-slate-300">
              {isBn
                ? 'প্রযোজ্য পেমেন্ট মাধ্যমগুলো দেখতে প্রথমে উপরে "এখনই পরিশোধ (Pay Now)" অথবা "কাউন্টারে পরিশোধ (OTC)" নির্বাচন করুন।'
                : 'Select "Pay Now" or "Over the Counter (OTC)" above to view and choose a compatible payment method.'}
            </div>
          ) : (
            <div className="space-y-4">
              <AppRadioGroup
                label={isBn ? '২. পেমেন্ট মাধ্যম নির্বাচন (Method)' : '2. Payment Method'}
                helperText={t('selectPaymentChannelHelper')}
                value={paymentChannel}
                onChange={(_, value) => onChangeChannel(value as ActivePaymentChannel)}
                columns={1}
                palette="brand"
              >
                <div className="space-y-4 w-full">
                  {(channelMode === 'OTC' ? [{ id: 'bank' as const, label: isBn ? 'ব্যাংক শাখা / কাউন্টার (OTC)' : 'Bank Branch / Counter (OTC)' }] : groups).map((grp) => {
                    const items = modeMethods.filter((m) => m.group === grp.id);
                    if (items.length === 0) return null;
                    return (
                      <div key={grp.id} className="space-y-2">
                        <div className="text-sm font-semibold text-[#364c69] dark:text-slate-300">{grp.label}</div>
                        <div className={`grid gap-3 ${items.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-3'}`}>
                          {items.map((channel) => (
                            <AppRadioCard
                              key={channel.value}
                              value={channel.value}
                              title={isBn ? channel.titleBn : channel.title}
                              description={isBn ? channel.descriptionBn : channel.description}
                              palette="brand"
                            />
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </AppRadioGroup>
              {channelMode === 'OTC' && (
                <p className="flex items-center gap-2 text-sm text-[#5c6d84] dark:text-slate-400 m-0">
                  <Info size={16} className="shrink-0" aria-hidden="true" />
                  <span>{isBn ? 'ব্যাংক নিষ্পত্তি সংযুক্ত নেই; কাউন্টার জমা নিশ্চিত না হওয়া পর্যন্ত কর ক্রেডিট নিশ্চিত হয়নি।' : 'Bank settlement is not connected; tax credit stays Pending until branch confirmation.'}</span>
                </p>
              )}
            </div>
          )}

          {hasValidSelection && selectedMode && selectedMethod && (
            <div data-testid="selected-channel-summary" className="px-4 py-3 rounded-xl bg-[#eef4fc] dark:bg-blue-950/30 border border-[#cedded] dark:border-blue-800 text-sm text-[#17345a] dark:text-blue-200 flex flex-wrap justify-between gap-2">
              <span>{isBn ? 'নির্বাচিত চ্যানেল ও মাধ্যম:' : 'Selected Channel & Method:'}</span>
              <strong className="font-mono">{isBn ? selectedMode.titleBn : selectedMode.titleEn} · {isBn ? selectedMethod.titleBn : selectedMethod.title}</strong>
            </div>
          )}
        </div>

        <div className="px-4 sm:px-5 py-3.5 border-t border-[#e2e7ec] dark:border-slate-800 bg-[#fafbfc] dark:bg-slate-800/40 flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <span className="text-sm font-medium text-[#586b84] dark:text-slate-400">{isBn ? 'মোট পেমেন্ট' : 'Payment total'}</span>
            <div className="text-[23px] font-bold font-mono text-[#1b3550] dark:text-white leading-tight">৳ {formatTakaAmount(totalAmount)}</div>
            {totalWords && <div className="text-sm text-[#5f6f82] dark:text-slate-300">{totalWords}</div>}
          </div>
          <ShieldCheck className="text-[#2d5eac] shrink-0" size={28} />
        </div>
      </div>

      {requireAcknowledgement && onChangeAcknowledged && (
        <div className="space-y-2 px-1">
          <AppCheckbox
            data-testid="channel-acknowledgement-checkbox"
            checked={acknowledged}
            previewRestricted
            onChange={(_, checked) => onChangeAcknowledged(checked)}
            label={<span className="text-sm leading-relaxed">{acknowledgementLabel ?? (isBn
              ? 'আমি উপরের করের বিবরণ, পেমেন্ট মাধ্যম এবং উদাহরণমূলক প্রিভিউ শর্তাবলি নিশ্চিত করছি।'
              : 'I confirm all reviewed details, chosen payment channel, and understand this is an illustrative prototype submission.')}</span>}
          />
          {acknowledgementError && <Alert severity="error" data-testid="channel-acknowledgement-error">{acknowledgementError}</Alert>}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <AppButton actionType="secondary" onClick={onBack} disabled={isSubmitting} sx={{ minHeight: 44, px: 2.5, borderRadius: '9px' }}>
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
          sx={{ minHeight: 45, px: 3, borderRadius: '9px', flex: '1 1 260px', bgcolor: '#2d5eac', '&:hover': { bgcolor: '#194780' } }}
        >
          {isSubmitting ? (isBn ? 'জমা হচ্ছে...' : 'Submitting...') : submitError ? (isBn ? 'আবার চেষ্টা করুন' : 'Retry Payment') : t('confirmPayment')}
        </AppButton>
      </div>
    </section>
  );
};
