import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Beneficiary, BeneficiaryList, CorrectionRequest, PaymentDraft, PaymentTransaction, SupportTicket, UnsolicitedPaymentReport, UnverifiedCorrectionInquiry } from '../types/tax';
import type { DomainStateContextValue } from './domainContextTypes';
import { createExperimentalBeneficiary, createExperimentalSupportTicket, createExperimentalUnverifiedInquiry } from './mockLedgerAdapter';
import { resolveAccountStorageScope } from './accountSession';
import { isRestrictedOperationAllowed } from './previewPolicy';
import { getDomainStorageRevision, hasCorruptScopedDomainStorage, readScopedDomainData, subscribeScopedDomainSync, writeScopedDomainData, writeScopedDomainDataStrict, type ScopedDomainData } from './scopedDomainStorage';
import { claimWalkInTransactionWithResult, type WalkInClaimResult } from './walkInClaim';
import { markAllScopedNotificationsRead, markScopedNotificationRead, reconcileScopedNotifications, toggleScopedNotificationRead } from './domainNotifications';
import { persistIdempotentTransaction } from './domainIdempotency';
import { reconcileScopedWithDisconnectedRepo } from './disconnectedSyncRecovery';
import { appendVerifiedCorrectionSafely, bulkDeleteBeneficiariesInDomain, bulkMoveBeneficiariesInDomain, createListInDomain, deleteListFromDomain, renameListInDomain, saveDraftInDomain, type SaveDraftOptions, type SaveDraftResult } from './domainMutations';
import { getReceivedPaymentsForTin } from './receivedPaymentsLogic';
import { appendUnsolicitedReportSafely } from './unsolicitedReportsLogic';
import { notifyDashboardRefresh } from './v1Backend/useV1DashboardRead';
import { useSession } from './SessionContext';

export type { DomainStateContextValue };
const DomainStateContext = createContext<DomainStateContextValue | undefined>(undefined);
interface ScopedStateSlice { scope: string; data: ScopedDomainData; corruptStorage: boolean; storageRevision: number }

