import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { AppPageContainer } from '../../design-system/layout';
import { useApp } from '../../shared/AppContext';
import { isRestrictedOperationAllowed } from '../../shared/previewPolicy';
import type { Beneficiary, PaymentTransaction } from '../../types/tax';
import { hasAllTaxRoundtripSnapshot } from '../../shared/allTaxBeneficiaryRoundtrip';
import {
  formatBeneficiaryDisplayTag, resolveBeneficiaryTagKey, validateBeneficiaryInput,
  type BeneficiaryFormErrors,
} from './beneficiaryLogic';
import { BeneficiariesHeader } from './components/BeneficiariesHeader';
import { BeneficiariesTable } from './components/BeneficiariesTable';
import { BeneficiariesToolbar } from './components/BeneficiariesToolbar';
import { BeneficiaryBulkBar } from './components/BeneficiaryBulkBar';
import { BeneficiaryDialogs } from './components/BeneficiaryDialogs';

export const BeneficiariesView: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const lang = isBn ? 'bn' : 'en';
  const navigate = useNavigate();
  const location = useLocation();
  const {
    activeScope, isAuthenticated, beneficiaryLists, createBeneficiaryList, renameBeneficiaryList,
    deleteBeneficiaryList, beneficiaries, addBeneficiary, updateBeneficiary, deleteBeneficiary,
    bulkMoveBeneficiaries, bulkDeleteBeneficiaries, transactions,
  } = useApp();

  const canReturnToPayment = Boolean((location.state as { fromAllTax?: boolean } | null)?.fromAllTax) || hasAllTaxRoundtripSnapshot(activeScope);
  const openTinParam = useMemo(() => new URLSearchParams(location.search).get('openTin')?.trim() ?? '', [location.search]);

  const [selectedListId, setSelectedListId] = useState('all');
  const [selectedTagKey, setSelectedTagKey] = useState('all');
  const [search, setSearch] = useState(() => openTinParam);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editingTarget, setEditingTarget] = useState<Beneficiary | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [tin, setTin] = useState('');
  const [relationship, setRelationship] = useState<Beneficiary['relationship'] | ''>('');
  const [relationshipNote, setRelationshipNote] = useState('');
  const [listId, setListId] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState<BeneficiaryFormErrors>({});
  const [deleteTarget, setDeleteTarget] = useState<Beneficiary | null>(null);
  const [timelineTarget, setTimelineTarget] = useState<Beneficiary | null>(() => (openTinParam ? beneficiaries.find((b) => b.tin.trim() === openTinParam) ?? null : null));
  const [receiptState, setReceiptState] = useState<{ tx: PaymentTransaction; focusedRecipient?: { tin: string; name?: string; allocatedAmount: number } } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const listNameById = new Map(beneficiaryLists.map((l) => [l.id, l.name.toLowerCase()]));
  const tagOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of beneficiaries) {
      const key = resolveBeneficiaryTagKey(b);
      if (!map.has(key)) map.set(key, formatBeneficiaryDisplayTag(b, t));
    }
    return [...map.entries()].map(([value, label]) => ({ value, label }));
  }, [beneficiaries, t]);

  const normalizedQuery = search.trim().toLowerCase();
  const filteredBeneficiaries = beneficiaries.filter((b) => {
    if (selectedListId !== 'all' && b.listId !== selectedListId) return false;
    if (selectedTagKey !== 'all' && resolveBeneficiaryTagKey(b) !== selectedTagKey) return false;
    if (!normalizedQuery) return true;
    const tag = formatBeneficiaryDisplayTag(b, t).toLowerCase();
    const lName = b.listId ? listNameById.get(b.listId) ?? '' : '';
    return b.name.toLowerCase().includes(normalizedQuery) || b.tin.includes(normalizedQuery) || tag.includes(normalizedQuery) || lName.includes(normalizedQuery);
  });

  const activeSelectedIds = useMemo(() => {
    const validIds = new Set(filteredBeneficiaries.map((b) => b.id));
    return selectedIds.filter((id) => validIds.has(id));
  }, [filteredBeneficiaries, selectedIds]);

  const isDirty = editingTarget
    ? name !== editingTarget.name || tin !== editingTarget.tin || relationship !== editingTarget.relationship || relationshipNote !== (editingTarget.relationshipNote ?? '') || listId !== (editingTarget.listId ?? '') || phone !== (editingTarget.phone ?? '')
    : Boolean(name.trim() || tin.trim() || relationship || phone.trim() || relationshipNote.trim());

  const openCreateModal = () => {
    setEditingTarget(null); setName(''); setTin(''); setRelationship(''); setRelationshipNote('');
    setListId(selectedListId !== 'all' ? selectedListId : beneficiaryLists[0]?.id ?? '');
    setPhone(''); setErrors({}); setModalOpen(true);
  };

  const openEditModal = (b: Beneficiary) => {
    setEditingTarget(b); setName(b.name); setTin(b.tin); setRelationship(b.relationship);
    setRelationshipNote(b.relationshipNote ?? ''); setListId(b.listId ?? ''); setPhone(b.phone ?? ''); setErrors({}); setModalOpen(true);
  };

  const resetAndCloseModal = () => { setModalOpen(false); setEditingTarget(null); setName(''); setTin(''); setRelationship(''); setListId(''); setPhone(''); setRelationshipNote(''); setErrors({}); };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isRestrictedOperationAllowed('beneficiary_write')) return;
    const nextErrors = validateBeneficiaryInput({ name, tin, relationship, relationshipNote, listId, phone }, beneficiaries, editingTarget?.id, lang);
    if (Object.keys(nextErrors).length > 0 || !relationship) { setErrors(nextErrors); return; }
    const payload = {
      name: name.trim(), tin: tin.trim(), relationship,
      relationshipNote: relationship === 'Others' ? relationshipNote.trim() : undefined,
      listId: listId || undefined, phone: phone.trim() || undefined,
    };
    if (editingTarget) {
      updateBeneficiary(editingTarget.id, payload);
      setToastMsg(isBn ? 'বেনিফিশিয়ারি তথ্য হালনাগাদ হয়েছে' : 'Beneficiary updated');
    } else {
      addBeneficiary(payload);
      setToastMsg(isBn ? 'নতুন বেনিফিশিয়ারি যোগ করা হয়েছে' : 'Beneficiary added successfully');
    }
    resetAndCloseModal();
  };

  const embeddedToolbar = (
    <BeneficiariesToolbar
      embedded title={isBn ? 'সংরক্ষিত বেনিফিশিয়ারি তালিকা' : 'Saved beneficiaries'}
      subtitle={isBn ? `${filteredBeneficiaries.length} জন প্রাপক` : `${filteredBeneficiaries.length} beneficiary record(s)`}
      lists={beneficiaryLists} beneficiaries={beneficiaries} selectedListId={selectedListId}
      selectedTagKey={selectedTagKey} tagOptions={tagOptions} search={search}
      onSelectList={(id) => { setSelectedListId(id); setSelectedIds([]); }}
      onCreateList={createBeneficiaryList} onRenameList={renameBeneficiaryList} onDeleteList={deleteBeneficiaryList}
      onSelectTagKey={(tag) => { setSelectedTagKey(tag); setSelectedIds([]); }}
      onChangeSearch={setSearch}
      onResetAll={() => { setSelectedListId('all'); setSelectedTagKey('all'); setSearch(''); setSelectedIds([]); }}
      bulkBar={
        <BeneficiaryBulkBar
          selectedCount={activeSelectedIds.length} lists={beneficiaryLists}
          onClearSelection={() => setSelectedIds([])}
          onConfirmMove={(targetListId) => {
            const moved = bulkMoveBeneficiaries(activeSelectedIds, targetListId);
            setSelectedIds([]); setToastMsg(isBn ? `${moved} জন বেনিফিশিয়ারি স্থানান্তরিত হয়েছে` : `Moved ${moved} beneficiary(ies)`);
          }}
          onConfirmDelete={() => {
            const removed = bulkDeleteBeneficiaries(activeSelectedIds);
            setSelectedIds([]); setToastMsg(isBn ? `${removed} জন বেনিফিশিয়ারি মুছে ফেলা হয়েছে` : `Removed ${removed} beneficiary(ies)`);
          }}
        />
      }
    />
  );

  return (
    <AppPageContainer>
      <BeneficiariesHeader
        canReturnToPayment={canReturnToPayment}
        onReturnToPayment={() => navigate('/all-taxes', { state: { resumeFromBeneficiaries: true } })}
        onOpenCreate={openCreateModal}
      />
      <BeneficiariesTable
        beneficiaries={filteredBeneficiaries} lists={beneficiaryLists} selectedIds={activeSelectedIds} toolbarSlot={embeddedToolbar}
        onToggleSelect={(id, checked) => setSelectedIds((prev) => (checked ? [...new Set([...prev, id])] : prev.filter((x) => x !== id)))}
        onToggleSelectAll={(ids, checked) => setSelectedIds((prev) => (checked ? [...new Set([...prev, ...ids])] : prev.filter((x) => !ids.includes(x))))}
        onMakePayment={(b) => navigate('/all-taxes', { state: { beneficiaryId: b.id } })}
        onViewTimeline={(b) => setTimelineTarget(b)}
        onRequestEdit={(b) => { if (isRestrictedOperationAllowed('beneficiary_write')) openEditModal(b); }}
        onRequestDelete={(b) => { if (isRestrictedOperationAllowed('beneficiary_write')) setDeleteTarget(b); }}
      />
      <BeneficiaryDialogs
        modalOpen={modalOpen} editingTarget={editingTarget} isDirty={isDirty}
        name={name} tin={tin} relationship={relationship} relationshipNote={relationshipNote}
        listId={listId} beneficiaryLists={beneficiaryLists} phone={phone} errors={errors}
        onCloseForm={resetAndCloseModal}
        onRequestDelete={(target) => { resetAndCloseModal(); setDeleteTarget(target); }}
        onChangeName={(v) => { setName(v); if (errors.name) setErrors((p) => ({ ...p, name: undefined })); }}
        onChangeTin={(v) => { setTin(v); if (errors.tin) setErrors((p) => ({ ...p, tin: undefined })); }}
        onChangeRelationship={(nextRel) => { setRelationship(nextRel); if (nextRel !== 'Others') setRelationshipNote(''); setErrors((p) => ({ ...p, relationship: undefined, relationshipNote: undefined })); }}
        onChangeRelationshipNote={(v) => { setRelationshipNote(v); if (errors.relationshipNote) setErrors((p) => ({ ...p, relationshipNote: undefined })); }}
        onChangeListId={setListId}
        onChangePhone={(v) => { setPhone(v); if (errors.phone) setErrors((p) => ({ ...p, phone: undefined })); }}
        onCreateList={createBeneficiaryList}
        onSubmitForm={handleSubmit}
        timelineTarget={timelineTarget} transactions={transactions} activeScope={activeScope}
        onCloseTimeline={() => setTimelineTarget(null)}
        onOpenReceipt={setReceiptState}
        receiptState={receiptState} onCloseReceipt={() => setReceiptState(null)}
        isAuthenticated={isAuthenticated}
        deleteTarget={deleteTarget} onCloseDelete={() => setDeleteTarget(null)}
        onConfirmDelete={() => {
          if (!deleteTarget || !isRestrictedOperationAllowed('beneficiary_write')) return;
          deleteBeneficiary(deleteTarget.id);
          setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
          if (timelineTarget?.id === deleteTarget.id) setTimelineTarget(null);
          setDeleteTarget(null);
          setToastMsg(isBn ? 'বেনিফিশিয়ারি মুছে ফেলা হয়েছে' : 'Beneficiary deleted');
        }}
        toastMsg={toastMsg} onCloseToast={() => setToastMsg(null)}
      />
    </AppPageContainer>
  );
};
