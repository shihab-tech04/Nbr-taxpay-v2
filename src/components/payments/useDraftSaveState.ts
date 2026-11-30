import { useState } from 'react';
import type { DomainStateContextValue } from '../../shared/domainContextTypes';
import type { SaveDraftResult } from '../../shared/draftConflictLogic';
import type { PaymentDraft } from '../../types/tax';

export function useDraftSaveState(initialDraftId?: string, initialRevision?: number) {
  const [activeDraftId, setActiveDraftId] = useState<string | undefined>(initialDraftId);
  const [activeDraftRevision, setActiveDraftRevision] = useState<number | undefined>(initialRevision);
  const [draftConflict, setDraftConflict] = useState<PaymentDraft | null>(null);

  const resetDraftState = () => {
    setActiveDraftId(undefined);
    setActiveDraftRevision(undefined);
    setDraftConflict(null);
  };

  const bindDraft = (draft: PaymentDraft) => {
    setActiveDraftId(draft.id);
    setActiveDraftRevision(draft.revision ?? 1);
    setDraftConflict(null);
  };

  const runSaveDraft = (
    saveDraft: DomainStateContextValue['saveDraft'],
    payload: Omit<PaymentDraft, 'id' | 'updatedAt'>,
    forceOverwrite = false
  ): SaveDraftResult => {
    const res = saveDraft(payload, activeDraftId, { expectedRevision: activeDraftRevision, forceOverwrite });
    if (res.conflict && res.latestDraft) {
      setDraftConflict(res.latestDraft);
    } else if (res.ok && res.saved) {
      setDraftConflict(null);
      setActiveDraftId(res.saved.id);
      setActiveDraftRevision(res.saved.revision ?? 1);
    }
    return res;
  };

  return {
    activeDraftId,
    activeDraftRevision,
    draftConflict,
    dismissDraftConflict: () => setDraftConflict(null),
    resetDraftState,
    bindDraft,
    runSaveDraft,
  };
}
