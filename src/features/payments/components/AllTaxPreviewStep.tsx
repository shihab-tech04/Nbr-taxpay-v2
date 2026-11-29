import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Pencil, ShieldCheck } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { AppTextField, maskTinForDisplay } from '../../../design-system/forms';
import type { PayerContactErrors, TaxpayerGroupedSummary } from '../allTaxRowLogic';

interface AllTaxPreviewStepProps {
  isAuthenticated: boolean;
  userTin: string;
  userName: string;
  payerName: string;
  payerPhone: string;
  payerEmail: string;
  payerContactErrors: PayerContactErrors;
  groupedBreakdown: readonly TaxpayerGroupedSummary[];
  totalAmount: number;
  onChangePayerName: (v: string) => void;
  onChangePayerPhone: (v: string) => void;
  onChangePayerEmail: (v: string) => void;
  onEditTaxpayers: () => void;
  onEditTaxpayerHeads: (tin: string) => void;
  onBack: () => void;
  onProceedToChannel: () => void;
}

export const AllTaxPreviewStep: React.FC<AllTaxPreviewStepProps> = ({
  isAuthenticated,
  userTin,
  userName,
  payerName,
  payerPhone,
  payerEmail,
  payerContactErrors,
  groupedBreakdown,
  totalAmount,
  onChangePayerName,
  onChangePayerPhone,
  onChangePayerEmail,
  onEditTaxpayers,
  onEditTaxpayerHeads,
  onBack,
  onProceedToChannel,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const maskedPayerTin = userTin ? maskTinForDisplay(userTin) : (isBn ? 'ওয়াক-ইন অতিথি' : 'Walk-In Guest');

  return (
    <div
      data-testid="all-tax-preview-step"
      className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 flex flex-col gap-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <h3 className="text-lg font-bold m-0">
          {isBn ? 'চূড়ান্ত পেমেন্ট প্রিভিউ' : 'Final Payment Preview'}
        </h3>
        <AppButton actionType="secondary" surface="ghost" size="small" startIcon={<Pencil size={13} />} onClick={onEditTaxpayers}>
          {isBn ? 'করদাতা সম্পাদনা' : 'Edit Taxpayers'}
        </AppButton>
      </div>

      <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs border-b border-slate-200 dark:border-slate-700 pb-2.5">
          <span className="font-bold text-slate-700 dark:text-slate-200">
            {isBn ? 'প্রদানকারী ও যোগাযোগের তথ্য' : 'Payer Information & Contact Details'}
          </span>
          <strong className="font-mono text-slate-900 dark:text-white" data-testid="alltax-preview-payer">
            {maskedPayerTin} ({isAuthenticated ? userName : (payerName.trim() || userName)})
          </strong>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
          {!isAuthenticated && (
            <AppTextField
              label={isBn ? 'প্রদানকারীর নাম (ঐচ্ছিক)' : 'Payer Name (Optional)'}
              value={payerName}
              onChange={(e) => onChangePayerName(e.target.value)}
              placeholder={userName || (isBn ? 'যেমন: মো. করিম উল্লাহ' : 'e.g. Md. Karim Ullah')}
              slotProps={{ htmlInput: { 'data-testid': 'alltax-payer-name-input' } }}
            />
          )}
          <AppTextField
            label={isBn ? 'যোগাযোগের মোবাইল নম্বর' : 'Contact Mobile Number'}
            value={payerPhone}
            error={Boolean(payerContactErrors.phone)}
            helperText={payerContactErrors.phone || (isBn ? 'রিসিট ও এসএমএস সতর্কতার জন্য (ঐচ্ছিক: 017XXXXXXXX)।' : 'For receipt updates (optional: 017XXXXXXXX).')}
            onChange={(e) => onChangePayerPhone(e.target.value)}
            slotProps={{ htmlInput: { inputMode: 'tel', 'data-testid': 'alltax-payer-phone-input' } }}
          />
          <AppTextField
            label={isBn ? 'যোগাযোগের ইমেইল' : 'Contact Email Address'}
            value={payerEmail}
            error={Boolean(payerContactErrors.email)}
            helperText={payerContactErrors.email || (isBn ? 'ই-চালান কপির জন্য (ঐচ্ছিক)।' : 'Optional for e-Challan receipt copy.')}
            onChange={(e) => onChangePayerEmail(e.target.value)}
            slotProps={{ htmlInput: { inputMode: 'email', 'data-testid': 'alltax-payer-email-input' } }}
          />
        </div>
      </div>

      <div data-testid="alltax-preview-breakdown" className="space-y-3">
        {groupedBreakdown.map((group) => (
          <div key={group.tin} className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/70 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <strong className="text-slate-900 dark:text-white">{group.name}</strong>
                <span className="ml-2 font-mono text-slate-500">{maskTinForDisplay(group.tin)}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono font-bold text-teal-700 dark:text-teal-300">৳ {group.subtotal.toLocaleString()}</span>
                <AppButton actionType="secondary" surface="ghost" size="small" startIcon={<Pencil size={12} />} onClick={() => onEditTaxpayerHeads(group.tin)}>
                  {t('edit')}
                </AppButton>
              </div>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {group.items.map((item, idx) => (
                <div key={`${item.headId}-${item.assessmentYear}-${idx}`} className="p-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-semibold text-slate-900 dark:text-white break-words">
                      [{item.headCode}] {isBn ? item.headNameBn : item.headNameEn}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono">AY {item.assessmentYear}</div>
                    {item.remarks && (
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 whitespace-pre-wrap break-words pt-1 m-0">{item.remarks}</p>
                    )}
                  </div>
                  <span className="font-mono font-bold text-teal-700 dark:text-teal-400 shrink-0">
                    ৳ {item.amount.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-800 flex items-center justify-between">
        <div>
          <span className="text-xs text-emerald-800 dark:text-emerald-300 font-medium">
            {isBn ? 'সমন্বিত মোট কর' : 'Reconciled Payment Total'}
          </span>
          <div className="text-2xl font-bold font-mono text-emerald-900 dark:text-emerald-100">
            ৳ {totalAmount.toLocaleString()}
          </div>
        </div>
        <ShieldCheck className="text-emerald-600" size={32} />
      </div>

      <div className="flex flex-wrap gap-3 pt-2">
        <AppButton actionType="secondary" onClick={onBack} sx={{ flex: '1 1 120px' }}>
          {t('back')}
        </AppButton>
        <AppButton data-testid="alltax-preview-continue-btn" actionType="primary" previewRestricted endIcon={<ArrowRight size={16} />} onClick={onProceedToChannel} sx={{ flex: '2 1 240px' }}>
          {isBn ? 'পেমেন্ট মাধ্যমে এগিয়ে যান' : 'Continue'}
        </AppButton>
      </div>
    </div>
  );
};
