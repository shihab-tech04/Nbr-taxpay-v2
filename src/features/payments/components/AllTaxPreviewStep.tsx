import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Pencil, ShieldCheck } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { AppTextField, maskTinForDisplay } from '../../../design-system/forms';
import { shouldShowPreviewEmailField, shouldShowPreviewNoticeField } from '../allTaxPreviewValidation';
import type { PayerContactErrors, TaxpayerGroupedSummary } from '../allTaxRowLogic';
import { amountInTakaWords } from '../amountInWords';
import type { ConfirmedGuestPayer } from '../useAllTaxPayerState';
import { AllTaxGuestPayerTinBox } from './AllTaxGuestPayerTinBox';

interface AllTaxPreviewStepProps {
  isAuthenticated: boolean;
  hasConfirmedAccountMobile?: boolean;
  userTin: string;
  userName: string;
  payerName: string;
  payerPhone: string;
  payerEmail: string;
  nbrNoticeRef?: string;
  remarks?: string;
  guestPayerTin?: string;
  confirmedGuestPayer?: ConfirmedGuestPayer | null;
  isFacilitation?: boolean;
  payerContactErrors: PayerContactErrors;
  groupedBreakdown: readonly TaxpayerGroupedSummary[];
  totalAmount: number;
  onChangePayerName: (v: string) => void;
  onChangePayerPhone: (v: string) => void;
  onChangePayerEmail: (v: string) => void;
  onChangeNbrNoticeRef?: (v: string) => void;
  onChangeGuestPayerTin?: (v: string) => void;
  onConfirmGuestPayer?: (party: ConfirmedGuestPayer | null) => void;
  onEditTaxpayers: () => void;
  onEditTaxpayerHeads: (tin: string) => void;
  onBack: () => void;
  onProceedToChannel: () => void;
}

