import React, { useState } from 'react';
import { FolderPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AppButton } from '../../../design-system/buttons';
import {
  AppSelectField, AppTextField, AppTinLookupField, AppTinResultCard,
  sanitizeTinResultForDisplay, validateTin,
} from '../../../design-system/forms';
import { lookupTinIdentity } from '../../../shared/accountSession';
import { MAX_BENEFICIARY_LISTS } from '../../../shared/domainMutations';
import { buildSuggestedTinList, lookupTaxpayerDirectoryRecord } from '../../../shared/taxpayerDirectory';
import type { Beneficiary, BeneficiaryList } from '../../../types/tax';
import { APPROVED_RELATIONSHIPS, RELATIONSHIP_I18N, type BeneficiaryFormErrors } from '../beneficiaryLogic';

interface BeneficiaryFormProps {
  formId?: string;
  name: string;
  tin: string;
  relationship: Beneficiary['relationship'] | '';
  relationshipNote: string;
  listId: string;
  lists: readonly BeneficiaryList[];
  phone: string;
  errors: BeneficiaryFormErrors;
  onChangeName: (val: string) => void;
  onChangeTin: (val: string) => void;
  onChangeRelationship: (val: Beneficiary['relationship'] | '') => void;
  onChangeRelationshipNote: (val: string) => void;
  onChangeListId: (val: string) => void;
  onChangePhone: (val: string) => void;
  onCreateList?: (name: string) => BeneficiaryList | null;
  onSubmit: (e: React.FormEvent) => void;
}

