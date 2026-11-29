import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, ShieldCheck, Trash2, Users } from 'lucide-react';
import { AppButton, AppIconButton } from '../../../design-system/buttons';
import {
  AppAutocomplete, AppTextField, AppTinLookupField, AppTinResultCard,
  maskTinForDisplay, sanitizeTinResultForDisplay, validateTin,
} from '../../../design-system/forms';
import { AppCheckbox } from '../../../design-system/selection';
import { APPROVED_RELATIONSHIPS, RELATIONSHIP_I18N, formatBeneficiaryDisplayTag, validateBeneficiaryInput, type BeneficiaryFormErrors } from '../../../shared/beneficiaryUtils';
import { buildSuggestedTinList, lookupTaxpayerDirectoryRecord } from '../../../shared/taxpayerDirectory';
import type { Beneficiary, GiftPartyRecord } from '../../../types/tax';
import type { SelectedTaxpayerEntry } from '../allTaxRowLogic';
import { AllTaxOwnAndSavedTaxpayers } from './AllTaxOwnAndSavedTaxpayers';

interface AllTaxTaxpayerStepProps {
  isAuthenticated: boolean;
  userTin: string;
  userName: string;
  userCircle?: string;
  userTaxpayerType?: string;
  automaticScope: 'own' | 'facilitation';
  beneficiaries: readonly Beneficiary[];
  selectedTaxpayers: readonly SelectedTaxpayerEntry[];
  onChangeSelectedTaxpayers: (next: SelectedTaxpayerEntry[]) => void;
  onRequestRemoveTaxpayer: (tin: string) => void;
  onSaveNewBeneficiary?: (b: Omit<Beneficiary, 'id' | 'createdAt'>) => void;
  onManageBeneficiaries: () => void;
  onNext: () => void;
}

