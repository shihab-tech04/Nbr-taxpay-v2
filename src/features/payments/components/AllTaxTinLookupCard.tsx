import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AppAutocomplete, AppTextField, AppTinLookupField, AppTinResultCard,
  sanitizeTinResultForDisplay, validateTin,
} from '../../../design-system/forms';
import { AppCheckbox } from '../../../design-system/selection';
import {
  APPROVED_RELATIONSHIPS, RELATIONSHIP_I18N, validateBeneficiaryInput, type BeneficiaryFormErrors,
} from '../../../shared/beneficiaryUtils';
import { buildSuggestedTinList, lookupTaxpayerDirectoryRecord } from '../../../shared/taxpayerDirectory';
import type { Beneficiary, GiftPartyRecord } from '../../../types/tax';
import type { SelectedTaxpayerEntry } from '../allTaxRowLogic';
import { isV11GuestTin } from '../v11GuestInput';

interface AllTaxTinLookupCardProps {
  isAuthenticated: boolean;
  userTin: string;
  beneficiaries: readonly Beneficiary[];
  selectedTaxpayers: readonly SelectedTaxpayerEntry[];
  onAddTaxpayer: (entry: SelectedTaxpayerEntry) => void;
  onSaveNewBeneficiary?: (b: Omit<Beneficiary, 'id' | 'createdAt'>) => void;
  onErrorMsg: (msg: string) => void;
}

