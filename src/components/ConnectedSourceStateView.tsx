import React from 'react';
import { useTranslation } from 'react-i18next';
import { LogIn } from 'lucide-react';
import { AppButton } from '../design-system/buttons';
import { AppSkeleton, AppStateView } from '../design-system/feedback';

export type ConnectedSourceState = 'loading' | 'error' | 'unauthorized' | 'unlinked' | 'unavailable';
export type ConnectedResourceKind =
  | 'payments'
  | 'received'
  | 'activity'
  | 'ledger'
  | 'certificates'
  | 'corrections'
  | 'notifications';

interface ConnectedSourceStateViewProps {
  state: ConnectedSourceState;
  resource: ConnectedResourceKind;
  errorReason?: string | null;
  onRetry?: () => void;
  onLogin?: () => void;
}

const RESOURCE_LABELS: Record<ConnectedResourceKind, { en: string; bn: string }> = {
  payments: { en: 'payment history', bn: 'পেমেন্ট ইতিহাস' },
  received: { en: 'received payments', bn: 'প্রাপ্ত পেমেন্টসমূহ' },
  activity: { en: 'unified account activity', bn: 'সম্মিলিত অ্যাকাউন্ট কার্যক্রম' },
  ledger: { en: 'account tax ledger', bn: 'অ্যাকাউন্ট কর লেজার' },
  certificates: { en: 'payment certificates', bn: 'পেমেন্ট সনদসমূহ' },
  corrections: { en: 'correction requests', bn: 'সংশোধন আবেদনসমূহ' },
  notifications: { en: 'account notifications', bn: 'অ্যাকাউন্ট বিজ্ঞপ্তিসমূহ' },
};

export const ConnectedSourceStateView: React.FC<ConnectedSourceStateViewProps> = ({
  state,
  resource,
  errorReason,
  onRetry,
  onLogin,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const label = isBn ? RESOURCE_LABELS[resource].bn : RESOURCE_LABELS[resource].en;

  if (state === 'loading') {
    return (
      <div
        role="status"
        aria-live="polite"
        data-testid="connected-source-state-loading"
        data-resource={resource}
        className="space-y-3"
      >
        <p className="text-sm text-citizen-muted">
          {isBn ? `সংযুক্ত ${label} লোড হচ্ছে…` : `Loading connected ${label}…`}
        </p>
        <AppSkeleton variant="card" count={3} />
      </div>
    );
  }

  if (state === 'error') {
    return (
      <div data-testid="connected-source-state-error" data-resource={resource}>
        <AppStateView
          variant="error"
          className="max-w-none w-full my-0"
          title={isBn ? `সংযুক্ত ${label} লোড করা যায়নি` : `Could not load connected ${label}`}
          description={
            errorReason?.trim() ||
            (isBn
              ? 'সংযুক্ত উৎস থেকে তথ্য পাওয়া যায়নি। শূন্য বা স্থানীয় নমুনা ডেটা দেখানো হয়নি — অনুগ্রহ করে পুনরায় চেষ্টা করুন।'
              : 'The connected account source could not be verified. Local demo records and zero balances are not substituted — please retry.')
          }
          onRetry={onRetry}
          retryLabel={isBn ? 'আবার চেষ্টা করুন' : 'Retry'}
        />
      </div>
    );
  }

  if (state === 'unauthorized') {
    return (
      <div data-testid="connected-source-state-unauthorized" data-resource={resource}>
        <AppStateView
          variant="error"
          className="max-w-none w-full my-0"
          title={isBn ? 'সেশন যাচাইকরণ প্রয়োজন' : 'Session verification required'}
          description={
            isBn
              ? `সংযুক্ত ${label} দেখতে পুনরায় লগইন করুন। মেয়াদোত্তীর্ণ সেশনে কোনো স্থানীয় রেকর্ড দেখানো হয় না।`
              : `Your connected session expired or could not be authorized for ${label}. Login again to reload verified account records.`
          }
          action={
            onLogin ? (
              <AppButton actionType="primary" size="small" startIcon={<LogIn size={15} />} onClick={onLogin}>
                {isBn ? 'লগইন করুন' : 'Login'}
              </AppButton>
            ) : undefined
          }
        />
      </div>
    );
  }

  if (state === 'unlinked') {
    return (
      <div data-testid="connected-source-state-unlinked" data-resource={resource}>
        <AppStateView
          variant="empty"
          className="max-w-none w-full my-0"
          title={isBn ? 'করদাতা প্রোফাইল সংযুক্ত নয়' : 'Taxpayer profile not linked'}
          description={
            isBn
              ? `এই অ্যাকাউন্টের সাথে অনুমোদিত করদাতা প্রোফাইল যুক্ত না থাকায় সংযুক্ত ${label} প্রদর্শন করা যাচ্ছে না।`
              : `No approved taxpayer profile is bound to this authenticated account yet, so connected ${label} cannot be displayed.`
          }
        />
      </div>
    );
  }

  return (
    <div data-testid="connected-source-state-unavailable" data-resource={resource}>
      <AppStateView
        variant="empty"
        className="max-w-none w-full my-0"
        title={isBn ? `সংযুক্ত ${label} বর্তমানে উপলব্ধ নয়` : `Connected ${label} unavailable`}
        description={
          isBn
            ? 'এই সংযুক্ত ব্যাকএন্ড উৎসটি এখনও অনুমোদিত API/RPC চুক্তিতে যুক্ত হয়নি। বিভ্রান্তিকর খালি অবস্থা বা স্থানীয় নমুনা ডেটা দেখানো হয়নি।'
            : 'This connected resource is not yet supplied by the authorized backend contract. Empty counts and local browser demo records are not substituted.'
        }
      />
    </div>
  );
};
