import type { PaymentDraft, PaymentLineItem, PaymentTransaction } from '../../types/tax';
import { findEligibleAllTaxHead } from '../../shared/allTaxCatalogue';
import { ALLOWED_ASSESSMENT_YEARS, CURRENT_ASSESSMENT_YEAR, validateCombinedLineAddition, type AllTaxDraftItem } from './allTaxLogic';
import { sumAmountsInMinorUnits } from './amountInWords';

export function reconcileItemsWithTaxpayers<T extends { taxpayerTin?: string }>(
  items: readonly T[],
  activeTaxpayers: readonly { tin: string; name: string }[],
  liabilityMode?: 'own' | 'facilitation'
): { validItems: T[]; removedCount: number } {
  const sourceList = liabilityMode === 'own' ? activeTaxpayers.slice(0, 1) : activeTaxpayers;
  const allowedTins = new Set(sourceList.map((tp) => tp.tin.trim()).filter(Boolean));
  if (allowedTins.size === 0) return { validItems: [], removedCount: items.length };
  const validItems: T[] = [];
  let removedCount = 0;
  for (const item of items) {
    const itemTin = (item.taxpayerTin ?? '').trim();
    if (!itemTin || !allowedTins.has(itemTin)) {
      removedCount += 1;
      continue;
    }
    validItems.push(item);
  }
  return { validItems, removedCount };
}

export function stripDraftItemFlags(
  items: readonly AllTaxDraftItem[],
  options?: { clearRemarks?: boolean }
): PaymentLineItem[] {
  const clearRemarks = options?.clearRemarks === true;
  return items.map(({ requiresAyConfirmation: _ignored, ...line }) => {
    if (!clearRemarks) return line;
    const { remarks: _ignoredRemarks, ...withoutRemarks } = line;
    return withoutRemarks;
  });
}

export function validateResumedOrReusedSeed(input: {
  draft?: PaymentDraft;
  reuseTx?: PaymentTransaction;
  activeScope: string;
  isAuthenticated: boolean;
  userTin: string;
}): { items: AllTaxDraftItem[]; warning?: 'owner_mismatch' | 'non_completed' | 'pruned_invalid' } {
  const { draft, reuseTx, activeScope, isAuthenticated, userTin } = input;
  if (reuseTx?.ownerScope && isAuthenticated && reuseTx.ownerScope !== activeScope && reuseTx.claimedByTin !== userTin) {
    return { items: [], warning: 'owner_mismatch' };
  }
  if (reuseTx && reuseTx.status !== 'Completed') {
    return { items: [], warning: 'non_completed' };
  }
  const rawItems = draft?.items ?? reuseTx?.items ?? [];
  const isClonedTx = Boolean(!draft && reuseTx);
  const validItems: AllTaxDraftItem[] = [];
  let pruned = false;
  for (const raw of rawItems) {
    const head = findEligibleAllTaxHead(raw.headId);
    if (!head || !ALLOWED_ASSESSMENT_YEARS.has(raw.assessmentYear) || !Number.isFinite(raw.amount) || raw.amount < 100) {
      pruned = true;
      continue;
    }
    const tpTin = (raw.taxpayerTin ?? (isAuthenticated ? userTin : '')).trim();
    if (!/^\d{12,13}$/.test(tpTin)) {
      pruned = true;
      continue;
    }
    const candidate: AllTaxDraftItem = {
      ...raw,
      headId: head.id,
      headCode: head.code,
      headNameEn: head.nameEn,
      headNameBn: head.nameBn,
      taxpayerTin: tpTin,
      category: head.category,
      remarks: raw.remarks ?? '',
      requiresAyConfirmation: isClonedTx && raw.assessmentYear !== CURRENT_ASSESSMENT_YEAR ? true : undefined,
    };
    if (!validateCombinedLineAddition(validItems, candidate, tpTin).ok) {
      pruned = true;
      continue;
    }
    validItems.push(candidate);
  }
  return { items: validItems, warning: pruned ? 'pruned_invalid' : undefined };
}

export function resolveAllTaxPayerAndRecipients(params: {
  isAuthenticated: boolean;
  userTin: string;
  userName: string;
  selectedTaxpayers: readonly { tin: string; name: string }[];
  items: readonly PaymentLineItem[];
  payerNameOverride?: string;
  confirmedGuestPayer?: { tin: string; name: string } | null;
  legacyBeneficiaryTin?: string;
  legacyBeneficiaryName?: string;
}) {
  const confirmedGuest = !params.isAuthenticated ? params.confirmedGuestPayer : null;
  const payerTin = params.isAuthenticated
    ? params.userTin
    : (confirmedGuest?.tin || params.selectedTaxpayers[0]?.tin || params.items[0]?.taxpayerTin || '');
  const overrideName = params.payerNameOverride?.trim();
  const payerName = params.isAuthenticated
    ? params.userName
    : (confirmedGuest?.name || overrideName || params.selectedTaxpayers[0]?.name || params.items[0]?.taxpayerName || 'Walk-In Taxpayer');
  const recipientMap = new Map<string, string>();
  for (const item of params.items) {
    const tin = item.taxpayerTin?.trim();
    if (tin && tin !== payerTin) recipientMap.set(tin, item.taxpayerName?.trim() || tin);
  }
  if (recipientMap.size === 0) {
    for (const tp of params.selectedTaxpayers) {
      if (tp.tin.trim() && tp.tin.trim() !== payerTin) recipientMap.set(tp.tin.trim(), tp.name.trim() || tp.tin.trim());
    }
  }
  const recipients = [...recipientMap.entries()].map(([tin, name]) => ({ tin, name }));
  const beneficiaryTin = recipients.length > 0 ? recipients.map((r) => r.tin).join(', ') : (params.legacyBeneficiaryTin?.trim() || undefined);
  const beneficiaryName = recipients.length > 0 ? recipients.map((r) => r.name).join(', ') : (params.legacyBeneficiaryName?.trim() || undefined);
  return { payerTin, payerName, recipients, beneficiaryTin, beneficiaryName };
}

export function calculateItemsTotal(items: readonly PaymentLineItem[]): number {
  return sumAmountsInMinorUnits(items.map((item) => item.amount));
}
