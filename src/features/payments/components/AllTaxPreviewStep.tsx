import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { AppTextField, maskTinForDisplay } from '../../../design-system/forms';
import { AppUnifiedPreviewTable } from '../../../design-system/tables';
import { SignedInFacilitatorDetailsCard } from '../../../components/payments/SignedInFacilitatorDetailsCard';
import { paymentRemarksLabel } from '../../../shared/challanRemarks';
import { shouldShowPreviewEmailField } from '../allTaxPreviewValidation';
import type { PayerContactErrors, TaxpayerGroupedSummary } from '../allTaxRowLogic';
import type { ConfirmedGuestPayer } from '../useAllTaxPayerState';
import { AllTaxGuestPayerTinBox } from './AllTaxGuestPayerTinBox';
import { AllTaxPreviewTable } from './AllTaxPreviewTable';

interface AllTaxPreviewStepProps {
  isAuthenticated: boolean;
  hasConfirmedAccountMobile?: boolean;
  userTin: string;
  userName: string;
  accountEmail?: string;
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
  isAuthenticated, hasConfirmedAccountMobile = false, userTin, userName, accountEmail,
  payerName, payerPhone, payerEmail, remarks = '', guestPayerTin = '', confirmedGuestPayer = null,
  isFacilitation = false, payerContactErrors, groupedBreakdown, totalAmount,
  onChangePayerName, onChangePayerPhone, onChangePayerEmail,
  onChangeGuestPayerTin, onConfirmGuestPayer,
  onEditTaxpayers, onEditTaxpayerHeads, onBack, onProceedToChannel, hideInlineFooter = false,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const allItems = groupedBreakdown.flatMap((g) => g.items);
  const showEmailField = shouldShowPreviewEmailField({ isAuthenticated, isFacilitation, items: allItems });
  const maskedPayerTin = userTin ? maskTinForDisplay(userTin) : (isBn ? 'ওয়াক-ইন অতিথি' : 'Walk-In Guest');
  const displayPayerName = isAuthenticated ? userName : (confirmedGuestPayer?.name || payerName.trim() || userName);
  const distinctRecipients = groupedBreakdown.filter((g) => g.tin !== userTin);
  const fieldSx = { '& .MuiFormHelperText-root': { fontSize: '0.875rem' }, '& .MuiInputLabel-root': { fontSize: '0.875rem' } };
  const resolvedAccountEmail = accountEmail ?? (isAuthenticated ? payerEmail : '');

