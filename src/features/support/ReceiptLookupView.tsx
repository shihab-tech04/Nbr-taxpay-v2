import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, Search } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppTextField } from '../../design-system/forms';
import { AppPageContainer, AppPageHeader } from '../../design-system/layout';
import { useApp } from '../../shared/AppContext';
import { PUBLIC_PREVIEW } from '../../shared/previewMode';
import { evaluateRecordLookup, getRecordVerificationServiceStatus, type LookupOutcome } from '../../shared/recordLookup';
import { PaymentCertificateDialog } from '../../components/certificates/PaymentCertificateDialog';
import { formatChallanDisplay, isZeroTaxRecord } from '../../components/payments/transactionDisplayUtils';
import type { PaymentTransaction } from '../../types/tax';

export const ReceiptLookupView: React.FC = () => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const tr = (en: string, bn: string) => (isBn ? bn : en);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { transactions, isAuthenticated } = useApp();

  const initialRef = (searchParams.get('ref') || searchParams.get('reference') || '').trim();
  const [query, setQuery] = useState(initialRef);
  const [receiptMobile, setReceiptMobile] = useState('');
  const [needsMobile, setNeedsMobile] = useState(false);
  const [submitted, setSubmitted] = useState<{ ref: string; mobile: string } | null>(
    initialRef && isAuthenticated ? { ref: initialRef, mobile: '' } : null,
  );
  const [activeTx, setActiveTx] = useState<PaymentTransaction | null>(null);

  const outcome: LookupOutcome | null = useMemo(() => {
    if (!submitted?.ref) return null;
    const verification = getRecordVerificationServiceStatus();
    return evaluateRecordLookup(submitted.ref, transactions, {
      isPreviewMode: PUBLIC_PREVIEW,
      serviceAvailable: verification.available,
      signedIn: isAuthenticated,
      receiptMobile: isAuthenticated ? undefined : submitted.mobile,
    });
  }, [isAuthenticated, submitted, transactions]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    if (!isAuthenticated && !PUBLIC_PREVIEW && !/^01\d{9}$/.test(receiptMobile)) {
      setNeedsMobile(true);
      setSubmitted(null);
      return;
    }
    setNeedsMobile(false);
    setSubmitted({ ref: trimmed, mobile: receiptMobile });
  };

  return (
    <AppPageContainer innerClassName="max-w-3xl space-y-5 pb-12" testId="receipt-lookup-view">
      <AppPageHeader
        title={tr('Receipt lookup', 'রসিদ অনুসন্ধান')}
        subtitle={tr('Find a payment record by its reference.', 'রেফারেন্স দিয়ে পেমেন্ট রেকর্ড খুঁজুন।')}
      />

      <section className="rounded-2xl border border-citizen-border bg-citizen-surface p-5 sm:p-6 space-y-4">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4" role="search" noValidate>
          <AppTextField
            publicCapability="experimental_record_search"
            label={tr('Challan, token or transaction reference', 'চালান, টোকেন বা লেনদেনের রেফারেন্স')}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSubmitted(null); setNeedsMobile(false); }}
            placeholder={tr('Enter a reference', 'রেফারেন্স নম্বর লিখুন')}
          />
          {!isAuthenticated && (
            <AppTextField
              publicCapability="experimental_record_search"
              label={tr('Receipt mobile number', 'রসিদের মোবাইল নম্বর')}
              placeholder="01XXXXXXXXX"
              value={receiptMobile}
              onChange={(e) => {
                setReceiptMobile(e.target.value.replace(/\D/g, '').slice(0, 11));
                setSubmitted(null);
                setNeedsMobile(false);
              }}
              helperText={tr(
                'Required for guest receipts; verified account owners can log in to search their records by reference.',
                'অতিথি রসিদের জন্য ১১ সংখ্যার নম্বর; অ্যাকাউন্ট মালিকরা লগইন করে কেবল রেফারেন্স দিয়ে খুঁজতে পারবেন।',
              )}
            />
          )}
          <div className="flex flex-wrap gap-2">
            <AppButton type="submit" actionType="primary" geometry="action" size="small" disabled={!query.trim()} startIcon={<Search size={18} aria-hidden="true" />}>
              {tr('Search records', 'রেকর্ড খুঁজুন')}
            </AppButton>
            {!isAuthenticated && (
              <AppButton actionType="secondary" surface="outlined" geometry="action" size="small" onClick={() => navigate('/login?returnTo=/verify')}>
                {tr('Log in', 'লগইন')}
              </AppButton>
            )}
          </div>
        </form>

        {needsMobile && (
          <p role="status" className="text-sm font-medium text-citizen-status-warning" data-testid="receipt-lookup-mobile-required">
            {tr('Enter the 11-digit receipt mobile number to match a local guest receipt.', 'স্থানীয় অতিথি রসিদ মেলাতে ১১ সংখ্যার মোবাইল নম্বর দিন।')}
          </p>
        )}

        {outcome && outcome.kind === 'matched_sample' && (
          <div className="rounded-xl border border-citizen-border bg-citizen-surface-subtle p-4 space-y-2.5" data-testid="receipt-lookup-match" role="status">
            <div className="inline-block rounded-md bg-citizen-status-warning-bg px-2.5 py-1 text-sm font-semibold text-citizen-status-warning">
              {tr('Local session preview record', 'লোকাল সেশন প্রিভিউ রেকর্ড')}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono text-sm font-semibold text-citizen-text">{outcome.transaction.transactionRef}</p>
                <p className="text-sm text-citizen-muted">
                  {formatChallanDisplay(outcome.transaction.challanNumber, isZeroTaxRecord(outcome.transaction), isBn, outcome.transaction.status)} · ৳ {outcome.transaction.totalAmount.toLocaleString()}
                </p>
              </div>
              <AppButton actionType="primary" size="small" endIcon={<ArrowRight size={14} aria-hidden="true" />} onClick={() => setActiveTx(outcome.transaction)}>
                {tr('View receipt', 'রসিদ দেখুন')}
              </AppButton>
            </div>
          </div>
        )}

        {outcome && outcome.kind !== 'matched_sample' && (
          <div className="rounded-xl border border-citizen-border bg-citizen-surface-subtle p-4 flex items-start gap-2.5 text-sm text-citizen-muted" role="status" data-testid="receipt-lookup-empty">
            <AlertCircle size={18} className="shrink-0 mt-0.5 text-citizen-muted" aria-hidden="true" />
            <span>
              {outcome.kind === 'too_short'
                ? tr('Enter at least 6 characters to search.', 'খুঁজতে কমপক্ষে ৬টি অক্ষর লিখুন।')
                : outcome.kind === 'invalid'
                  ? tr('Enter a valid challan, token, or transaction reference.', 'সঠিক চালান, টোকেন বা লেনদেন রেফারেন্স লিখুন।')
                  : outcome.kind === 'unauthorized'
                    ? tr('Log in to look up account-bound payment records.', 'অ্যাকাউন্টের পেমেন্ট রেকর্ড দেখতে লগইন করুন।')
                    : outcome.kind === 'service_unavailable'
                      ? tr('Live payment verification service is not configured in this preview; only matching local guest receipts are accessible here.', 'এই প্রিভিউতে লাইভ যাচাই সেবা সংযুক্ত নেই; কেবল মিল থাকা স্থানীয় অতিথি রসিদ দেখা যাবে।')
                      : tr(`No recorded payment matched "${outcome.reference}".`, `"${outcome.reference}" রেফারেন্সের কোনো রেকর্ড পাওয়া যায়নি।`)}
            </span>
          </div>
        )}
      </section>

      <PaymentCertificateDialog open={Boolean(activeTx)} onClose={() => setActiveTx(null)} transaction={activeTx} isAuthenticated={isAuthenticated} />
    </AppPageContainer>
  );
};