export const AllTaxTaxpayerStep: React.FC<AllTaxTaxpayerStepProps> = ({
  isAuthenticated, userTin, userName, userCircle = 'Circle-10', userTaxpayerType = 'Individual',
  automaticScope, beneficiaries, selectedTaxpayers, onChangeSelectedTaxpayers, onRequestRemoveTaxpayer,
  onSaveNewBeneficiary, onManageBeneficiaries, onNext,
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
  const [errorMsg, setErrorMsg] = useState('');

  const clearLookup = () => {
    setManualTin(''); setLookupResult(null); setLookupError(''); setSaveAsBeneficiary(false);
    setRelationship(''); setRelationshipNote(''); setSaveErrors({}); setErrorMsg('');
  };

  const handleToggleAllBeneficiaries = (checked: boolean) => {
    setErrorMsg('');
    if (checked) {
      const merged = [...selectedTaxpayers];
      beneficiaries.forEach((b) => {
        if (!merged.some((tp) => tp.tin === b.tin)) merged.push({ tin: b.tin, name: b.name.trim() || formatBeneficiaryDisplayTag(b, t), source: 'beneficiary' });
      });
      onChangeSelectedTaxpayers(merged);
      return;
    }
    const firstBen = selectedTaxpayers.find((tp) => beneficiaries.some((b) => b.tin === tp.tin));
    if (firstBen) onChangeSelectedTaxpayers(selectedTaxpayers.filter((tp) => !beneficiaries.some((b) => b.tin === tp.tin)));
  };

  const handleToggleBeneficiary = (b: Beneficiary, checked: boolean) => {
    setErrorMsg('');
    if (checked) {
      if (!selectedTaxpayers.some((tp) => tp.tin === b.tin)) {
        onChangeSelectedTaxpayers([...selectedTaxpayers, { tin: b.tin, name: b.name.trim() || formatBeneficiaryDisplayTag(b, t), source: 'beneficiary' }]);
      }
      return;
    }
    onRequestRemoveTaxpayer(b.tin);
  };

  const handleSearchTin = () => {
    setErrorMsg('');
    const cleanTin = manualTin.trim();
    if (!validateTin(cleanTin).valid) { setLookupResult(null); setLookupError(t('invalidTinError')); return; }
    const found = lookupTaxpayerDirectoryRecord(cleanTin, isAuthenticated ? beneficiaries : []);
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
      if (saveErr) { setSaveErrors(valErrs); setErrorMsg(saveErr); return; }
      onSaveNewBeneficiary({ name: lookupResult.name, tin: lookupResult.tin, relationship: relationship as Beneficiary['relationship'], relationshipNote: relationship === 'Others' ? relationshipNote.trim() : undefined });
    }
    const entry: SelectedTaxpayerEntry = {
      tin: lookupResult.tin, name: lookupResult.name,
      source: isAuthenticated && saveAsBeneficiary ? 'beneficiary' : lookupResult.tin === userTin ? 'self' : 'one_time',
    };
    if (!selectedTaxpayers.some((tp) => tp.tin === entry.tin)) onChangeSelectedTaxpayers([...selectedTaxpayers, entry]);
    clearLookup();
  };

  const dupMsg = lookupResult && selectedTaxpayers.some((tp) => tp.tin === lookupResult.tin)
    ? (isBn ? 'এই করদাতা ইতিমধ্যে নির্বাচিত তালিকায় যুক্ত আছেন।' : 'This taxpayer TIN is already selected.') : undefined;
  const resultDisplay = lookupResult ? sanitizeTinResultForDisplay({ tin: lookupResult.tin, name: lookupResult.name, classification: lookupResult.classification, allowRevealTin: false }) : null;
  const scopeLabel = selectedTaxpayers.length === 0
    ? (isBn ? 'স্বয়ংক্রিয় পরিধি নির্ধারণ' : 'Automatic Payment Scope')
    : automaticScope === 'facilitation'
      ? (isBn ? `স্বয়ংক্রিয় পরিধি: সহায়তা / একাধিক করদাতা (${selectedTaxpayers.length})` : `Automatic Scope: Facilitation / Multi-Taxpayer (${selectedTaxpayers.length})`)
      : (isBn ? 'স্বয়ংক্রিয় পরিধি: একক করদাতা' : 'Automatic Scope: Single Taxpayer Liability');

  return (
    <div data-testid="alltax-taxpayer-step" className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex items-center gap-2"><Users className="text-teal-700" size={20} /><h3 className="text-lg font-bold m-0">{isBn ? 'করদাতার তথ্য' : 'Taxpayer Information'}</h3></div>
        <span data-testid="alltax-auto-scope-badge" className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-[11px] font-semibold text-teal-800 dark:text-teal-200">
          <ShieldCheck size={13} />{scopeLabel}
        </span>
      </div>

      {errorMsg && <div role="alert" className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 text-xs text-rose-700">{errorMsg}</div>}

      {isAuthenticated && (
        <AllTaxOwnAndSavedTaxpayers
          userTin={userTin} userName={userName} userCircle={userCircle} userTaxpayerType={userTaxpayerType}
          beneficiaries={beneficiaries} selectedTaxpayers={selectedTaxpayers}
          onAddSelf={() => !selectedTaxpayers.some((tp) => tp.tin === userTin) && onChangeSelectedTaxpayers([{ tin: userTin, name: userName, source: 'self' }, ...selectedTaxpayers])}
          onToggleBeneficiary={handleToggleBeneficiary} onToggleAllBeneficiaries={handleToggleAllBeneficiaries}
          onRequestRemoveTaxpayer={onRequestRemoveTaxpayer} onManageBeneficiaries={onManageBeneficiaries}
        />
      )}

      <div data-testid="alltax-tin-lookup-box" className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-3">
        <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 m-0">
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
            <AppCheckbox checked={saveAsBeneficiary} onChange={(_, c) => { setSaveAsBeneficiary(c); setRelationship(''); setRelationshipNote(''); setSaveErrors({}); setErrorMsg(''); }} label={isBn ? 'বেনিফিশিয়ারি তালিকায় সংরক্ষণ করুন' : 'Save taxpayer to Beneficiaries'} />
            {saveAsBeneficiary && (
              <AppAutocomplete
                label={isBn ? 'সম্পর্ক / ট্যাগ' : 'Relation / Tag'} value={relationship} required
                error={Boolean(saveErrors.relationship)} helperText={saveErrors.relationship || t('relationshipHelper')}
                options={APPROVED_RELATIONSHIPS.map((r) => ({ value: r, label: t(RELATIONSHIP_I18N[r]) }))}
                onChange={(val) => { setRelationship((val as Beneficiary['relationship'] | null) ?? ''); setRelationshipNote(''); setSaveErrors({}); setErrorMsg(''); }}
              />
            )}
            {saveAsBeneficiary && relationship === 'Others' && (
              <AppTextField label={isBn ? 'সম্পর্ক উল্লেখ করুন' : 'Custom Tag Note'} value={relationshipNote} required error={Boolean(saveErrors.relationshipNote)} helperText={saveErrors.relationshipNote || (isBn ? '১–৮০ অক্ষরের মধ্যে লিখুন।' : 'Required (1–80 characters).')} onChange={(e) => { setRelationshipNote(e.target.value); setSaveErrors((p) => ({ ...p, relationshipNote: undefined })); setErrorMsg(''); }} placeholder={isBn ? 'যেমন: অংশীদার' : 'e.g. Partner'} />
            )}
          </div>
        )}
      </div>

      {selectedTaxpayers.length > 0 && (
        <div data-testid="selected-taxpayers-list" className="space-y-2">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 m-0">{isBn ? `নির্বাচিত করদাতা (${selectedTaxpayers.length})` : `Selected Taxpayers (${selectedTaxpayers.length})`}</p>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
            {selectedTaxpayers.map((tp) => (
              <div key={tp.tin} className="flex items-center justify-between px-4 py-2.5 text-xs">
                <div><strong className="text-slate-900 dark:text-white">{tp.name}</strong><span className="ml-2 font-mono text-slate-500">{maskTinForDisplay(tp.tin)}</span></div>
                <AppIconButton size="small" intent="destructive" aria-label={isBn ? `${tp.name} সরান` : `Remove taxpayer ${maskTinForDisplay(tp.tin)}`} data-testid={`alltax-remove-taxpayer-${tp.tin}`} onClick={() => onRequestRemoveTaxpayer(tp.tin)}><Trash2 size={14} /></AppIconButton>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex justify-end pt-2">
        <AppButton data-testid="alltax-continue-heads-btn" actionType="primary" endIcon={<ArrowRight size={16} />} onClick={() => {
          if (selectedTaxpayers.length === 0) { setErrorMsg(isBn ? 'অনুগ্রহ করে অন্তত একজন করদাতা যুক্ত করুন।' : 'Add or select at least one taxpayer TIN before continuing.'); return; }
          setErrorMsg(''); onNext();
        }}>
          {isBn ? 'কর খাত নির্বাচনে এগিয়ে যান' : 'Continue to Payment Head'}
        </AppButton>
      </div>
    </div>
  );
};
