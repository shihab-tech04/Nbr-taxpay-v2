import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { useLoginOtpFlow } from '../../features/account/useLoginOtpFlow';
import { PUBLIC_PREVIEW } from '../../shared/previewMode';
import {
  canReturnToPaymentEntry,
  getPaymentAccessCopy,
  resolveInitialPaymentEntryMode,
  type PaymentEntryMode,
  type PaymentEntryRouteState,
  type PaymentServiceKind,
} from './paymentEntryLogic';

export interface UsePaymentEntryControllerOptions {
  service: PaymentServiceKind;
  isAuthenticated: boolean;
  isStage1: boolean;
  hasValidSeed?: boolean;
  hasSeedError?: boolean;
  hasRecovery?: boolean;
  fromRoundtripSnapshot?: boolean;
  hasSeedLock?: boolean;
  onEnterFlow?: () => void;
  onStartNew?: () => void;
}

export function usePaymentEntryController(options: UsePaymentEntryControllerOptions) {
  const {
    service,
    isAuthenticated,
    isStage1,
    hasValidSeed = false,
    hasSeedError = false,
    hasRecovery = false,
    fromRoundtripSnapshot = false,
    hasSeedLock = false,
    onEnterFlow,
    onStartNew,
  } = options;
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const location = useLocation();
  const routeState = (location.state ?? null) as PaymentEntryRouteState | null;
  const fromOtherTax = Boolean(routeState?.fromOtherTax);

  const [entryMode, setEntryMode] = useState<PaymentEntryMode>(() =>
    resolveInitialPaymentEntryMode({
      service,
      isAuthenticated,
      isPreview: PUBLIC_PREVIEW,
      hasValidSeed,
      hasSeedError,
      hasRecovery,
      fromRoundtripSnapshot,
      walkInConfirmed: Boolean(routeState?.walkInConfirmed),
    })
  );
  const [showDraftList, setShowDraftList] = useState(false);

  const accessFormId = `payment-access-login-form-${service}`;
  const loginFlow = useLoginOtpFlow({
    onAuthSuccess: () => {
      setShowDraftList(false);
      setEntryMode(service === 'all_taxes' ? 'draft_entry' : 'flow');
    },
  });

  const accessCopy = useMemo(() => getPaymentAccessCopy(service, isBn), [isBn, service]);
  const isEntryGateActive = entryMode !== 'flow';
  const canBackToOtherTax =
    !isEntryGateActive && fromOtherTax && isStage1 && !hasSeedLock && !PUBLIC_PREVIEW;
  const canBackToAccessFromChooser = entryMode === 'access' && fromOtherTax;
  const canBackOnAccess =
    entryMode === 'access' && (loginFlow.step === 'otp' || canBackToAccessFromChooser);
  const canBackToEntry =
    !isEntryGateActive &&
    !canBackToOtherTax &&
    canReturnToPaymentEntry({
      service,
      isAuthenticated,
      isPreview: PUBLIC_PREVIEW,
      isStage1,
      hasSeedLock,
    });

  const otherTaxReturnUrl = isAuthenticated || PUBLIC_PREVIEW
    ? '/?contract=other_tax'
    : '/?contract=other_tax&access=walkin';

  const returnToEntry = () => {
    setShowDraftList(false);
    setEntryMode(isAuthenticated && service === 'all_taxes' ? 'draft_entry' : 'access');
  };

  const handleEntryModalBack = (): boolean => {
    if (entryMode === 'access' && loginFlow.step === 'otp') {
      loginFlow.handleBackToCredentials();
      return true;
    }
    if (entryMode === 'draft_entry' && showDraftList) {
      setShowDraftList(false);
      return true;
    }
    if (canBackToOtherTax || canBackToAccessFromChooser) {
      navigate(otherTaxReturnUrl);
      return true;
    }
    if (canBackToEntry) {
      returnToEntry();
      return true;
    }
    return false;
  };

  const backLabel =
    entryMode === 'access' && loginFlow.step === 'otp'
      ? accessCopy.backToCredentialsLabel
      : canBackToOtherTax || canBackToAccessFromChooser
        ? accessCopy.backToOtherTaxLabel
        : canBackToEntry && !isAuthenticated
          ? accessCopy.backToAccessLabel
          : undefined;

  return {
    entryMode,
    isEntryGateActive,
    showDraftList,
    setShowDraftList,
    accessCopy,
    accessFormId,
    loginFlow,
    canBackOnAccess,
    canBackToAccessFromChooser,
    canBackToOtherTax,
    canBackToEntry,
    backLabel,
    continueAsWalkIn: () => {
      loginFlow.handleBackToCredentials();
      setShowDraftList(false);
      setEntryMode('flow');
      onEnterFlow?.();
    },
    startNewFromDraftEntry: () => {
      setShowDraftList(false);
      setEntryMode('flow');
      onStartNew?.();
    },
    enterFlowDirectly: () => {
      setShowDraftList(false);
      setEntryMode('flow');
    },
    returnToEntry,
    handleEntryModalBack,
  };
}
