import React, { useId, useState, type FormEvent } from 'react';
import { AlertCircle, Search } from 'lucide-react';
import { AppButton } from '../../../../design-system/buttons';
import { AppTextField } from '../../../../design-system/forms';
import { useApp } from '../../../../shared/AppContext';
import { PUBLIC_PREVIEW } from '../../../../shared/previewMode';
import type { PaymentTransaction } from '../../../../types/tax';
import { evaluateRecordLookup, type LookupOutcome } from '../../hooks/useHomeNavigation';
import type { HomeCopy, HomeLang } from '../../model/home.types';
import { getRecordVerificationServiceStatus } from '../../services/recordVerificationService';
import { HomeDialogShell } from './HomeDialogShell';
import { LookupOutcomeView } from './LookupOutcomeView';

export function VerifyRecordDialog({
  open,
  onClose,
  verifyIntent = 'status',
  c,
  language,
  onNavigate,
  onSelectReceipt,
  disablePortal = false,
}: {
  open: boolean;
  onClose: () => void;
  verifyIntent?: 'certificates' | 'status';
  c: HomeCopy;
  language: HomeLang;
  onNavigate: (path: string) => void;
  onSelectReceipt?: (tx: PaymentTransaction) => void;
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
    setQuery('');
    setReceiptMobile('');
    setNeedsMobile(false);
    setOutcome(null);
    onClose();
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    if (!isAuthenticated && !PUBLIC_PREVIEW && !/^01\d{9}$/.test(receiptMobile)) {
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
        receiptMobile: isAuthenticated ? undefined : receiptMobile,
      })
    );
  };

  const handleQueryChange = (value: string) => {
    setQuery(value);
    if (outcome) setOutcome(null);
    if (needsMobile) setNeedsMobile(false);
  };

  const loginReturnTo = verifyIntent === 'certificates' ? '/certificates' : '/history';
  const dialogTitle = verifyIntent === 'certificates' ? c.features.certs.title : c.links.status;

  return (
    <HomeDialogShell
      open={open}
      onClose={handleClose}
      titleId="home2-verify-dialog-title"
      title={
        <>
          <Search className="size-5 text-[#1c3d70]" aria-hidden="true" />
          <span>{dialogTitle}</span>
        </>
      }
      closeLabel={c.dialogs.close}
      disablePortal={disablePortal}
      maxWidth="sm"
      actions={
        <>
          <AppButton actionType="secondary" palette="home" surface="soft" geometry="action" size="small" onClick={() => { handleClose(); onNavigate('/support?contract=incident'); }}>
            {bn ? 'পেমেন্টের সমস্যা জানান' : 'Report a payment issue'}
          </AppButton>
          <AppButton actionType="secondary" palette="home" surface="outlined" geometry="action" size="small" onClick={() => { handleClose(); onNavigate('/history'); }}>
            {c.dialogs.viewHistory}
          </AppButton>
          {!isAuthenticated && (
            <AppButton actionType="secondary" palette="home" surface="outlined" geometry="action" size="small" onClick={() => { handleClose(); onNavigate(`/login?returnTo=${loginReturnTo}`); }}>
              {c.dialogs.goToLogin}
            </AppButton>
          )}
        </>
      }
    >
      <p className="text-sm leading-relaxed text-citizen-muted">
        {bn ? 'চালান, টোকেন বা লেনদেন রেফারেন্স দিয়ে পেমেন্টের অবস্থা ও রসিদ খুঁজুন।' : 'Find a payment record by its reference.'}
      </p>

      <form onSubmit={handleSubmit} className="mt-4 space-y-3" role="search" noValidate>
        <AppTextField
          id={refInputId}
          publicCapability="experimental_record_search"
          label={bn ? 'চালান, টোকেন বা লেনদেনের রেফারেন্স' : 'Challan, token or transaction reference'}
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
              : 'Required for guest receipts; verified account owners can search their own records by reference.'
          }
          slotProps={{ htmlInput: { type: 'tel', inputMode: 'numeric', autoComplete: 'tel-national', maxLength: 11, 'data-testid': 'verify-modal-mobile' } }}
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
        <p role="status" data-testid="receipt-mobile-required" className="mt-3 text-sm font-medium text-citizen-status-warning">
          {bn ? 'স্থানীয় অতিথি রসিদ মেলাতে ১১ সংখ্যার মোবাইল নম্বর দিন।' : 'Enter the 11-digit receipt mobile number to match a local guest receipt.'}
        </p>
      )}

      {outcome && (
        <div
          role="status"
          data-testid="receipt-session-only-notice"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-citizen-border bg-citizen-surface-subtle p-3.5"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-citizen-primary" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <LookupOutcomeView
              outcome={outcome}
              c={c}
              isBn={bn}
              onSelectReceipt={(tx) => {
                handleClose();
                onSelectReceipt?.(tx);
              }}
            />
          </div>
        </div>
      )}

    </HomeDialogShell>
  );
}
