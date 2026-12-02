import React, { useState, type RefObject } from 'react';
import { ReceiptModal } from '../../../components/ReceiptModal';
import type { PaymentTransaction } from '../../../types/tax';
import type { LookupOutcome } from '../hooks/useHomeNavigation';
import type { HomeCopy, HomeLang } from '../model/home.types';
import { HelpChatDialog } from './dialogs/HelpChatDialog';
import { OtherTaxDialog } from './dialogs/OtherTaxDialog';
import { RecordLookupDialog } from './dialogs/RecordLookupDialog';
import { VerifyRecordDialog } from './dialogs/VerifyRecordDialog';

export function HomeDialogs({
  c,
  language,
  otherTaxOpen,
  onCloseOtherTax,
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
  otherTaxOpen: boolean;
  onCloseOtherTax: () => void;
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

  return (
    <>
      <OtherTaxDialog
        open={otherTaxOpen}
        onClose={onCloseOtherTax}
        c={c}
        onNavigate={(path) => onNavigate(path, { fromOtherTax: true })}
      />

      <HelpChatDialog
        open={helpOpen}
        onClose={onCloseHelp}
        c={c}
        language={language}
        onNavigate={onNavigate}
        triggerRef={helpTriggerRef}
      />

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
