import { useCallback, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { isOtherTaxEntry, OTHER_TAX_ENTRY, paymentLoginPath } from '../../../shared/paymentEntryRoutes';
import { useApp } from '../../../shared/AppContext';
import { PUBLIC_PREVIEW } from '../../../shared/previewMode';
import type { PaymentTransaction } from '../../../types/tax';
import type { HomeAction } from '../model/home.types';
import { resolveHomeActionTarget } from '../model/routeContract';
import { getRecordVerificationServiceStatus } from '../services/recordVerificationService';

export type LookupOutcome =
  | { kind: 'too_short'; reference: string }
  | { kind: 'invalid'; reference: string }
  | { kind: 'service_unavailable'; reference: string }
  | { kind: 'unauthorized'; reference: string }
  | { kind: 'matched_sample'; reference: string; transaction: PaymentTransaction }
  | { kind: 'not_found'; reference: string };

export interface RecordLookupContext {
  isPreviewMode: boolean;
  serviceAvailable: boolean;
  signedIn: boolean;
}

const VALID_REFERENCE_PATTERN = /^[A-Za-z0-9\-/_.]+$/;

export function sanitizeReferenceQuery(value: string): string {
  return value.trim();
}

export function evaluateRecordLookup(
  rawReference: string,
  transactions: PaymentTransaction[],
  context: RecordLookupContext
): LookupOutcome | null {
  const reference = sanitizeReferenceQuery(rawReference);
  if (!reference) return null;
  if (reference.length < 6) {
    return { kind: 'too_short', reference };
  }
  if (!VALID_REFERENCE_PATTERN.test(reference)) {
    return { kind: 'invalid', reference };
  }
  if (context.isPreviewMode || !context.serviceAvailable) {
    return { kind: 'service_unavailable', reference };
  }
  if (!context.signedIn) {
    return { kind: 'unauthorized', reference };
  }
  const needle = reference.toUpperCase();
  const matched = transactions.find(
    (tx) =>
      tx.transactionRef.toUpperCase() === needle ||
      tx.challanNumber.toUpperCase() === needle ||
      tx.bankRef.toUpperCase() === needle
  );
  if (matched) {
    return { kind: 'matched_sample', reference, transaction: matched };
  }
  return { kind: 'not_found', reference };
}

export function useHomeNavigation() {
  const navigate = useNavigate();
  const location = useLocation();
  const routedOtherTax = isOtherTaxEntry(location.pathname, location.search);
  const { isAuthenticated, language, setLanguage, transactions } = useApp();

  const [localOtherTaxOpen, setOtherTaxOpen] = useState(false);
  const otherTaxOpen = localOtherTaxOpen || routedOtherTax;
  const closeOtherTax = () => {
    setOtherTaxOpen(false);
    if (routedOtherTax) navigate('/', { replace: true });
  };
  const backOtherTax = () => {
    if (routedOtherTax && !isAuthenticated && !PUBLIC_PREVIEW) {
      navigate(paymentLoginPath(OTHER_TAX_ENTRY), { replace: true });
    } else closeOtherTax();
  };
  const chooseOtherTax = (path: string) => {
    setOtherTaxOpen(false);
    navigate(path, { replace: routedOtherTax });
  };
  const [helpOpen, setHelpOpen] = useState(false);
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [verifyIntent, setVerifyIntent] = useState<'certificates' | 'status'>('status');
  const [lookupOutcome, setLookupOutcome] = useState<LookupOutcome | null>(null);
  const helpTriggerRef = useRef<HTMLElement | null>(null);

  const toggleLanguage = useCallback(() => {
    setLanguage(language === 'en' ? 'bn' : 'en');
  }, [language, setLanguage]);

  const handleAction = useCallback(
    (action: HomeAction) => {
      const target = resolveHomeActionTarget(action, isAuthenticated, PUBLIC_PREVIEW);
      switch (target.kind) {
        case 'navigate':
          navigate(target.path);
          if (target.scrollTop && typeof window !== 'undefined') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
          break;
        case 'dialog':
          if (target.dialog === 'other') {
            setOtherTaxOpen(true);
          } else if (target.dialog === 'verify') {
            setVerifyIntent(action === 'certificates' ? 'certificates' : 'status');
            setVerifyOpen(true);
          } else {
            const active = typeof document !== 'undefined' && document.activeElement instanceof HTMLElement ? document.activeElement : null;
            const triggerEl = (active?.closest('.relative')?.querySelector('[data-testid="home2-help-trigger"]') as HTMLElement | null)
              || (document.querySelector('[data-testid="home2-help-trigger"]') as HTMLElement | null)
              || active;
            helpTriggerRef.current = triggerEl;
            setHelpOpen(true);
          }
          break;
        case 'external':
          break;
      }
    },
    [isAuthenticated, navigate]
  );

  const handleSearch = useCallback(
    (reference: string) => {
      const verificationStatus = getRecordVerificationServiceStatus();
      const outcome = evaluateRecordLookup(reference, transactions, {
        isPreviewMode: PUBLIC_PREVIEW,
        serviceAvailable: verificationStatus.available,
        signedIn: isAuthenticated,
      });
      if (outcome) {
        setLookupOutcome(outcome);
      }
    },
    [isAuthenticated, transactions]
  );

  const sliderPaused = otherTaxOpen || helpOpen || verifyOpen || lookupOutcome !== null;

  return {
    language,
    signedIn: isAuthenticated,
    toggleLanguage,
    handleAction,
    handleSearch,
    navigate,
    sliderPaused,
    otherTaxOpen,
    closeOtherTax,
    backOtherTax,
    chooseOtherTax,
    helpOpen,
    setHelpOpen,
    helpTriggerRef,
    verifyOpen,
    setVerifyOpen,
    verifyIntent,
    lookupOutcome,
    setLookupOutcome,
  };
}
