import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { AppTextField, maskTinForDisplay } from '../../../design-system/forms';
import { shouldShowPreviewEmailField, shouldShowPreviewNoticeField } from '../allTaxPreviewValidation';
import type { PayerContactErrors, TaxpayerGroupedSummary } from '../allTaxRowLogic';
import type { ConfirmedGuestPayer } from '../useAllTaxPayerState';
import { AllTaxGuestPayerTinBox } from './AllTaxGuestPayerTinBox';
import { AllTaxPreviewTable } from './AllTaxPreviewTable';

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
  hideInlineFooter?: boolean;
}

export const AllTaxPreviewStep: React.FC<AllTaxPreviewStepProps> = ({
  isAuthenticated, hasConfirmedAccountMobile = false, userTin, userName,
  payerName, payerPhone, payerEmail, nbrNoticeRef = '', remarks = '', guestPayerTin = '', confirmedGuestPayer = null,
  isFacilitation = false, payerContactErrors, groupedBreakdown, totalAmount,
  onChangePayerName, onChangePayerPhone, onChangePayerEmail,
  onChangeNbrNoticeRef, onChangeGuestPayerTin, onConfirmGuestPayer,
  onEditTaxpayers, onEditTaxpayerHeads, onBack, onProceedToChannel, hideInlineFooter = false,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const allItems = groupedBreakdown.flatMap((g) => g.items);
  const showNoticeField = shouldShowPreviewNoticeField(allItems);
  const showEmailField = shouldShowPreviewEmailField({ isAuthenticated, isFacilitation, items: allItems });
  const maskedPayerTin = userTin ? maskTinForDisplay(userTin) : (isBn ? 'ওয়াক-ইন অতিথি' : 'Walk-In Guest');
  const displayPayerName = isAuthenticated ? userName : (confirmedGuestPayer?.name || payerName.trim() || userName);
  const distinctRecipients = groupedBreakdown.filter((g) => g.tin !== userTin);
  const fieldSx = { '& .MuiFormHelperText-root': { fontSize: '0.875rem' }, '& .MuiInputLabel-root': { fontSize: '0.875rem' } };

  return (
    <div data-testid="all-tax-preview-step" className="space-y-5">
      <AllTaxPreviewTable
        groupedBreakdown={groupedBreakdown}
        totalAmount={totalAmount}
        onEditTaxpayers={onEditTaxpayers}
        onEditTaxpayerHeads={onEditTaxpayerHeads}
      />

      <section className="rounded-xl border border-[#dbe3ef] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="min-h-[48px] px-4 py-2.5 bg-[#fafbfc] dark:bg-slate-800/70 border-b border-[#e2e7ec] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#17243c] dark:text-slate-100 m-0">
            {isBn ? 'পরিশোধকারী ও রসিদের তথ্য' : 'Payer and receipt details'}
          </h3>
          <div className="flex flex-wrap items-center gap-2 justify-end text-sm">
            <strong className="font-mono text-[#17243c] dark:text-white" data-testid="alltax-preview-payer">
              {maskedPayerTin} ({displayPayerName})
            </strong>
            {distinctRecipients.length > 0 && (
              <span data-testid="alltax-preview-recipients-tag" className="px-2.5 py-0.5 rounded bg-[#eef4fc] dark:bg-blue-950/60 border border-[#cedded] dark:border-blue-800 text-sm font-mono text-[#2358a5] dark:text-blue-200">
                {isBn ? `প্রাপক (${distinctRecipients.length})` : `Recipient(s): ${distinctRecipients.length}`}
              </span>
            )}
          </div>
        </div>

        <div className="p-4 space-y-4">
          <p className="text-sm text-[#6c7d95] dark:text-slate-400 m-0">
            {isBn ? 'পরিশোধকারীর তথ্য রসিদে দেখানো হবে।' : 'Payer information will appear on the receipt.'}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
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
      </section>

      {Boolean(remarks) && (
        <section className="rounded-xl border border-[#dbe3ef] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <h4 className="min-h-[48px] px-4 py-2.5 m-0 flex items-center border-b border-[#e2e7ec] dark:border-slate-800 bg-[#fafbfc] dark:bg-slate-800/70 text-sm font-bold text-[#17243c] dark:text-white">
            {isBn ? 'পেমেন্ট মন্তব্য / চালান রেফারেন্স' : 'Payment Remarks / Invoice Reference'}
          </h4>
          <p data-testid="alltax-preview-remarks" className="px-4 py-3.5 text-sm text-[#273b50] dark:text-slate-200 whitespace-pre-wrap break-words m-0">
            {remarks}
          </p>
        </section>
      )}

      {!hideInlineFooter && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <AppButton actionType="secondary" onClick={onBack} sx={{ minHeight: 45, borderRadius: '9px', minWidth: 100 }}>{t('back')}</AppButton>
          <AppButton
            data-testid="alltax-preview-continue-btn"
            actionType="primary"
            previewRestricted
            endIcon={<ArrowRight size={16} />}
            onClick={onProceedToChannel}
            sx={{ minHeight: 45, px: 3, borderRadius: '9px', flex: '1 1 260px', bgcolor: '#2d5eac', '&:hover': { bgcolor: '#194780' } }}
          >
            {isBn ? 'পেমেন্ট মাধ্যমে এগিয়ে যান' : 'Continue'}
          </AppButton>
        </div>
      )}
    </div>
  );
};