export const BeneficiaryForm: React.FC<BeneficiaryFormProps> = ({
  formId = 'beneficiary-form',
  name, tin, relationship, relationshipNote, listId, lists, phone, errors,
  onChangeName, onChangeTin, onChangeRelationship, onChangeRelationshipNote, onChangeListId, onChangePhone, onCreateList, onSubmit,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const [creatingList, setCreatingList] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [newListError, setNewListError] = useState('');
  const [lookupSearched, setLookupSearched] = useState(false);

  const listCapReached = lists.length >= MAX_BENEFICIARY_LISTS;
  const tinValid = validateTin(tin).valid;
  const acctMatch = tinValid ? lookupTinIdentity(tin) : null;
  const dirMatch = !acctMatch && tinValid ? lookupTaxpayerDirectoryRecord(tin, []) : null;
  const matchedDisplay = acctMatch
    ? sanitizeTinResultForDisplay({ tin, name: acctMatch.profile.name, classification: isBn ? 'নিবন্ধিত করদাতা' : 'Registered Taxpayer', allowRevealTin: false })
    : dirMatch
      ? sanitizeTinResultForDisplay({ tin, name: dirMatch.name, classification: dirMatch.classification, allowRevealTin: false })
      : null;

  const handleCreateInlineList = () => {
    if (!onCreateList) return;
    const clean = newListName.trim();
    if (!clean) { setNewListError(isBn ? 'তালিকার নাম লিখুন।' : 'List name is required.'); return; }
    if ([...clean].length > 80) { setNewListError(isBn ? 'তালিকার নাম সর্বোচ্চ ৮০ অক্ষরের হতে পারে।' : 'List name cannot exceed 80 characters.'); return; }
    if (listCapReached) { setNewListError(isBn ? `সর্বোচ্চ ${MAX_BENEFICIARY_LISTS}টি তালিকা তৈরি করা যাবে।` : `Maximum of ${MAX_BENEFICIARY_LISTS} lists allowed.`); return; }
    if (lists.some((l) => l.name.toLowerCase() === clean.toLowerCase())) { setNewListError(isBn ? 'এই নামে একটি তালিকা ইতিমধ্যে আছে।' : 'A list with this name already exists.'); return; }
    const created = onCreateList(clean);
    if (!created) { setNewListError(isBn ? 'তালিকা তৈরি করা যায়নি।' : 'Could not create list.'); return; }
    onChangeListId(created.id);
    setCreatingList(false); setNewListName(''); setNewListError('');
  };

  return (
    <form id={formId} onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-start gap-2.5">
          <div className="flex-1 min-w-0">
            <AppSelectField
              label={isBn ? 'তালিকা / গ্রুপ' : 'List / Group'}
              value={listId}
              onChange={(e) => onChangeListId(e.target.value)}
              options={[{ value: '', label: isBn ? 'তালিকাবিহীন' : 'Unassigned' }, ...lists.map((l) => ({ value: l.id, label: l.name }))]}
            />
          </div>
          {onCreateList && !creatingList && (
            <AppButton
              type="button"
              actionType="secondary"
              surface="outlined"
              geometry="action"
              size="small"
              disabled={listCapReached}
              data-testid="beneficiary-form-create-list-btn"
              startIcon={<FolderPlus size={15} />}
              onClick={() => { setCreatingList(true); setNewListError(''); }}
              sx={{ minHeight: 56 }}
            >
              {isBn ? 'নতুন তালিকা তৈরি করুন' : 'Create new list'}
            </AppButton>
          )}
        </div>
        {creatingList && onCreateList && (
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5">
            <AppTextField
              label={isBn ? 'নতুন তালিকার নাম' : 'New list name'}
              value={newListName}
              onChange={(e) => { setNewListName(e.target.value); if (newListError) setNewListError(''); }}
              error={Boolean(newListError)}
              helperText={newListError || `${[...newListName].length}/80`}
              slotProps={{ htmlInput: { maxLength: 80 } }}
            />
            <div className="flex justify-end gap-2">
              <AppButton type="button" actionType="secondary" geometry="action" size="small" onClick={() => { setCreatingList(false); setNewListName(''); setNewListError(''); }}>{t('cancel')}</AppButton>
              <AppButton type="button" actionType="primary" geometry="action" size="small" onClick={handleCreateInlineList}>{t('save')}</AppButton>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <AppSelectField
          label={t('relationship')}
          value={relationship}
          required
          error={Boolean(errors.relationship)}
          helperText={errors.relationship || t('relationshipHelper')}
          onChange={(e) => onChangeRelationship(e.target.value as Beneficiary['relationship'] | '')}
          options={[{ value: '', label: isBn ? '-- সম্পর্ক নির্বাচন করুন --' : '-- Select Relationship --' }, ...APPROVED_RELATIONSHIPS.map((rel) => ({ value: rel, label: t(RELATIONSHIP_I18N[rel]) }))]}
        />
        {relationship === 'Others' && (
          <AppTextField
            label={isBn ? 'কাস্টম সম্পর্ক উল্লেখ করুন' : 'Custom Relationship Tag'}
            value={relationshipNote}
            onChange={(e) => onChangeRelationshipNote(e.target.value)}
            placeholder={isBn ? 'যেমন: ব্যবসায়িক অংশীদার' : 'e.g. Business Partner'}
            error={Boolean(errors.relationshipNote)}
            helperText={errors.relationshipNote || `${[...relationshipNote].length}/80 · ${isBn ? '১–৮০ অক্ষরের মধ্যে লিখুন।' : 'Required (1–80 characters).'}`}
            required
          />
        )}
      </div>

      <div className="space-y-3 pt-1">
        <AppTinLookupField
          id={`${formId}-tin`}
          segmented={false}
          label={t('twelveDigitTin')}
          placeholder={t('tinPlaceholder')}
          searchLabel={isBn ? 'টিআইএন খুঁজুন' : 'Search TIN'}
          value={tin}
          onChange={(next) => { onChangeTin(next); setLookupSearched(false); }}
          onSearch={() => setLookupSearched(true)}
          canSearch={tinValid}
          suggestedTins={buildSuggestedTinList([])}
          submitOnEnter
          required
          error={Boolean(errors.tin)}
          helperText={errors.tin || (lookupSearched && tinValid && !matchedDisplay ? (isBn ? 'ডিরেক্টরিতে মিল পাওয়া যায়নি; চাইলে প্রাপকের নাম হাতে লিখতে পারেন।' : 'No directory profile match found; you can still save with this 12-digit TIN.') : t('tinHelperText'))}
        />
        {matchedDisplay && (
          <AppTinResultCard
            testId="beneficiary-tin-match-card"
            name={matchedDisplay.name}
            maskedTin={matchedDisplay.maskedTin}
            classification={matchedDisplay.classification}
            allowRevealTin={false}
          />
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <AppTextField
          label={t('beneficiaryNameOptional')}
          value={name}
          onChange={(e) => onChangeName(e.target.value)}
          placeholder={t('beneficiaryNamePlaceholder')}
          error={Boolean(errors.name)}
          helperText={errors.name || t('beneficiaryNameOptionalHelper')}
        />
        <AppTextField
          label={t('phone')}
          value={phone}
          onChange={(e) => onChangePhone(e.target.value)}
          placeholder={t('phonePlaceholder')}
          error={Boolean(errors.phone)}
          helperText={errors.phone || (isBn ? 'ঐচ্ছিক (01XXXXXXXXX)।' : 'Optional (01XXXXXXXXX).')}
          slotProps={{ htmlInput: { inputMode: 'tel', maxLength: 15, autoComplete: 'tel' } }}
        />
      </div>
    </form>
  );
};