export const DomainStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated } = useSession();
  const activeScope = resolveAccountStorageScope(isAuthenticated, user.tin);
  const [slice, setSlice] = useState<ScopedStateSlice>(() => ({ scope: activeScope, data: readScopedDomainData(activeScope), corruptStorage: hasCorruptScopedDomainStorage(activeScope), storageRevision: getDomainStorageRevision() }));
  const sliceRef = useRef(slice); sliceRef.current = slice;
  const inFlightTxRef = useRef<Map<string, PaymentTransaction>>(new Map());
  useEffect(() => { try { reconcileScopedWithDisconnectedRepo(activeScope, isAuthenticated); } catch { /* surfaced strictly on submit */ } }, [activeScope, isAuthenticated]);
  useEffect(() => subscribeScopedDomainSync(activeScope, (data, corruptStorage) => { const next = { scope: activeScope, data, corruptStorage, storageRevision: getDomainStorageRevision() }; sliceRef.current = next; setSlice(next); }), [activeScope]);
  const currentData = useMemo(() => (slice.scope === activeScope ? slice.data : readScopedDomainData(activeScope)), [activeScope, slice]);
  const notificationsError = useMemo(() => (slice.scope === activeScope ? slice.corruptStorage : hasCorruptScopedDomainStorage(activeScope)), [activeScope, slice]);

  const updateScoped = useCallback((updater: (current: ScopedDomainData) => ScopedDomainData) => {
    const base = sliceRef.current.scope === activeScope ? sliceRef.current.data : readScopedDomainData(activeScope);
    const data = updater(base);
    writeScopedDomainData(activeScope, data);
    const nextSlice = { scope: activeScope, data, corruptStorage: false, storageRevision: getDomainStorageRevision() };
    sliceRef.current = nextSlice;
    setSlice(nextSlice);
  }, [activeScope]);

  const retryLoadNotifications = useCallback(() => {
    const recovered = readScopedDomainData(activeScope);
    if (hasCorruptScopedDomainStorage(activeScope)) writeScopedDomainData(activeScope, recovered);
    const nextSlice = { scope: activeScope, data: recovered, corruptStorage: false, storageRevision: getDomainStorageRevision() };
    sliceRef.current = nextSlice;
    setSlice(nextSlice);
  }, [activeScope]);

  const createBeneficiaryList = useCallback((name: string): BeneficiaryList | null => {
    if (!isAuthenticated || !isRestrictedOperationAllowed('beneficiary_write')) return null;
    const latest = sliceRef.current.scope === activeScope ? sliceRef.current.data : currentData;
    const precheck = createListInDomain(latest, name);
    if (!precheck.created) return null;
    let saved: BeneficiaryList | null = precheck.created;
    updateScoped((curr) => { const res = createListInDomain(curr, name, precheck.created!); saved = res.created; return res.next; });
    return saved;
  }, [activeScope, currentData, isAuthenticated, updateScoped]);

  const renameBeneficiaryList = useCallback((listId: string, name: string) => {
    if (!isAuthenticated || !isRestrictedOperationAllowed('beneficiary_write')) return;
    updateScoped((curr) => renameListInDomain(curr, listId, name).next);
  }, [isAuthenticated, updateScoped]);

  const deleteBeneficiaryList = useCallback((listId: string, transferToListId?: string): boolean => {
    if (!isAuthenticated || !isRestrictedOperationAllowed('beneficiary_write')) return false;
    let deleted = false;
    updateScoped((curr) => { const res = deleteListFromDomain(curr, listId, transferToListId); deleted = res.deleted; return res.next; });
    return deleted;
  }, [isAuthenticated, updateScoped]);

  const addBeneficiary = useCallback((b: Omit<Beneficiary, 'id' | 'createdAt'>) => {
    if (isRestrictedOperationAllowed('beneficiary_write')) updateScoped((curr) => ({ ...curr, beneficiaries: [createExperimentalBeneficiary(b), ...curr.beneficiaries] }));
  }, [updateScoped]);

  const updateBeneficiary = useCallback((id: string, patch: Partial<Omit<Beneficiary, 'id' | 'createdAt'>>) => {
    if (isRestrictedOperationAllowed('beneficiary_write')) updateScoped((curr) => ({ ...curr, beneficiaries: curr.beneficiaries.map((item) => (item.id === id ? { ...item, ...patch } : item)) }));
  }, [updateScoped]);

  const deleteBeneficiary = useCallback((id: string) => {
    if (isRestrictedOperationAllowed('beneficiary_write')) updateScoped((curr) => ({ ...curr, beneficiaries: curr.beneficiaries.filter((item) => item.id !== id) }));
  }, [updateScoped]);

  const bulkMoveBeneficiaries = useCallback((ids: string[], targetListId?: string): number => {
    if (!isAuthenticated || !isRestrictedOperationAllowed('beneficiary_write')) return 0;
    let count = 0;
    updateScoped((curr) => { const res = bulkMoveBeneficiariesInDomain(curr, ids, targetListId); count = res.movedCount; return res.next; });
    return count;
  }, [isAuthenticated, updateScoped]);

  const bulkDeleteBeneficiaries = useCallback((ids: string[]): number => {
    if (!isAuthenticated || !isRestrictedOperationAllowed('beneficiary_write')) return 0;
    let count = 0;
    updateScoped((curr) => { const res = bulkDeleteBeneficiariesInDomain(curr, ids); count = res.removedCount; return res.next; });
    return count;
  }, [isAuthenticated, updateScoped]);

  const addTransaction = useCallback((txData: Omit<PaymentTransaction, 'id' | 'createdAt' | 'transactionRef' | 'challanNumber' | 'bankRef'>): PaymentTransaction => {
    if (!isRestrictedOperationAllowed('payment_submit')) throw new Error('Payment submission is disabled in public preview.');
    const baseData = sliceRef.current.scope === activeScope ? sliceRef.current.data : readScopedDomainData(activeScope);
    const { tx, nextData } = persistIdempotentTransaction({ txData, activeScope, isAuthenticated, currentData: baseData, inFlightMap: inFlightTxRef.current });
    if (nextData) { sliceRef.current = { scope: activeScope, data: nextData, corruptStorage: false, storageRevision: getDomainStorageRevision() }; setSlice(sliceRef.current); notifyDashboardRefresh(); }
    return tx;
  }, [activeScope, isAuthenticated]);

  const claimWalkInTransactionDetailed = useCallback((txOrRef: PaymentTransaction | string, targetTin: string): WalkInClaimResult => {
    if (!isRestrictedOperationAllowed('payment_submit')) return { ok: false, reason: 'invalid_account' };
    const res = claimWalkInTransactionWithResult(txOrRef, targetTin);
    if (res.ok && activeScope === `acct_${targetTin}`) { const nextSlice = { scope: activeScope, data: readScopedDomainData(activeScope), corruptStorage: false, storageRevision: getDomainStorageRevision() }; sliceRef.current = nextSlice; setSlice(nextSlice); notifyDashboardRefresh(); }
    return res;
  }, [activeScope]);

  const claimWalkInTransaction = useCallback((tx: PaymentTransaction, targetTin: string): PaymentTransaction | null => {
    const res = claimWalkInTransactionDetailed(tx, targetTin);
    return res.ok ? res.transaction : null;
  }, [claimWalkInTransactionDetailed]);

  const saveDraft = useCallback((draftData: Omit<PaymentDraft, 'id' | 'updatedAt'>, existingDraftId?: string, options?: SaveDraftOptions): SaveDraftResult => {
    if (!isRestrictedOperationAllowed('draft_write') || !isAuthenticated || draftData.category === 'gift_tax') return { ok: false, saved: null, conflict: false };
    const latestFromStorage = readScopedDomainData(activeScope);
    const currBase = existingDraftId ? latestFromStorage : (sliceRef.current.scope === activeScope ? sliceRef.current.data : latestFromStorage);
    const res = saveDraftInDomain(currBase, draftData, activeScope, existingDraftId, options);
    if (!res.conflict && res.saved) {
      writeScopedDomainData(activeScope, res.next);
      const nextSlice = { scope: activeScope, data: res.next, corruptStorage: false, storageRevision: getDomainStorageRevision() };
      sliceRef.current = nextSlice;
      setSlice(nextSlice);
    } else if (res.conflict && res.latestDraft) {
      const synced = { scope: activeScope, data: latestFromStorage, corruptStorage: false, storageRevision: getDomainStorageRevision() };
      sliceRef.current = synced;
      setSlice(synced);
    }
    return { ok: res.ok, saved: res.saved, conflict: res.conflict, latestDraft: res.latestDraft };
  }, [activeScope, isAuthenticated]);

  const deleteDraft = useCallback((id: string) => {
    if (!isRestrictedOperationAllowed('draft_write')) return;
    const base = sliceRef.current.scope === activeScope ? sliceRef.current.data : readScopedDomainData(activeScope);
    const nextData = { ...base, drafts: base.drafts.filter((item) => item.id !== id) };
    writeScopedDomainDataStrict(activeScope, nextData);
    const nextSlice = { scope: activeScope, data: nextData, corruptStorage: false, storageRevision: getDomainStorageRevision() };
    sliceRef.current = nextSlice;
    setSlice(nextSlice);
  }, [activeScope]);

  const addCorrection = useCallback((cData: Omit<CorrectionRequest, 'id' | 'createdAt' | 'status'>): CorrectionRequest | null => {
    if (!isRestrictedOperationAllowed('correction_write') || !isAuthenticated) return null;
    const created = appendVerifiedCorrectionSafely(currentData, cData, activeScope, isAuthenticated).created;
    if (!created) return null;
    updateScoped((curr) => appendVerifiedCorrectionSafely(curr, cData, activeScope, isAuthenticated, created).next);
    return created;
  }, [activeScope, currentData, isAuthenticated, updateScoped]);

  const addUnverifiedInquiry = useCallback((inqData: Omit<UnverifiedCorrectionInquiry, 'id' | 'ticketNumber' | 'createdAt' | 'status' | 'ownerScope'>): UnverifiedCorrectionInquiry | null => {
    if (!isRestrictedOperationAllowed('correction_write')) return null;
    const created = createExperimentalUnverifiedInquiry({ ...inqData, ownerScope: activeScope });
    updateScoped((curr) => ({ ...curr, unverifiedInquiries: [created, ...(curr.unverifiedInquiries ?? [])] }));
    return created;
  }, [activeScope, updateScoped]);

  const addSupportTicket = useCallback((sData: Omit<SupportTicket, 'id' | 'createdAt' | 'status'>) => {
    if (isRestrictedOperationAllowed('support_ticket_write')) updateScoped((curr) => ({ ...curr, supportTickets: [createExperimentalSupportTicket(sData), ...curr.supportTickets] }));
  }, [updateScoped]);

  const receivedPayments = useMemo(() => { void slice.storageRevision; void currentData.transactions; return isAuthenticated && user.tin ? getReceivedPaymentsForTin(user.tin, user.name) : []; }, [currentData.transactions, isAuthenticated, slice.storageRevision, user.name, user.tin]);

  const reportUnsolicitedPayment = useCallback((input: { originalTransactionRef: string; reason: UnsolicitedPaymentReport['reason']; details: string }): UnsolicitedPaymentReport | null => {
    if (!isAuthenticated || !user.tin || !isRestrictedOperationAllowed('correction_write')) return null;
    const check = appendUnsolicitedReportSafely(currentData, receivedPayments, input, activeScope, isAuthenticated, user.tin);
    if (!check.created) return null;
    updateScoped((curr) => appendUnsolicitedReportSafely(curr, receivedPayments, input, activeScope, isAuthenticated, user.tin, check.created!).next);
    return check.created;
  }, [activeScope, currentData, isAuthenticated, receivedPayments, updateScoped, user.tin]);

  const markNotificationRead = useCallback((id: string) => { if (isAuthenticated && user.tin) updateScoped((curr) => markScopedNotificationRead(activeScope, curr, user.tin, user.name, id, new Date().toISOString())); }, [activeScope, isAuthenticated, updateScoped, user.name, user.tin]);
  const toggleNotificationRead = useCallback((id: string) => { if (isAuthenticated && user.tin) updateScoped((curr) => toggleScopedNotificationRead(activeScope, curr, user.tin, user.name, id, new Date().toISOString())); }, [activeScope, isAuthenticated, updateScoped, user.name, user.tin]);
  const markAllNotificationsRead = useCallback(() => { if (isAuthenticated && user.tin) updateScoped((curr) => markAllScopedNotificationsRead(activeScope, curr, user.tin, user.name, new Date().toISOString())); }, [activeScope, isAuthenticated, updateScoped, user.name, user.tin]);

  const notifications = useMemo(() => { void slice.storageRevision; return isAuthenticated && user.tin ? reconcileScopedNotifications(activeScope, currentData, user.tin, user.name) : []; }, [activeScope, currentData, isAuthenticated, slice.storageRevision, user.name, user.tin]);
  const unreadNotificationCount = useMemo(() => notifications.filter((n) => !n.readAt).length, [notifications]);
  const unsolicitedReports = useMemo(() => (isAuthenticated ? (currentData.unsolicitedReports ?? []).filter((r) => r.recipientScope === activeScope) : []), [activeScope, currentData.unsolicitedReports, isAuthenticated]);
  const accountEvents = useMemo(() => (isAuthenticated ? (currentData.accountEvents ?? []).filter((e) => e.ownerScope === activeScope) : []), [activeScope, currentData.accountEvents, isAuthenticated]);

  const value = useMemo<DomainStateContextValue>(() => ({
    activeScope, beneficiaryLists: currentData.beneficiaryLists, createBeneficiaryList, renameBeneficiaryList, deleteBeneficiaryList,
    beneficiaries: currentData.beneficiaries, addBeneficiary, updateBeneficiary, deleteBeneficiary, bulkMoveBeneficiaries, bulkDeleteBeneficiaries,
    transactions: currentData.transactions, receivedPayments, addTransaction, claimWalkInTransaction, claimWalkInTransactionDetailed,
    drafts: currentData.drafts, saveDraft, deleteDraft, corrections: currentData.corrections, addCorrection,
    unverifiedInquiries: currentData.unverifiedInquiries ?? [], addUnverifiedInquiry, supportTickets: currentData.supportTickets,
    addSupportTicket, unsolicitedReports, reportUnsolicitedPayment, accountEvents, notifications, unreadNotificationCount, notificationsError, retryLoadNotifications, markNotificationRead, toggleNotificationRead, markAllNotificationsRead,
  }), [activeScope, currentData, createBeneficiaryList, renameBeneficiaryList, deleteBeneficiaryList, addBeneficiary, updateBeneficiary, deleteBeneficiary, bulkMoveBeneficiaries, bulkDeleteBeneficiaries, receivedPayments, addTransaction, claimWalkInTransaction, claimWalkInTransactionDetailed, saveDraft, deleteDraft, addCorrection, addUnverifiedInquiry, addSupportTicket, unsolicitedReports, reportUnsolicitedPayment, accountEvents, notifications, unreadNotificationCount, notificationsError, retryLoadNotifications, markNotificationRead, toggleNotificationRead, markAllNotificationsRead]);

  return <DomainStateContext.Provider value={value}>{children}</DomainStateContext.Provider>;
};
// eslint-disable-next-line react-refresh/only-export-components
export const useDomainState = (): DomainStateContextValue => { const ctx = useContext(DomainStateContext); if (!ctx) throw new Error('useDomainState must be used within a DomainStateProvider'); return ctx; };
// eslint-disable-next-line react-refresh/only-export-components
export const useOptionalDomainState = (): DomainStateContextValue | undefined => useContext(DomainStateContext);
