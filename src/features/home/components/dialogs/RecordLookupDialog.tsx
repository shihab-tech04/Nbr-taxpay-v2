import React from 'react';
import { Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AppButton } from '../../../../design-system/buttons';
import type { PaymentTransaction } from '../../../../types/tax';
import type { LookupOutcome } from '../../hooks/useHomeNavigation';
import type { HomeCopy } from '../../model/home.types';
import { HomeDialogShell } from './HomeDialogShell';
import { LookupOutcomeView } from './LookupOutcomeView';

export function RecordLookupDialog({
  lookupOutcome,
  onClose,
  c,
  onNavigate,
  onSelectReceipt,
  disablePortal = false,
}: {
  lookupOutcome: LookupOutcome | null;
  onClose: () => void;
  c: HomeCopy;
  onNavigate: (path: string) => void;
  onSelectReceipt: (tx: PaymentTransaction) => void;
  disablePortal?: boolean;
}) {
  const { i18n } = useTranslation();
  const isBn = i18n?.language === 'bn';
  return (
    <HomeDialogShell
      open={lookupOutcome !== null}
      onClose={onClose}
      titleId="home2-lookup-dialog-title"
      title={
        <>
          <Search className="size-5 text-[#1c3d70]" aria-hidden="true" />
          <span>{c.dialogs.lookupTitle}</span>
        </>
      }
      closeLabel={c.dialogs.lookupClose}
      disablePortal={disablePortal}
    >
      {lookupOutcome && (
        <LookupOutcomeView
          outcome={lookupOutcome}
          c={c}
          isBn={isBn}
          onSelectReceipt={(tx) => {
            onClose();
            onSelectReceipt(tx);
          }}
        />
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        <AppButton
          actionType="secondary"
          palette="home"
          surface="soft"
          size="small"
          onClick={() => {
            onClose();
            onNavigate('/login?returnTo=/history');
          }}
        >
          {c.dialogs.goToLogin}
        </AppButton>
        <AppButton
          actionType="secondary"
          palette="home"
          surface="outlined"
          size="small"
          onClick={() => {
            onClose();
            onNavigate('/history');
          }}
        >
          {c.dialogs.viewHistory}
        </AppButton>
      </div>
    </HomeDialogShell>
  );
}
