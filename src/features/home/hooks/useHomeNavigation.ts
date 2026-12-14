import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../../../shared/AppContext';
import { PUBLIC_PREVIEW } from '../../../shared/previewMode';
import {
  evaluateRecordLookup,
  sanitizeReferenceQuery,
  type LookupOutcome,
  type RecordLookupContext,
} from '../../../shared/recordLookup';
import type { HomeAction } from '../model/home.types';
import { resolveHomeActionTarget } from '../model/routeContract';
import { getRecordVerificationServiceStatus } from '../services/recordVerificationService';

export { evaluateRecordLookup, sanitizeReferenceQuery, type LookupOutcome, type RecordLookupContext };

export type OtherTaxDialogStep = 'access' | 'chooser';

export function resolveOtherTaxDialogStep(params: {
  contractParam: string | null;
  accessParam: string | null;
  isAuthenticated: boolean;
  isPreview: boolean;
}): OtherTaxDialogStep | null {
  if (params.contractParam !== 'other_tax') return null;
  if (params.isAuthenticated || params.isPreview || params.accessParam === 'walkin') {
    return 'chooser';
  }
  return 'access';
}

export function useHomeNavigation(isBackgroundBackdrop = false) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { isAuthenticated, language, setLanguage, transactions } = useApp();

  const [helpOpen, setHelpOpen] = useState(false);
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [verifyIntent, setVerifyIntent] = useState<'certificates' | 'status'>('status');
  const [lookupOutcome, setLookupOutcome] = useState<LookupOutcome | null>(null);
  const helpTriggerRef = useRef<HTMLElement | null>(null);

  const otherTaxStep = isBackgroundBackdrop
    ? null
    : resolveOtherTaxDialogStep({
        contractParam: searchParams.get('contract'),
        accessParam: searchParams.get('access'),
        isAuthenticated,
        isPreview: PUBLIC_PREVIEW,
      });

  useEffect(() => {
    if (isBackgroundBackdrop) return;
    const state = (location.state ?? null) as { reopenOtherTax?: boolean } | null;
    if (state?.reopenOtherTax) {
      const target = isAuthenticated || PUBLIC_PREVIEW ? '/?contract=other_tax' : '/?contract=other_tax&access=walkin';
      navigate(target, { replace: true, state: null });
    }
  }, [isAuthenticated, isBackgroundBackdrop, location.state, navigate]);

  const toggleLanguage = useCallback(() => setLanguage(language === 'en' ? 'bn' : 'en'), [language, setLanguage]);
  const openOtherTax = useCallback(() => navigate('/?contract=other_tax'), [navigate]);
  const closeOtherTax = useCallback(() => navigate('/'), [navigate]);
  const continueOtherTaxWalkIn = useCallback(() => navigate('/?contract=other_tax&access=walkin'), [navigate]);
  const continueOtherTaxAuthenticated = useCallback(() => navigate('/?contract=other_tax', { replace: true }), [navigate]);
  const backToOtherTaxAccess = useCallback(() => navigate('/?contract=other_tax'), [navigate]);

  const handleAction = useCallback(
    (action: HomeAction) => {
      const target = resolveHomeActionTarget(action, isAuthenticated);
      switch (target.kind) {
        case 'navigate': {
          const isModalLaunch =
            target.path.startsWith('/login') ||
            target.path.startsWith('/all-taxes') ||
            target.path.startsWith('/travel-tax') ||
            target.path.startsWith('/gift-tax');
          navigate(target.path, isModalLaunch ? { state: { returnPath: '/' } } : undefined);
          if (target.scrollTop && typeof window !== 'undefined') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
          break;
        }
        case 'dialog':
          if (target.dialog === 'other') {
            openOtherTax();
          } else if (target.dialog === 'verify') {
            setVerifyIntent(action === 'certificates' ? 'certificates' : 'status');
            setVerifyOpen(true);
          } else {
            const active = typeof document !== 'undefined' && document.activeElement instanceof HTMLElement ? document.activeElement : null;
            helpTriggerRef.current = (active?.closest('.relative')?.querySelector('[data-testid="home2-help-trigger"]') as HTMLElement | null)
              || (document.querySelector('[data-testid="home2-help-trigger"]') as HTMLElement | null)
              || active;
            setHelpOpen(true);
          }
          break;
        case 'external':
          break;
      }
    },
    [isAuthenticated, navigate, openOtherTax]
  );

  const handleSearch = useCallback(
    (reference: string) => {
      const verificationStatus = getRecordVerificationServiceStatus();
      const outcome = evaluateRecordLookup(reference, transactions, {
        isPreviewMode: PUBLIC_PREVIEW,
        serviceAvailable: verificationStatus.available,
        signedIn: isAuthenticated,
      });
      if (outcome) setLookupOutcome(outcome);
    },
    [isAuthenticated, transactions]
  );

  const sliderPaused = otherTaxStep !== null || helpOpen || verifyOpen || lookupOutcome !== null;

  return {
    language,
    signedIn: isAuthenticated,
    toggleLanguage,
    handleAction,
    handleSearch,
    navigate,
    sliderPaused,
    otherTaxStep,
    closeOtherTax,
    continueOtherTaxWalkIn,
    continueOtherTaxAuthenticated,
    backToOtherTaxAccess,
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
