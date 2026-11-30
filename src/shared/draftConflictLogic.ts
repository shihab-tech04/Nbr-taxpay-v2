import type { PaymentDraft } from '../types/tax';
import { buildDraftNotification, prependScopedNotification } from './domainNotifications';
import { createExperimentalDraft } from './mockLedgerAdapter';
import type { ScopedDomainData } from './scopedDomainSeeds';

export interface SaveDraftOptions {
  expectedRevision?: number;
  forceOverwrite?: boolean;
}

export interface SaveDraftResult {
  ok: boolean;
  saved: PaymentDraft | null;
  conflict: boolean;
  missingDraft?: boolean;
  latestDraft?: PaymentDraft;
}

export interface DomainDraftSaveOutcome extends SaveDraftResult {
  next: ScopedDomainData;
}

export function saveDraftWithConcurrency(
  curr: ScopedDomainData,
  draftData: Omit<PaymentDraft, 'id' | 'updatedAt'>,
  activeScope: string,
  existingDraftId?: string,
  options?: SaveDraftOptions
): DomainDraftSaveOutcome {
  if (draftData.category === 'gift_tax') {
    return { next: curr, ok: false, saved: null, conflict: false };
  }
  const existing = existingDraftId ? curr.drafts.find((d) => d.id === existingDraftId) : undefined;
  if (existingDraftId && !existing && !options?.forceOverwrite) {
    return {
      next: curr,
      ok: false,
      saved: null,
      conflict: true,
      missingDraft: true,
    };
  }
  if (existing) {
    const currentRevision = existing.revision ?? 1;
    if (
      !options?.forceOverwrite &&
      options?.expectedRevision !== undefined &&
      options.expectedRevision !== currentRevision
    ) {
      return {
        next: curr,
        ok: false,
        saved: null,
        conflict: true,
        latestDraft: existing,
      };
    }
    const saved: PaymentDraft = {
      ...draftData,
      id: existing.id,
      revision: currentRevision + 1,
      updatedAt: new Date().toISOString().split('T')[0],
    };
    const restDrafts = curr.drafts.filter((d) => d.id !== existing.id);
    return {
      ok: true,
      saved,
      conflict: false,
      next: {
        ...curr,
        drafts: [saved, ...restDrafts],
        notifications:
          activeScope !== 'walkin'
            ? prependScopedNotification(curr.notifications, buildDraftNotification(activeScope, saved))
            : curr.notifications,
      },
    };
  }

  const saved = createExperimentalDraft(draftData);
  return {
    ok: true,
    saved,
    conflict: false,
    next: {
      ...curr,
      drafts: [saved, ...curr.drafts],
      notifications:
        activeScope !== 'walkin'
          ? prependScopedNotification(curr.notifications, buildDraftNotification(activeScope, saved))
          : curr.notifications,
    },
  };
}
