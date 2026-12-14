import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, Search } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppTextField } from '../../design-system/forms';
import { AppPageContainer, AppPageHeader } from '../../design-system/layout';
import { useApp } from '../../shared/AppContext';
import { PaymentCertificateDialog } from '../../components/certificates/PaymentCertificateDialog';
import type { PaymentTransaction } from '../../types/tax';

export const ReceiptLookupView: React.FC = () => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const tr = (en: string, bn: string) => (isBn ? bn : en);
  const [searchParams] = useSearchParams();
  const { transactions, isAuthenticated } = useApp();

  const initialRef = (searchParams.get('ref') || searchParams.get('reference') || '').trim();
  const [query, setQuery] = useState(initialRef);
  const [searchedRef, setSearchedRef] = useState(initialRef);
  const [activeTx, setActiveTx] = useState<PaymentTransaction | null>(null);

  const matchedTx = useMemo(() => {
    const clean = searchedRef.trim().toLowerCase();
    if (!clean) return null;
    return (
      transactions.find(
        (tx) =>
          tx.transactionRef.toLowerCase() === clean ||
          (tx.challanNumber && tx.challanNumber.toLowerCase() === clean),
      ) ?? null
    );
  }, [searchedRef, transactions]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchedRef(query.trim());
  };

  return (
    <AppPageContainer innerClassName="max-w-3xl space-y-5 pb-12" data-testid="receipt-lookup-view">
      <AppPageHeader
        title={tr('Receipt lookup', 'রসিদ অনুসন্ধান')}
        subtitle={tr('Find a payment record by its reference.', 'রেফারেন্স দিয়ে পেমেন্ট রেকর্ড খুঁজুন।')}
      />

      <section className="rounded-2xl border border-citizen-border bg-white p-5 sm:p-6 space-y-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <AppTextField
            publicCapability="experimental_record_search"
            label={tr('Challan, token or transaction reference', 'চালান, টোকেন বা লেনদেনের রেফারেন্স')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tr('Enter a reference', 'রেফারেন্স নম্বর লিখুন')}
          />
          <AppButton
            type="submit"
            actionType="primary"
            geometry="action"
            size="small"
            startIcon={<Search size={18} aria-hidden="true" />}
          >
            {tr('Search records', 'রেকর্ড খুঁজুন')}
          </AppButton>
        </form>

        {searchedRef && matchedTx && (
          <div className="rounded-xl border border-citizen-border bg-citizen-surface-subtle p-4 space-y-2" data-testid="receipt-lookup-match">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono text-sm font-semibold text-citizen-text">{matchedTx.transactionRef}</p>
                <p className="text-xs text-citizen-muted">
                  {matchedTx.challanNumber || matchedTx.paymentChannel} · ৳ {matchedTx.totalAmount.toLocaleString()}
                </p>
              </div>
              <AppButton actionType="primary" size="small" onClick={() => setActiveTx(matchedTx)}>
                {tr('View receipt', 'রসিদ দেখুন')}
              </AppButton>
            </div>
          </div>
        )}

        {searchedRef && !matchedTx && (
          <div className="rounded-xl border border-citizen-border bg-citizen-surface-subtle p-4 flex items-start gap-2.5 text-sm text-citizen-muted" role="status" data-testid="receipt-lookup-empty">
            <AlertCircle size={18} className="shrink-0 mt-0.5 text-citizen-muted" aria-hidden="true" />
            <span>
              {tr(
                `No recorded payment matched "${searchedRef}" in this session. Verify the challan, token or transaction reference and try again.`,
                `এই সেশনে "${searchedRef}" রেফারেন্সের কোনো পেমেন্ট রেকর্ড পাওয়া যায়নি। চালান, টোকেন বা লেনদেনের রেফারেন্স যাচাই করে আবার চেষ্টা করুন।`,
              )}
            </span>
          </div>
        )}
      </section>

      <PaymentCertificateDialog
        open={Boolean(activeTx)}
        onClose={() => setActiveTx(null)}
        transaction={activeTx}
        isAuthenticated={isAuthenticated}
      />
    </AppPageContainer>
  );
};
