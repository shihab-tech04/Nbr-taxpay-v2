import React, { Suspense, lazy, useEffect, useState, type RefObject } from 'react';
import { ReceiptModal } from '../../../components/ReceiptModal';
import { PUBLIC_PREVIEW } from '../../../shared/previewMode';
import type { PaymentTransaction } from '../../../types/tax';
import type { LookupOutcome, OtherTaxDialogStep } from '../hooks/useHomeNavigation';
import type { HomeCopy, HomeLang } from '../model/home.types';
import { OtherTaxAccessDialog } from './dialogs/OtherTaxAccessDialog';
import { OtherTaxDialog } from './dialogs/OtherTaxDialog';
import { RecordLookupDialog } from './dialogs/RecordLookupDialog';
import { VerifyRecordDialog } from './dialogs/VerifyRecordDialog';

const HelpChatDialog = lazy(() =>
  import('./dialogs/HelpChatDialog').then((m) => ({ default: m.HelpChatDialog }))
);

export function HomeDialogs({
  c,
  language,
  signedIn,
  otherTaxStep,
  onCloseOtherTax,
  onWalkInOtherTax,
  onAuthenticatedOtherTax,
  onBackToOtherTaxAccess,
  helpOpen,
  onCloseHelp,
  helpTriggerRef,
  verifyOpen,
  onCloseVerify,
  verifyIntent = 'status',
  lookupOutcome,
  onCloseLookup,
  onNavigate,
}: {
  c: HomeCopy;
  language: HomeLang;
  signedIn: boolean;
  otherTaxStep: OtherTaxDialogStep | null;
  onCloseOtherTax: () => void;
  onWalkInOtherTax: () => void;
  onAuthenticatedOtherTax: () => void;
  onBackToOtherTaxAccess: () => void;
  helpOpen: boolean;
  onCloseHelp: () => void;
  helpTriggerRef?: RefObject<HTMLElement | null>;
  verifyOpen: boolean;
  onCloseVerify: () => void;
  verifyIntent?: 'certificates' | 'status';
  lookupOutcome: LookupOutcome | null;
  onCloseLookup: () => void;
  onNavigate: (path: string, state?: Record<string, unknown>) => void;
}) {
  const [selectedReceipt, setSelectedReceipt] = useState<PaymentTransaction | null>(null);
  const [helpMounted, setHelpMounted] = useState(helpOpen);
  useEffect(() => {
    if (helpOpen) setHelpMounted(true);
  }, [helpOpen]);
  const canBackToAccess = !signedIn && !PUBLIC_PREVIEW;
  const isBn = language === 'bn';

  return (
    <>
      {otherTaxStep === 'access' && (
        <OtherTaxAccessDialog
          open
          onClose={onCloseOtherTax}
          onContinueWalkIn={onWalkInOtherTax}
          onAuthenticated={onAuthenticatedOtherTax}
          c={c}
        />
      )}

      <OtherTaxDialog
        open={otherTaxStep === 'chooser'}
        onClose={onCloseOtherTax}
        onBack={canBackToAccess ? onBackToOtherTaxAccess : onCloseOtherTax}
        backLabel={
          canBackToAccess
            ? (isBn ? 'পেমেন্ট পদ্ধতি নির্বাচন করতে ফিরুন' : 'Back to payment access')
            : (isBn ? 'হোম পেজে ফিরুন' : 'Back to Home')
        }
        c={c}
        onNavigate={(path) =>
          onNavigate(
            path,
            signedIn || PUBLIC_PREVIEW
              ? { fromOtherTax: true }
              : { fromOtherTax: true, walkInConfirmed: true }
          )
        }
      />

      {helpMounted && (
        <Suspense fallback={null}>
          <HelpChatDialog
            open={helpOpen}
            onClose={onCloseHelp}
            c={c}
            language={language}
            onNavigate={onNavigate}
            triggerRef={helpTriggerRef}
          />
        </Suspense>
      )}

      <VerifyRecordDialog
        open={verifyOpen}
        onClose={onCloseVerify}
        verifyIntent={verifyIntent}
        c={c}
        language={language}
        onNavigate={onNavigate}
        onSelectReceipt={setSelectedReceipt}
      />

      <RecordLookupDialog
        lookupOutcome={lookupOutcome}
        onClose={onCloseLookup}
        c={c}
        onNavigate={onNavigate}
        onSelectReceipt={setSelectedReceipt}
      />

      <ReceiptModal
        open={Boolean(selectedReceipt)}
        onClose={() => setSelectedReceipt(null)}
        transaction={selectedReceipt}
      />
    </>
  );
}
