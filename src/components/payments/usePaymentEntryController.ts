import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { PUBLIC_PREVIEW } from '../../shared/previewMode';
import {
  buildPaymentLoginReturnPath,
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

  const accessCopy = useMemo(() => getPaymentAccessCopy(service, isBn), [isBn, service]);
  const isEntryGateActive = entryMode !== 'flow';
  const canBackToAccessFromChooser = entryMode === 'access' && fromOtherTax;
  const canBackToEntry =
    !isEntryGateActive &&
    canReturnToPaymentEntry({
      service,
      isAuthenticated,
      isPreview: PUBLIC_PREVIEW,
      isStage1,
      hasSeedLock,
    });

  const returnToEntry = () => {
    setShowDraftList(false);
    setEntryMode(isAuthenticated && service === 'all_taxes' ? 'draft_entry' : 'access');
  };

  const handleEntryModalBack = (): boolean => {
    if (entryMode === 'draft_entry' && showDraftList) {
      setShowDraftList(false);
      return true;
    }
    if (canBackToAccessFromChooser) {
      navigate('/', { state: { reopenOtherTax: true } });
      return true;
    }
    if (canBackToEntry) {
      returnToEntry();
      return true;
    }
    return false;
  };

  const backLabel = canBackToAccessFromChooser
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
    canBackToAccessFromChooser,
    canBackToEntry,
    backLabel,
    goToLogin: () => navigate(buildPaymentLoginReturnPath({ service, search: location.search })),
    continueAsWalkIn: () => {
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