  return (
    <div data-testid="all-tax-preview-step" className="space-y-5">
      <AllTaxPreviewTable
        groupedBreakdown={groupedBreakdown}
        totalAmount={totalAmount}
        onEditTaxpayers={onEditTaxpayers}
        onEditTaxpayerHeads={onEditTaxpayerHeads}
      />

      {isAuthenticated ? (
        <SignedInFacilitatorDetailsCard
          name={userName}
          tin={userTin}
          mobile={payerPhone}
          email={resolvedAccountEmail}
          restoredPaymentEmail={payerEmail}
          facilitator={isFacilitation}
          headerRight={
            distinctRecipients.length > 0 ? (
              <span data-testid="alltax-preview-recipients-tag" className="px-2.5 py-0.5 rounded bg-taxpay-tint dark:bg-blue-950/60 border border-citizen-border dark:border-blue-800 text-sm font-mono text-taxpay-primary dark:text-blue-200">
                {isBn ? `প্রাপক (${distinctRecipients.length})` : `Recipient(s): ${distinctRecipients.length}`}
              </span>
            ) : undefined
          }
        />
      ) : (
        <section className="rounded-xl border border-citizen-border dark:border-slate-800 bg-citizen-surface dark:bg-slate-900 overflow-hidden">
          <div className="min-h-12 px-4 py-2.5 bg-citizen-surface-subtle dark:bg-slate-800/70 border-b border-citizen-border dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-citizen-text dark:text-slate-100 m-0">
              {isFacilitation ? (isBn ? 'সহায়তাকারীর তথ্য' : 'Facilitator Details') : (isBn ? 'পরিশোধকারীর তথ্য' : 'Payer Details')}
            </h3>
            <div className="flex flex-wrap items-center gap-2 justify-end text-sm">
              <strong className="font-mono text-citizen-text dark:text-white" data-testid="alltax-preview-payer">
                {maskedPayerTin} ({displayPayerName})
              </strong>
              {distinctRecipients.length > 0 && (
                <span data-testid="alltax-preview-recipients-tag" className="px-2.5 py-0.5 rounded bg-taxpay-tint dark:bg-blue-950/60 border border-citizen-border dark:border-blue-800 text-sm font-mono text-taxpay-primary dark:text-blue-200">
                  {isBn ? `প্রাপক (${distinctRecipients.length})` : `Recipient(s): ${distinctRecipients.length}`}
                </span>
              )}
            </div>
          </div>

          <div className="p-4 space-y-4">
            <p className="text-sm text-citizen-muted dark:text-slate-400 m-0">
              {isFacilitation
                ? (isBn ? 'সহায়তাকারীর তথ্য পেমেন্ট সার্টিফিকেটে দেখানো হবে।' : 'Facilitator information will appear on the payment certificate.')
                : (isBn ? 'পরিশোধকারীর তথ্য পেমেন্ট সার্টিফিকেটে দেখানো হবে।' : 'Payer information will appear on the payment certificate.')}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
              <AppTextField
                label={isBn ? `আপনার নাম (পরিশোধকারী)${isFacilitation ? '' : ' (ঐচ্ছিক)'}` : `Your name (payer)${isFacilitation ? '' : ' (optional)'}`}
                value={confirmedGuestPayer ? confirmedGuestPayer.name : payerName}
                required={isFacilitation && !confirmedGuestPayer}
                error={Boolean(payerContactErrors.payerName)}
                helperText={payerContactErrors.payerName}
                onChange={(e) => onChangePayerName(e.target.value)}
                placeholder={userName || (isBn ? 'যেমন: মো. করিম উল্লাহ' : 'e.g. Md. Karim Ullah')}
                sx={fieldSx}
                slotProps={{ htmlInput: { readOnly: Boolean(confirmedGuestPayer), 'aria-readonly': Boolean(confirmedGuestPayer) || undefined, 'data-testid': 'alltax-payer-name-input' } }}
              />

              <AppTextField
                label={isBn ? 'রসিদের জন্য মোবাইল নম্বর' : 'Mobile number for receipt'}
                value={payerPhone}
                required={!hasConfirmedAccountMobile}
                error={Boolean(payerContactErrors.phone)}
                helperText={payerContactErrors.phone || (isBn ? '১১ সংখ্যার মোবাইল নম্বর (যেমন: 017XXXXXXXX)।' : '11-digit mobile number for receipt (e.g., 017XXXXXXXX).')}
                onChange={(e) => onChangePayerPhone(e.target.value)}
                sx={fieldSx}
                slotProps={{ htmlInput: { inputMode: 'tel', 'data-testid': 'alltax-payer-phone-input' } }}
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
            </div>

            {onChangeGuestPayerTin && onConfirmGuestPayer && (
              <AllTaxGuestPayerTinBox
                guestPayerTin={guestPayerTin} confirmedGuestPayer={confirmedGuestPayer}
                errorText={payerContactErrors.guestPayerTin}
                onChangeGuestPayerTin={onChangeGuestPayerTin} onConfirmGuestPayer={onConfirmGuestPayer}
              />
            )}
          </div>
        </section>
      )}

      {Boolean(remarks) && (
        <section className="rounded-xl border border-citizen-border dark:border-slate-800 bg-citizen-surface dark:bg-slate-900 overflow-hidden">
          <AppUnifiedPreviewTable
            variant="kv"
            ariaLabel={paymentRemarksLabel(isBn ? 'bn' : 'en')}
          >
            <tbody>
              <tr>
                <th scope="row">{paymentRemarksLabel(isBn ? 'bn' : 'en')}</th>
                <td data-testid="alltax-preview-remarks" className="whitespace-pre-wrap break-words">
                  {remarks}
                </td>
              </tr>
            </tbody>
          </AppUnifiedPreviewTable>
        </section>
      )}

      {!hideInlineFooter && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <AppButton actionType="secondary" geometry="action" onClick={onBack} sx={{ minWidth: 100 }}>{t('back')}</AppButton>
          <AppButton
            data-testid="alltax-preview-continue-btn"
            actionType="primary"
            geometry="action"
            previewRestricted
            endIcon={<ArrowRight size={16} />}
            onClick={onProceedToChannel}
            sx={{ flex: '1 1 260px' }}
          >
            {isBn ? 'পেমেন্ট মাধ্যমে এগিয়ে যান' : 'Continue'}
          </AppButton>
        </div>
      )}
    </div>
  );
};