export const AllTaxPreviewStep: React.FC<AllTaxPreviewStepProps> = ({
  isAuthenticated, hasConfirmedAccountMobile = false, userTin, userName,
  payerName, payerPhone, payerEmail, nbrNoticeRef = '', remarks = '', guestPayerTin = '', confirmedGuestPayer = null,
  isFacilitation = false, payerContactErrors, groupedBreakdown, totalAmount,
  onChangePayerName, onChangePayerPhone, onChangePayerEmail,
  onChangeNbrNoticeRef, onChangeGuestPayerTin, onConfirmGuestPayer,
  onEditTaxpayers, onEditTaxpayerHeads, onBack, onProceedToChannel,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const allItems = groupedBreakdown.flatMap((g) => g.items);
  const showNoticeField = shouldShowPreviewNoticeField(allItems);
  const showEmailField = shouldShowPreviewEmailField({ isAuthenticated, isFacilitation, items: allItems });
  const maskedPayerTin = userTin ? maskTinForDisplay(userTin) : (isBn ? 'ওয়াক-ইন অতিথি' : 'Walk-In Guest');
  const totalWords = amountInTakaWords(totalAmount, isBn ? 'bn' : 'en');
  const displayPayerName = isAuthenticated ? userName : (confirmedGuestPayer?.name || payerName.trim() || userName);
  const distinctRecipients = groupedBreakdown.filter((g) => g.tin !== userTin);
  const fieldSx = { '& .MuiFormHelperText-root': { fontSize: '0.875rem' }, '& .MuiInputLabel-root': { fontSize: '0.875rem' } };

  return (
    <div data-testid="all-tax-preview-step" className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="space-y-0.5">
          <h3 className="text-lg font-bold m-0">{isBn ? 'চূড়ান্ত পেমেন্ট প্রিভিউ' : 'Final Payment Preview'}</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 m-0">
            {isBn
              ? 'পেমেন্ট মাধ্যমে যাওয়ার আগে পরিশোধকারীর তথ্য, প্রাপক বণ্টন ও কথায় লেখা মোট পরিমাণ যাচাই করুন।'
              : 'Review payer contact details, recipient allocations, and Taka total in words before selecting a payment channel.'}
          </p>
        </div>
        <AppButton actionType="secondary" surface="ghost" size="medium" startIcon={<Pencil size={14} />} onClick={onEditTaxpayers} sx={{ minHeight: 38, px: 1.5, py: 0.5 }}>
          {isBn ? 'করদাতা সম্পাদনা' : 'Edit Taxpayers'}
        </AppButton>
      </div>

      <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm border-b border-slate-200 dark:border-slate-700 pb-2.5">
          <span className="text-base font-bold text-slate-800 dark:text-slate-100">{isBn ? 'প্রদানকারী ও যোগাযোগের তথ্য' : 'Payer Information & Contact Details'}</span>
          <div className="flex flex-wrap items-center gap-2 justify-end">
            <strong className="font-mono text-slate-900 dark:text-white" data-testid="alltax-preview-payer">
              {maskedPayerTin} ({displayPayerName})
            </strong>
            {distinctRecipients.length > 0 && (
              <span data-testid="alltax-preview-recipients-tag" className="px-2.5 py-0.5 rounded bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-sm font-mono text-teal-800 dark:text-teal-200">
                {isBn ? `প্রাপক (${distinctRecipients.length})` : `Recipient(s): ${distinctRecipients.length}`}
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
          {!isAuthenticated && (
            <AppTextField
              label={isBn ? `আপনার নাম (পরিশোধকারী)${isFacilitation ? ' *' : ' (ঐচ্ছিক)'}` : `Your name (payer)${isFacilitation ? ' *' : ' (optional)'}`}
              value={confirmedGuestPayer ? confirmedGuestPayer.name : payerName}
              required={isFacilitation && !confirmedGuestPayer}
              error={Boolean(payerContactErrors.payerName)}
              helperText={payerContactErrors.payerName || (confirmedGuestPayer ? (isBn ? 'টিআইএন যাচাই থেকে নির্ধারিত (শুধুমাত্র পাঠযোগ্য)' : 'Matched from confirmed payer TIN (read-only)') : undefined)}
              onChange={(e) => onChangePayerName(e.target.value)}
              placeholder={userName || (isBn ? 'যেমন: মো. করিম উল্লাহ' : 'e.g. Md. Karim Ullah')}
              sx={fieldSx}
              slotProps={{ htmlInput: { readOnly: Boolean(confirmedGuestPayer), 'aria-readonly': Boolean(confirmedGuestPayer) || undefined, 'data-testid': 'alltax-payer-name-input' } }}
            />
          )}

          <AppTextField
            label={hasConfirmedAccountMobile ? (isBn ? 'নিশ্চিতকৃত অ্যাকাউন্ট মোবাইল' : 'Confirmed account mobile') : (isBn ? 'রসিদের জন্য মোবাইল নম্বর *' : 'Mobile number for receipt *')}
            value={payerPhone}
            required={!hasConfirmedAccountMobile}
            error={Boolean(payerContactErrors.phone)}
            helperText={payerContactErrors.phone || (hasConfirmedAccountMobile ? (isBn ? 'অ্যাকাউন্ট প্রোফাইল থেকে নিশ্চিতকৃত (শুধুমাত্র পাঠযোগ্য)।' : 'Confirmed from your account profile (read-only).') : (isBn ? '১১ সংখ্যার মোবাইল নম্বর (যেমন: 017XXXXXXXX)।' : '11-digit mobile number for receipt (e.g., 017XXXXXXXX).'))}
            onChange={(e) => onChangePayerPhone(e.target.value)}
            sx={fieldSx}
            slotProps={{ htmlInput: { inputMode: 'tel', readOnly: hasConfirmedAccountMobile, 'aria-readonly': hasConfirmedAccountMobile || undefined, 'data-testid': 'alltax-payer-phone-input' } }}
          />

          {showEmailField && (
            <AppTextField
              label={isBn ? 'ইমেইল ঠিকানা (ঐচ্ছিক)' : 'Email address (optional)'}
              value={payerEmail}
              error={Boolean(payerContactErrors.email)}
              helperText={payerContactErrors.email || (isBn ? 'ই-চালান কপির জন্য (ঐচ্ছিক)।' : 'Optional for e-Challan receipt copy.')}
              onChange={(e) => onChangePayerEmail(e.target.value)}
              sx={fieldSx}
              slotProps={{ htmlInput: { inputMode: 'email', 'data-testid': 'alltax-payer-email-input' } }}
            />
          )}

          {showNoticeField && onChangeNbrNoticeRef && (
            <AppTextField
              label={isBn ? 'NBR নোটিশ / রেফারেন্স (ঐচ্ছিক)' : 'NBR notice / reference (optional)'}
              value={nbrNoticeRef}
              required={false}
              error={Boolean(payerContactErrors.nbrNoticeRef)}
              helperText={payerContactErrors.nbrNoticeRef || (isBn ? 'প্রযোজ্য হলে নোটিশ/রেফারেন্স নম্বর (যেমন: PN-2026-000392)।' : 'Optional notice/reference number if paying against an NBR notice (e.g., PN-2026-000392).')}
              onChange={(e) => onChangeNbrNoticeRef(e.target.value)}
              placeholder="PN-2026-000392"
              sx={fieldSx}
              slotProps={{ htmlInput: { 'data-testid': 'alltax-nbr-notice-input' } }}
            />
          )}
        </div>

        {!isAuthenticated && onChangeGuestPayerTin && onConfirmGuestPayer && (
          <AllTaxGuestPayerTinBox
            guestPayerTin={guestPayerTin} confirmedGuestPayer={confirmedGuestPayer}
            errorText={payerContactErrors.guestPayerTin}
            onChangeGuestPayerTin={onChangeGuestPayerTin} onConfirmGuestPayer={onConfirmGuestPayer}
          />
        )}
      </div>

      <div data-testid="alltax-preview-breakdown" className="space-y-3">
        {groupedBreakdown.map((group) => (
          <div key={group.tin} className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/70 flex flex-wrap items-center justify-between gap-2 text-sm">
              <div><strong className="text-base text-slate-900 dark:text-white">{group.name}</strong><span className="ml-2 font-mono text-slate-600 dark:text-slate-300">{maskTinForDisplay(group.tin)}</span></div>
              <div className="flex items-center gap-3">
                <span className="font-mono font-bold text-teal-700 dark:text-teal-300">৳ {group.subtotal.toLocaleString()}</span>
                <AppButton actionType="secondary" surface="ghost" size="medium" startIcon={<Pencil size={14} />} onClick={() => onEditTaxpayerHeads(group.tin)} sx={{ minHeight: 34, px: 1.25, py: 0.25 }}>{t('edit')}</AppButton>
              </div>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {group.items.map((item, idx) => (
                <div key={`${item.headId}-${item.assessmentYear}-${idx}`} className="p-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-base font-semibold text-slate-900 dark:text-white break-words">[{item.headCode}] {isBn ? item.headNameBn : item.headNameEn}</div>
                    <div className="text-sm text-slate-600 dark:text-slate-300 font-mono">AY {item.assessmentYear}</div>
                  </div>
                  <span className="font-mono font-bold text-teal-700 dark:text-teal-400 shrink-0">৳ {item.amount.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
        {Boolean(remarks) && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
            <div className="text-base font-semibold text-slate-900 dark:text-white">{isBn ? 'পেমেন্ট মন্তব্য / চালান রেফারেন্স' : 'Payment Remarks / Invoice Reference'}</div>
            <p data-testid="alltax-preview-remarks" className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap break-words m-0">{remarks}</p>
          </div>
        )}
      </div>

      <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-800 flex items-center justify-between gap-4">
        <div className="space-y-0.5">
          <span className="text-sm text-emerald-800 dark:text-emerald-300 font-medium">{isBn ? 'সমন্বিত মোট কর' : 'Reconciled Payment Total'}</span>
          <div className="text-2xl font-bold font-mono text-emerald-900 dark:text-emerald-100">৳ {totalAmount.toLocaleString()}</div>
          {totalWords && <div data-testid="alltax-preview-total-words" className="text-sm text-emerald-800 dark:text-emerald-300">{totalWords}</div>}
        </div>
        <ShieldCheck className="text-emerald-600 shrink-0" size={32} />
      </div>

      <div className="flex flex-wrap gap-3 pt-2">
        <AppButton actionType="secondary" onClick={onBack} sx={{ flex: '1 1 120px' }}>{t('back')}</AppButton>
        <AppButton data-testid="alltax-preview-continue-btn" actionType="primary" previewRestricted endIcon={<ArrowRight size={16} />} onClick={onProceedToChannel} sx={{ flex: '2 1 240px' }}>{isBn ? 'পেমেন্ট মাধ্যমে এগিয়ে যান' : 'Continue'}</AppButton>
      </div>
    </div>
  );
};