export const AllTaxTinLookupCard: React.FC<AllTaxTinLookupCardProps> = ({
  isAuthenticated, userTin, beneficiaries, selectedTaxpayers, onAddTaxpayer, onSaveNewBeneficiary, onErrorMsg,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const [manualTin, setManualTin] = useState('');
  const [lookupResult, setLookupResult] = useState<GiftPartyRecord | null>(null);
  const [lookupError, setLookupError] = useState('');
  const [saveAsBeneficiary, setSaveAsBeneficiary] = useState(false);
  const [relationship, setRelationship] = useState<Beneficiary['relationship'] | ''>('');
  const [relationshipNote, setRelationshipNote] = useState('');
  const [saveErrors, setSaveErrors] = useState<BeneficiaryFormErrors>({});

  const clearLookup = () => {
    setManualTin(''); setLookupResult(null); setLookupError(''); setSaveAsBeneficiary(false);
    setRelationship(''); setRelationshipNote(''); setSaveErrors({}); onErrorMsg('');
  };

  const handleSearchTin = () => {
    onErrorMsg('');
    const cleanTin = manualTin.trim();
    if (!validateTin(cleanTin).valid) { setLookupResult(null); setLookupError(t('invalidTinError')); return; }
    const found =
      lookupTaxpayerDirectoryRecord(cleanTin, isAuthenticated ? beneficiaries : []) ??
      (isV11GuestTin(cleanTin)
        ? { tin: cleanTin, name: isBn ? `নমুনা করদাতা (${cleanTin})` : `Sample Taxpayer (${cleanTin})`, classification: 'Individual' as const }
        : null);
    if (!found) {
      setLookupResult(null);
      setLookupError(isBn ? 'এই ১২ ডিজিটের টিআইএন-এর জন্য কোনো করদাতার তথ্য পাওয়া যায়নি।' : 'Taxpayer record unavailable for this 12-digit TIN.');
      return;
    }
    setLookupError(''); setLookupResult(found);
  };

  const handleConfirmLookupTaxpayer = () => {
    if (!lookupResult) return;
    if (isAuthenticated && saveAsBeneficiary && onSaveNewBeneficiary) {
      const valErrs = validateBeneficiaryInput({ name: lookupResult.name, tin: lookupResult.tin, relationship, relationshipNote }, beneficiaries, undefined, isBn ? 'bn' : 'en');
      const saveErr = valErrs.relationship || valErrs.relationshipNote || valErrs.tin;
      if (saveErr) { setSaveErrors(valErrs); onErrorMsg(saveErr); return; }
      onSaveNewBeneficiary({ name: lookupResult.name, tin: lookupResult.tin, relationship: relationship as Beneficiary['relationship'], relationshipNote: relationship === 'Others' ? relationshipNote.trim() : undefined });
    }
    onAddTaxpayer({
      tin: lookupResult.tin, name: lookupResult.name,
      source: isAuthenticated && saveAsBeneficiary ? 'beneficiary' : lookupResult.tin === userTin ? 'self' : 'one_time',
    });
    clearLookup();
  };

  const dupMsg = lookupResult && selectedTaxpayers.some((tp) => tp.tin === lookupResult.tin)
    ? (isBn ? 'এই করদাতা ইতিমধ্যে নির্বাচিত তালিকায় যুক্ত আছেন।' : 'This taxpayer TIN is already selected.') : undefined;
  const resultDisplay = lookupResult ? sanitizeTinResultForDisplay({ tin: lookupResult.tin, name: lookupResult.name, classification: lookupResult.classification, allowRevealTin: false }) : null;

  return (
    <div data-testid="alltax-tin-lookup-box" className="p-4 rounded-xl bg-[#fafbfc] dark:bg-slate-800/60 border border-[#dbe3ef] dark:border-slate-800 space-y-3 [&_.MuiFormHelperText-root]:text-sm">
      <p className="text-base font-semibold text-[#17243c] dark:text-slate-100 m-0">
        {isBn ? '১২-অঙ্কের টিআইএন অনুসন্ধান করে করদাতা যোগ করুন' : 'Search & Add 12-Digit Taxpayer TIN'}
      </p>
      <AppTinLookupField
        id="alltax-tin-lookup" segmented label={t('taxpayerTin')} searchLabel={isBn ? 'টিআইএন খুঁজুন' : 'Search TIN'}
        value={manualTin} onChange={(v) => { setManualTin(v); setLookupResult(null); setLookupError(''); setSaveErrors({}); }}
        onSearch={handleSearchTin} canSearch={manualTin.length === 12}
        suggestedTins={buildSuggestedTinList(isAuthenticated ? beneficiaries : [])}
        submitOnEnter error={Boolean(lookupError)} helperText={lookupError || t('tinHelperText')} inputTestId="alltax-tin-input"
      />
      {resultDisplay && (
        <AppTinResultCard
          testId="alltax-tin-result-card" addButtonTestId="alltax-add-taxpayer-btn"
          name={resultDisplay.name} maskedTin={resultDisplay.maskedTin} classification={resultDisplay.classification}
          duplicateMessage={dupMsg} canAdd={!dupMsg} onAdd={handleConfirmLookupTaxpayer}
          addLabel={isBn ? 'করদাতা যোগ করুন' : 'Add Taxpayer'}
        />
      )}
      {isAuthenticated && onSaveNewBeneficiary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start pt-1">
          <AppCheckbox size="medium" checked={saveAsBeneficiary} onChange={(_, c) => { setSaveAsBeneficiary(c); setRelationship(''); setRelationshipNote(''); setSaveErrors({}); onErrorMsg(''); }} label={<span className="text-sm font-semibold">{isBn ? 'বেনিফিশিয়ারি তালিকায় সংরক্ষণ করুন' : 'Save taxpayer to Beneficiaries'}</span>} />
          {saveAsBeneficiary && (
            <AppAutocomplete
              label={isBn ? 'সম্পর্ক / ট্যাগ' : 'Relation / Tag'} value={relationship} required
              error={Boolean(saveErrors.relationship)} helperText={saveErrors.relationship || t('relationshipHelper')}
              options={APPROVED_RELATIONSHIPS.map((r) => ({ value: r, label: t(RELATIONSHIP_I18N[r]) }))}
              onChange={(val) => { setRelationship((val as Beneficiary['relationship'] | null) ?? ''); setRelationshipNote(''); setSaveErrors({}); onErrorMsg(''); }}
            />
          )}
          {saveAsBeneficiary && relationship === 'Others' && (
            <AppTextField label={isBn ? 'সম্পর্ক উল্লেখ করুন' : 'Custom Tag Note'} value={relationshipNote} required error={Boolean(saveErrors.relationshipNote)} helperText={saveErrors.relationshipNote || (isBn ? '১–৮০ অক্ষরের মধ্যে লিখুন।' : 'Required (1–80 characters).')} onChange={(e) => { setRelationshipNote(e.target.value); setSaveErrors((p) => ({ ...p, relationshipNote: undefined })); onErrorMsg(''); }} placeholder={isBn ? 'যেমন: অংশীদার' : 'e.g. Partner'} />
          )}
        </div>
      )}
    </div>
  );
};
