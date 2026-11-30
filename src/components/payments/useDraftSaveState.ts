import { useState } from 'react';
import type { DomainStateContextValue } from '../../shared/domainContextTypes';
import type { SaveDraftResult } from '../../shared/draftConflictLogic';
import type { PaymentDraft } from '../../types/tax';

export function useDraftSaveState(initialDraftId?: string, initialRevision?: number) {
  const [activeDraftId, setActiveDraftId] = useState<string | undefined>(initialDraftId);
  const [activeDraftRevision, setActiveDraftRevision] = useState<number | undefined>(initialRevision);
  const [draftConflict, setDraftConflict] = useState<PaymentDraft | null>(null);
  const [draftDeletedConflict, setDraftDeletedConflict] = useState(false);

  const resetDraftState = () => {
    setActiveDraftId(undefined);
    setActiveDraftRevision(undefined);
    setDraftConflict(null);
    setDraftDeletedConflict(false);
  };

  const bindDraft = (draft: PaymentDraft) => {
    setActiveDraftId(draft.id);
    setActiveDraftRevision(draft.revision ?? 1);
    setDraftConflict(null);
    setDraftDeletedConflict(false);
  };

  const runSaveDraft = (
    saveDraft: DomainStateContextValue['saveDraft'],
    payload: Omit<PaymentDraft, 'id' | 'updatedAt'>,
    forceOverwrite = false
  ): SaveDraftResult => {
    const targetDraftId = forceOverwrite && draftDeletedConflict ? undefined : activeDraftId;
    const res = saveDraft(payload, targetDraftId, { expectedRevision: activeDraftRevision, forceOverwrite });
    if (res.conflict && res.missingDraft) {
      setDraftConflict(null);
      setDraftDeletedConflict(true);
    } else if (res.conflict && res.latestDraft) {
      setDraftDeletedConflict(false);
      setDraftConflict(res.latestDraft);
    } else if (res.ok && res.saved) {
      setDraftConflict(null);
      setDraftDeletedConflict(false);
      setActiveDraftId(res.saved.id);
      setActiveDraftRevision(res.saved.revision ?? 1);
    }
    return res;
  };

  return {
    activeDraftId,
    activeDraftRevision,
    draftConflict,
    draftDeletedConflict,
    dismissDraftConflict: () => {
      setDraftConflict(null);
      setDraftDeletedConflict(false);
    },
    resetDraftState,
    bindDraft,
    runSaveDraft,
  };
}
