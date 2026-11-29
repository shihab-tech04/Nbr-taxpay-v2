import React, { useId, useState, type FormEvent } from 'react';
import { AlertCircle, Search } from 'lucide-react';
import { AppButton } from '../../../../design-system/buttons';
import { AppTextField } from '../../../../design-system/forms';
import { useApp } from '../../../../shared/AppContext';
import { PUBLIC_PREVIEW } from '../../../../shared/previewMode';
import { evaluateRecordLookup, type LookupOutcome } from '../../hooks/useHomeNavigation';
import type { HomeCopy, HomeLang } from '../../model/home.types';
import { getRecordVerificationServiceStatus } from '../../services/recordVerificationService';
import { HomeDialogShell } from './HomeDialogShell';

export function VerifyRecordDialog({
  open,
  onClose,
  c,
  language,
  onNavigate,
  disablePortal = false,
}: {
  open: boolean;
  onClose: () => void;
  c: HomeCopy;
  language: HomeLang;
  onNavigate: (path: string) => void;
  disablePortal?: boolean;
}) {
  const { isAuthenticated, transactions } = useApp();
  const bn = language === 'bn';
  const refInputId = useId();
  const mobileInputId = useId();

  const [query, setQuery] = useState('');
  const [receiptMobile, setReceiptMobile] = useState('');
  const [needsMobile, setNeedsMobile] = useState(false);
  const [outcome, setOutcome] = useState<LookupOutcome | null>(null);

  const handleClose = () => {
    setNeedsMobile(false);
    setOutcome(null);
    onClose();
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    if (!isAuthenticated && !PUBLIC_PREVIEW && receiptMobile.length !== 11) {
      setNeedsMobile(true);
      setOutcome(null);
      return;
    }
    setNeedsMobile(false);
    const verification = getRecordVerificationServiceStatus();
    setOutcome(
      evaluateRecordLookup(trimmed, transactions, {
        isPreviewMode: PUBLIC_PREVIEW,
        serviceAvailable: verification.available,
        signedIn: isAuthenticated,
      })
    );
  };

  const handleQueryChange = (value: string) => {
    setQuery(value);
    if (outcome) setOutcome(null);
    if (needsMobile) setNeedsMobile(false);
  };

  return (
    <HomeDialogShell
      open={open}
      onClose={handleClose}
      titleId="home2-verify-dialog-title"
      title={
        <>
          <Search className="size-5 text-[#1c3d70]" aria-hidden="true" />
          <span>{c.links.status}</span>
        </>
      }
      closeLabel={c.dialogs.close}
      disablePortal={disablePortal}
      maxWidth="sm"
    >
      <p className="text-[13.5px] leading-relaxed text-[#3e4b62]">
        {bn ? 'চালান, টোকেন বা লেনদেন রেফারেন্স দিয়ে পেমেন্টের অবস্থা ও রসিদ খুঁজুন।' : 'Find a payment record by its challan, token or transaction reference.'}
      </p>

      <form onSubmit={handleSubmit} className="mt-4 space-y-3" role="search" noValidate>
        <AppTextField
          id={refInputId}
          publicCapability="experimental_record_search"
          label={bn ? 'চালান, টোকেন বা লেনদেনের রেফারেন্স' : 'Challan, token or transaction reference'}
          placeholder={c.find.placeholder}
          value={query}
          onChange={(e) => handleQueryChange(e.target.value)}
          slotProps={{ htmlInput: { maxLength: 120, autoComplete: 'off', spellCheck: false, 'data-testid': 'verify-modal-reference' } }}
        />

        <AppTextField
          id={mobileInputId}
          publicCapability="experimental_record_search"
          label={bn ? 'রসিদের মোবাইল নম্বর' : 'Receipt mobile number'}
          placeholder="01XXXXXXXXX"
          value={receiptMobile}
          onChange={(e) => {
            setReceiptMobile(e.target.value.replace(/\D/g, '').slice(0, 11));
            if (outcome) setOutcome(null);
            if (needsMobile) setNeedsMobile(false);
          }}
          helperText={
            bn
              ? 'অতিথি রসিদের জন্য ১১ সংখ্যার নম্বর; যাচাইকৃত অ্যাকাউন্টের মালিক শুধু রেফারেন্স দিয়ে খুঁজতে পারবেন।'
              : 'Required for guest receipts (11 digits); signed-in owners can check their own session records.'
          }
          slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 11, 'data-testid': 'verify-modal-mobile' } }}
        />

        <AppButton
          type="submit"
          actionType="primary"
          palette="home"
          size="medium"
          publicCapability="experimental_record_search"
          disabled={!query.trim()}
          startIcon={<Search className="size-4" aria-hidden="true" />}
        >
          {bn ? 'রেকর্ড খুঁজুন' : 'Search records'}
        </AppButton>
      </form>

      {needsMobile && (
        <p role="status" data-testid="receipt-mobile-required" className="mt-3 text-[12.5px] font-medium text-[#b45309]">
          {bn ? 'অতিথি রসিদ যাচাই করতে ১১ সংখ্যার মোবাইল নম্বর দিন।' : 'Enter the 11-digit receipt mobile number to verify a guest record.'}
        </p>
      )}

      {outcome && (
        <div
          role="status"
          data-testid="receipt-session-only-notice"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#dfe5ee] bg-[#f8fafd] p-3.5 text-[13px] text-[#3e4b62]"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-[#1c3d70]" aria-hidden="true" />
          <div className="space-y-1">
            {outcome.kind === 'too_short' && <p className="font-medium text-[#d0353b]">{c.find.tooShort}</p>}
            {outcome.kind === 'invalid' && <p className="font-medium text-[#d0353b]">{c.find.invalidFormat}</p>}
            {outcome.kind === 'service_unavailable' && (
              <>
                <p className="font-semibold text-[#0f1d34]">{c.find.serviceUnavailableTitle}</p>
                <p>{c.find.previewLookupNotice}</p>
              </>
            )}
            {outcome.kind === 'unauthorized' && (
              <>
                <p className="font-semibold text-[#0f1d34]">{c.find.unauthorizedTitle}</p>
                <p>{c.find.unauthorizedHint}</p>
              </>
            )}
            {outcome.kind === 'not_found' && <p>{c.find.noRecord(outcome.reference)}</p>}
            {outcome.kind === 'matched_sample' && (
              <p className="font-semibold text-[#0f1d34]">
                {outcome.transaction.transactionRef} · {outcome.transaction.status}
              </p>
            )}
          </div>
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-2 border-t border-[#dfe5ee] pt-4">
        <AppButton actionType="secondary" palette="home" surface="soft" size="small" onClick={() => { handleClose(); onNavigate('/support?contract=incident'); }}>
          {bn ? 'পেমেন্টের সমস্যা জানান' : 'Report a payment issue'}
        </AppButton>
        <AppButton actionType="secondary" palette="home" surface="outlined" size="small" onClick={() => { handleClose(); onNavigate('/history'); }}>
          {c.dialogs.viewHistory}
        </AppButton>
        {!isAuthenticated && (
          <AppButton actionType="secondary" palette="home" surface="ghost" size="small" onClick={() => { handleClose(); onNavigate('/login?returnTo=/certificates'); }}>
            {c.dialogs.goToLogin}
          </AppButton>
        )}
      </div>
    </HomeDialogShell>
  );
}
