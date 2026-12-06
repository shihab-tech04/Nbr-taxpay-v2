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
          {isBn ? `আপনার ${label} লোড হচ্ছে…` : `Loading your ${label}…`}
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
          title={isBn ? `আপনার ${label} লোড করা যায়নি` : `Unable to load ${label}`}
          description={
            errorReason?.trim() ||
            (isBn
              ? 'সার্ভার থেকে তথ্য লোড করা যায়নি। অনুগ্রহ করে একটু পর আবার চেষ্টা করুন।'
              : 'We could not load your records right now. Please try again in a moment.')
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
          title={isBn ? 'আবার লগইন প্রয়োজন' : 'Login required'}
          description={
            isBn
              ? `আপনার সেশনের মেয়াদ শেষ হয়েছে। ${label} দেখতে আবার লগইন করুন।`
              : `Your session has expired. Please Login again to view your ${label}.`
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
              ? `এই অ্যাকাউন্টের সাথে এখনো কোনো করদাতা প্রোফাইল যুক্ত নেই। ${label} দেখতে আপনার করদাতা প্রোফাইল যাচাই করুন বা সহায়তায় যোগাযোগ করুন।`
              : `No taxpayer profile is linked to this account yet. Verify your taxpayer profile or contact support to view ${label}.`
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
        title={isBn ? `${label} এখনো উপলব্ধ নয়` : `${label.charAt(0).toUpperCase()}${label.slice(1)} currently unavailable`}
        description={
          isBn
            ? 'এই সেবাটি বর্তমানে উপলব্ধ নয়। অনুগ্রহ করে পরে আবার চেষ্টা করুন।'
            : 'This service is not available right now. Please check back later.'
        }
      />
    </div>
  );
};
