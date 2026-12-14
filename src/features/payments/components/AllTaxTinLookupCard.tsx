import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AppAutocomplete, AppTextField, AppTinLookupField, AppTinResultCard,
  sanitizeTinResultForDisplay,
} from '../../../design-system/forms';
import { AppButton } from '../../../design-system/buttons';
import { AppAlert } from '../../../design-system/feedback';
import { AppCheckbox } from '../../../design-system/selection';
import {
  APPROVED_RELATIONSHIPS, countTrimmedUnicodeChars, MAX_BENEFICIARY_LABEL_CHARS, RELATIONSHIP_I18N, validateBeneficiaryInput, type BeneficiaryFormErrors,
} from '../../../shared/beneficiaryUtils';
import { buildSuggestedTinList, resolveTinDirectoryLookup } from '../../../shared/taxpayerDirectory';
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
  const [lookupUnavailable, setLookupUnavailable] = useState(false);
  const [saveAsBeneficiary, setSaveAsBeneficiary] = useState(false);
  const [relationship, setRelationship] = useState<Beneficiary['relationship'] | ''>('');
  const [relationshipNote, setRelationshipNote] = useState('');
  const [saveErrors, setSaveErrors] = useState<BeneficiaryFormErrors>({});

  const clearLookup = () => {
    setManualTin(''); setLookupResult(null); setLookupError(''); setLookupUnavailable(false); setSaveAsBeneficiary(false);
    setRelationship(''); setRelationshipNote(''); setSaveErrors({}); onErrorMsg('');
  };

  const handleSearchTin = () => {
    onErrorMsg('');
    const res = resolveTinDirectoryLookup({
      rawTin: manualTin,
      isAuthenticated,
      beneficiaries,
      lang: isBn ? 'bn' : 'en',
      invalidMessage: t('invalidTinError'),
      fallbackLookup: (cleanTin) =>
        isV11GuestTin(cleanTin)
          ? { tin: cleanTin, name: isBn ? `নমুনা করদাতা (${cleanTin})` : `Sample Taxpayer (${cleanTin})` }
          : null,
    });
    if (res.status !== 'found') {
      setLookupResult(null);
      setLookupError(res.errorMessage);
      setLookupUnavailable(res.status === 'unavailable');
      return;
    }
    setLookupError('');
    setLookupUnavailable(false);
    setLookupResult(res.record);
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
    <div data-testid="alltax-tin-lookup-box" className="pt-4 border-t border-citizen-border space-y-3">
      <p className="text-base font-normal text-citizen-text m-0">
        {isBn ? '১২-অঙ্কের টিআইএন অনুসন্ধান করে করদাতা যোগ করুন' : 'Search & Add 12-Digit Taxpayer TIN'}
      </p>
      <AppTinLookupField
        id="alltax-tin-lookup" segmented label={t('taxpayerTin')} searchLabel={isBn ? 'টিআইএন খুঁজুন' : 'Search TIN'}
        value={manualTin} onChange={(v) => { setManualTin(v); setLookupResult(null); setLookupError(''); setLookupUnavailable(false); setSaveErrors({}); }}
        onClear={clearLookup}
        onSearch={handleSearchTin} canSearch={manualTin.length === 12}
        resultShown={Boolean(lookupResult || lookupError)}
        suggestedTins={buildSuggestedTinList(isAuthenticated ? beneficiaries : [])}
        submitOnEnter error={Boolean(lookupError && !lookupUnavailable)} helperText={(!lookupUnavailable && lookupError) || t('tinHelperText')} inputTestId="alltax-tin-input"
      />
      {lookupUnavailable && lookupError && (
        <AppAlert
          severity="warning"
          data-testid="alltax-tin-unavailable-alert"
          action={
            <AppButton type="button" actionType="secondary" geometry="action" size="medium" data-testid="alltax-tin-retry-btn" onClick={handleSearchTin} sx={{ minHeight: 44 }}>
              {isBn ? 'আবার চেষ্টা করুন' : 'Retry lookup'}
            </AppButton>
          }
        >
          {lookupError}
        </AppAlert>
      )}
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
          <AppCheckbox size="medium" checked={saveAsBeneficiary} onChange={(_, c) => { setSaveAsBeneficiary(c); setRelationship(''); setRelationshipNote(''); setSaveErrors({}); onErrorMsg(''); }} label={<span className="text-sm font-normal">{isBn ? 'বেনিফিশিয়ারি তালিকায় সংরক্ষণ করুন' : 'Save taxpayer to Beneficiaries'}</span>} />
          {saveAsBeneficiary && (
            <AppAutocomplete
              label={isBn ? 'সম্পর্ক / ট্যাগ' : 'Relation / Tag'} value={relationship} required
              error={Boolean(saveErrors.relationship)} helperText={saveErrors.relationship || t('relationshipHelper')}
              options={APPROVED_RELATIONSHIPS.map((r) => ({ value: r, label: t(RELATIONSHIP_I18N[r]) }))}
              onChange={(val) => { setRelationship((val as Beneficiary['relationship'] | null) ?? ''); setRelationshipNote(''); setSaveErrors({}); onErrorMsg(''); }}
            />
          )}
          {saveAsBeneficiary && relationship === 'Others' && (
            <AppTextField label={isBn ? 'সম্পর্ক উল্লেখ করুন' : 'Custom Tag Note'} value={relationshipNote} required error={Boolean(saveErrors.relationshipNote)} helperText={saveErrors.relationshipNote || `${countTrimmedUnicodeChars(relationshipNote)}/${MAX_BENEFICIARY_LABEL_CHARS} · ${isBn ? '১–৮০ অক্ষরের মধ্যে লিখুন।' : 'Required (1–80 characters).'}`} onChange={(e) => { setRelationshipNote(e.target.value); setSaveErrors((p) => ({ ...p, relationshipNote: undefined })); onErrorMsg(''); }} placeholder={isBn ? 'যেমন: অংশীদার' : 'e.g. Partner'} />
          )}
        </div>
      )}
    </div>
  );
};
