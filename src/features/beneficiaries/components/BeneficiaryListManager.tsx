import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Filter, FolderPlus, Pencil, RotateCcw, Trash2 } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { AppAutocomplete } from '../../../design-system/forms';
import { AppDialog } from '../../../design-system/modals';
import { countTrimmedUnicodeChars, MAX_BENEFICIARY_LABEL_CHARS } from '../../../shared/beneficiaryUtils';
import { MAX_BENEFICIARY_LISTS } from '../../../shared/domainMutations';
import type { Beneficiary, BeneficiaryList } from '../../../types/tax';
import { BeneficiaryListActionPanels } from './BeneficiaryListActionPanels';

interface BeneficiaryListManagerProps {
  lists: readonly BeneficiaryList[];
  beneficiaries: readonly Beneficiary[];
  selectedListId: string;
  onSelectList: (listId: string) => void;
  onCreateList: (name: string) => BeneficiaryList | null;
  onRenameList: (listId: string, name: string) => void;
  onDeleteList: (listId: string, transferToListId?: string) => boolean;
}

export const BeneficiaryListManager: React.FC<BeneficiaryListManagerProps> = ({
  lists, beneficiaries, selectedListId, onSelectList, onCreateList, onRenameList, onDeleteList,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const [dialogOpen, setDialogOpen] = useState(false);
  const [subMode, setSubMode] = useState<'select' | 'create' | 'rename' | 'delete'>('select');
  const [listNameInput, setListNameInput] = useState('');
  const [transferToListId, setTransferToListId] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const activeList = lists.find((l) => l.id === selectedListId) ?? null;
  const currentCount = selectedListId === 'all' ? beneficiaries.length : beneficiaries.filter((b) => b.listId === selectedListId).length;
  const membersInActive = activeList ? beneficiaries.filter((b) => b.listId === activeList.id).length : 0;
  const otherLists = activeList ? lists.filter((l) => l.id !== activeList.id) : [];

  const listOptions = [
    { value: 'all', label: `${t('allListsOption')} (${beneficiaries.length})` },
    ...lists.map((l) => ({
      value: l.id,
      label: `${l.name} (${beneficiaries.filter((b) => b.listId === l.id).length})`,
    })),
  ];

  const listLimitReached = lists.length >= MAX_BENEFICIARY_LISTS;
  const clearPanelInputs = () => { setListNameInput(''); setTransferToListId(''); setErrorMsg(''); };
  const closeDialog = () => { setDialogOpen(false); setSubMode('select'); clearPanelInputs(); };

  const handleSaveListName = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = listNameInput.trim();
    if (!clean) { setErrorMsg(isBn ? 'তালিকার নাম লিখুন।' : 'List name is required.'); return; }
    if (countTrimmedUnicodeChars(clean) > MAX_BENEFICIARY_LABEL_CHARS) {
      setErrorMsg(isBn ? `তালিকার নাম সর্বোচ্চ ${MAX_BENEFICIARY_LABEL_CHARS} অক্ষরের মধ্যে হতে হবে।` : `List name must be ${MAX_BENEFICIARY_LABEL_CHARS} characters or fewer.`);
      return;
    }
    if (subMode === 'create' && listLimitReached) {
      setErrorMsg(isBn ? `সর্বোচ্চ ${MAX_BENEFICIARY_LISTS}টি বেনিফিশিয়ারি তালিকা তৈরি করা যাবে।` : `Maximum of ${MAX_BENEFICIARY_LISTS} beneficiary lists allowed.`);
      return;
    }
    if (lists.some((l) => l.name.toLowerCase() === clean.toLowerCase() && (subMode === 'create' || l.id !== selectedListId))) {
      setErrorMsg(isBn ? 'এই নামে একটি তালিকা ইতিমধ্যে আছে।' : 'A list with this name already exists.');
      return;
    }
    if (subMode === 'create') {
      const created = onCreateList(clean);
      if (!created) {
        setErrorMsg(isBn ? `সর্বোচ্চ ${MAX_BENEFICIARY_LISTS}টি তালিকা সীমা অতিক্রম করা যাবে না।` : `Unable to create list: maximum of ${MAX_BENEFICIARY_LISTS} lists allowed.`);
        return;
      }
      onSelectList(created.id);
    } else if (subMode === 'rename' && activeList) {
      onRenameList(activeList.id, clean);
    }
    setSubMode('select'); clearPanelInputs();
  };

  const triggerText = `${t('filterButtonLabel')}: ${activeList ? activeList.name : t('allListsOption')} (${currentCount})`;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2" data-testid="beneficiary-list-filters">
      <div className="flex flex-wrap items-center gap-2">
        <AppButton actionType="secondary" surface={selectedListId === 'all' ? 'outlined' : 'soft'} size="small" data-testid="beneficiary-filter-trigger" startIcon={<Filter size={14} />} onClick={() => { setSubMode('select'); clearPanelInputs(); setDialogOpen(true); }}>
          {triggerText}
        </AppButton>
        {selectedListId !== 'all' && (
          <AppButton actionType="secondary" surface="ghost" size="small" startIcon={<RotateCcw size={13} />} onClick={() => onSelectList('all')}>
            {t('allListsOption')} ({beneficiaries.length})
          </AppButton>
        )}
      </div>
      <div className="flex items-center gap-2 text-sm text-citizen-muted" data-testid="beneficiary-list-count-status">
        <span>{isBn ? `তালিকা ব্যবহার: ${lists.length} / ${MAX_BENEFICIARY_LISTS}` : `Lists used: ${lists.length} / ${MAX_BENEFICIARY_LISTS}`}</span>
        {listLimitReached && <span className="text-citizen-status-warning font-normal">· {isBn ? 'সর্বোচ্চ সীমা পূর্ণ' : 'Limit reached'}</span>}
      </div>

      <AppDialog
        open={dialogOpen} onClose={closeDialog} isDirty={subMode !== 'select' && Boolean(listNameInput.trim() || transferToListId)}
        title={t('chooseBeneficiaryListTitle')} maxWidth="xs" headerVariant="v1" responsiveBottomSheet id="choose-beneficiary-list-dialog"
        actions={({ requestClose }) => (
          <AppButton actionType="primary" geometry="action" size="small" onClick={() => requestClose()}>{isBn ? 'সম্পন্ন' : 'Done'}</AppButton>
        )}
      >
        <div className="space-y-4">
          <AppAutocomplete
            label={t('selectedListLabel')}
            value={selectedListId}
            disableClearable
            options={listOptions}
            onChange={(val) => { onSelectList(val || 'all'); setSubMode('select'); clearPanelInputs(); }}
          />
          <div className="flex items-center justify-between text-sm text-citizen-muted">
            <span>{isBn ? `তালিকা ব্যবহার: ${lists.length} / ${MAX_BENEFICIARY_LISTS}` : `Lists used: ${lists.length} / ${MAX_BENEFICIARY_LISTS}`}</span>
            {listLimitReached && <span className="text-citizen-status-warning font-normal">{isBn ? 'সর্বোচ্চ সীমা পূর্ণ' : 'Limit reached'}</span>}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-citizen-border">
            <AppButton actionType="secondary" surface="soft" size="small" previewRestricted disabled={listLimitReached} startIcon={<FolderPlus size={14} />} onClick={() => { clearPanelInputs(); setSubMode('create'); }}>
              {t('createListAction')}
            </AppButton>
            {activeList && (
              <>
                <AppButton actionType="secondary" size="small" previewRestricted startIcon={<Pencil size={14} />} onClick={() => { setListNameInput(activeList.name); setTransferToListId(''); setErrorMsg(''); setSubMode('rename'); }}>
                  {t('editListAction')}
                </AppButton>
                <AppButton actionType="secondary" intent="destructive" size="small" previewRestricted startIcon={<Trash2 size={14} />} onClick={() => { setListNameInput(''); setTransferToListId(''); setErrorMsg(''); setSubMode('delete'); }}>
                  {t('deleteListAction')}
                </AppButton>
              </>
            )}
          </div>

          <BeneficiaryListActionPanels
            subMode={subMode} activeList={activeList} otherLists={otherLists} membersInActive={membersInActive}
            listNameInput={listNameInput} transferToListId={transferToListId} errorMsg={errorMsg}
            onChangeListNameInput={(val) => { setListNameInput(val); setErrorMsg(''); }}
            onChangeTransferToListId={setTransferToListId} onSaveListName={handleSaveListName}
            onCancelSubMode={() => { setSubMode('select'); clearPanelInputs(); }}
            onConfirmDeleteList={() => {
              if (activeList && onDeleteList(activeList.id, membersInActive > 0 ? transferToListId : undefined)) {
                onSelectList('all'); setSubMode('select'); clearPanelInputs();
              }
            }}
          />
        </div>
      </AppDialog>
    </div>
  );
};
