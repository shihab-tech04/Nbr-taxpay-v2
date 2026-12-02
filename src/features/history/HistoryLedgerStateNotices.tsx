import React from 'react';
import { RefreshCw } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import type { Language } from '../../types/tax';

export type LedgerLoadState = 'ready' | 'loading' | 'error' | 'network_error';
export type LedgerExternalState = 'ready' | 'loading' | 'unavailable' | 'error';

interface HistoryLedgerStateNoticesProps {
  language: Language;
  loadState: LedgerLoadState;
  errorMessage?: string;
  externalState?: LedgerExternalState;
  onRetry?: () => void;
}

export const HistoryLedgerStateNotices: React.FC<HistoryLedgerStateNoticesProps> = ({
  language,
  loadState,
  errorMessage,
  externalState,
  onRetry,
}) => {
  const bn = language === 'bn';
  const t = (en: string, b: string) => (bn ? b : en);

  if (loadState === 'loading' && externalState !== 'ready') {
    return (
      <p
        role="status"
        data-testid="ledger-loading-state"
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-sm text-slate-600 dark:text-slate-300"
      >
        {t('Loading recorded events…', 'নথিভুক্ত ঘটনা লোড হচ্ছে…')}
      </p>
    );
  }

  if ((loadState === 'error' || loadState === 'network_error') && externalState !== 'ready') {
    const defaultMsg =
      loadState === 'network_error'
        ? t(
            'Network connection interrupted while reading the tax ledger. No balances or credits were estimated.',
            'কর লেজার পড়ার সময় নেটওয়ার্ক সংযোগ বিচ্ছিন্ন হয়েছে। কোনো ব্যালেন্স বা ক্রেডিট অনুমান করা হয়নি।'
          )
        : t(
            'Unable to verify this account’s event history.',
            'অ্যাকাউন্টের ঘটনার ইতিহাস যাচাই করা যাচ্ছে না।'
          );
    return (
      <section
        role="alert"
        data-testid="ledger-error-state"
        className="space-y-3 rounded-xl border border-rose-200 dark:border-rose-900 bg-white dark:bg-slate-900 p-5 text-sm"
      >
        <p className="text-slate-700 dark:text-slate-200">{errorMessage || defaultMsg}</p>
        {onRetry && (
          <AppButton actionType="secondary" surface="outlined" size="small" startIcon={<RefreshCw size={15} />} onClick={onRetry}>
            {t('Retry', 'আবার চেষ্টা করুন')}
          </AppButton>
        )}
      </section>
    );
  }

  return (
    <>
      {(loadState === 'error' || loadState === 'network_error') && (
        <section
          role="alert"
          data-testid="ledger-partial-error-state"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 dark:border-rose-900 bg-white dark:bg-slate-900 p-4 text-sm"
        >
          <p className="text-slate-700 dark:text-slate-200">
            {errorMessage ||
              t(
                'Sohojkor event history could not be verified. Available external records remain separate.',
                'সহজকরের ঘটনার ইতিহাস যাচাই করা যায়নি। উপলব্ধ বহিরাগত রেকর্ড আলাদাভাবে দেখানো হচ্ছে।'
              )}
          </p>
          {onRetry && (
            <AppButton actionType="secondary" surface="outlined" size="small" startIcon={<RefreshCw size={15} />} onClick={onRetry}>
              {t('Retry', 'আবার চেষ্টা করুন')}
            </AppButton>
          )}
        </section>
      )}
      {externalState && externalState !== 'ready' && (
        <div
          role={externalState === 'error' ? 'alert' : 'status'}
          data-testid="ledger-external-status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 text-sm text-slate-600 dark:text-slate-300"
        >
          <span>
            {externalState === 'loading'
              ? t('Checking the external payment ledger…', 'বহিরাগত পেমেন্ট লেজার পরীক্ষা করা হচ্ছে…')
              : externalState === 'unavailable'
                ? t(
                    'External source records are not connected yet. Sohojkor records are shown separately.',
                    'বহিরাগত উৎসের রেকর্ড এখনো সংযুক্ত নয়। সহজকরের রেকর্ড আলাদাভাবে দেখানো হচ্ছে।'
                  )
                : t(
                    'External records could not be read. Showing available Sohojkor records only.',
                    'বহিরাগত রেকর্ড পড়া যায়নি। শুধু সহজকরের উপলব্ধ রেকর্ড দেখানো হচ্ছে।'
                  )}
          </span>
          {externalState === 'error' && onRetry && (
            <AppButton actionType="secondary" surface="outlined" size="small" startIcon={<RefreshCw size={15} />} onClick={onRetry}>
              {t('Retry', 'আবার চেষ্টা করুন')}
            </AppButton>
          )}
        </div>
      )}
    </>
  );
};
