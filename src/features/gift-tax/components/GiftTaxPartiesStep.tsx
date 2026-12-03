import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, CheckCircle2, RotateCcw } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { AppAutocomplete, AppTextField, AppTinLookupField, AppTinResultCard, sanitizeTinResultForDisplay } from '../../../design-system/forms';
import { maskSelectedPartyName, maskTinForDisplay } from '../../../shared/tinDisplay';
import { GIFT_SUGGESTED_TINS, canUndoGiftPartyRemoval, getGroupedGiftRelationshipOptions, isGiftRelationshipValid } from '../giftTaxLogic';
import { evaluateGiftExemptionState, type GiftDeclaredRole } from '../giftTaxRelationshipEligibility';
import type { GiftFormErrors, GiftPartyRecord, GiftRelationship, RemovedPartyUndoState } from '../giftTaxTypes';
import { GiftTaxRoleExemptionControls } from './GiftTaxRoleExemptionControls';

interface GiftTaxPartiesStepProps {
  donor: GiftPartyRecord | null;
  donee: GiftPartyRecord | null;
  editingDonor?: boolean;
  editingDonee?: boolean;
  ownDonorLocked?: boolean;
  declaredRole?: GiftDeclaredRole;
  donorTinInput: string;
  doneeTinInput: string;
  donorLookupResult: GiftPartyRecord | null;
  doneeLookupResult: GiftPartyRecord | null;
  donorLookupError: string;
  doneeLookupError: string;
  relationship: GiftRelationship | '';
  relationshipTag: string;
  undoParty: RemovedPartyUndoState | null;
  errors: GiftFormErrors;
  suggestedTins?: readonly string[];
  hideInlineFooter?: boolean;
  onChangeDeclaredRole?: (role: GiftDeclaredRole) => void;
  onChangeDonorTin: (val: string) => void;
  onChangeDoneeTin: (val: string) => void;
  onSearchDonor: () => void;
  onSearchDonee: () => void;
  onAddDonor: () => void;
  onAddDonee: () => void;
  onEditParty: (role: 'donor' | 'donee') => void;
  onCancelEditParty?: (role: 'donor' | 'donee') => void;
  onRemoveParty: (role: 'donor' | 'donee') => void;
  onUndoRemove: () => void;
  onSelectRelationship: (val: GiftRelationship) => void;
  onChangeRelationshipTag: (val: string) => void;
  onNext: () => void;
}

export const GiftTaxPartiesStep: React.FC<GiftTaxPartiesStepProps> = (p) => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const isBn = lang === 'bn';
  const relationshipValid = isGiftRelationshipValid(p.relationship, p.relationshipTag);
  const undoCheck = canUndoGiftPartyRemoval(p.undoParty, p.donor, p.donee);
  const relationshipOptions = getGroupedGiftRelationshipOptions(lang);
  const donorDupMsg = p.donorLookupResult && p.donee && p.donorLookupResult.tin === p.donee.tin ? (isBn ? 'দাতা ও গ্রহীতা পৃথক ব্যক্তি হতে হবে।' : 'Donor and donee must be different people.') : undefined;
  const doneeDupMsg = p.doneeLookupResult && p.donor && p.doneeLookupResult.tin === p.donor.tin
    ? (isBn ? 'দাতা ও গ্রহীতা পৃথক ব্যক্তি হতে হবে।' : 'Donor and donee must be different people.')
    : !relationshipValid && p.doneeLookupResult
      ? (isBn ? 'গ্রহীতা যোগ করার আগে বৈধ সম্পর্ক (এবং অন্যান্য হলে ১–৮০ অক্ষরের বিবরণ) দিন।' : 'Select Tag / Relationship, and specify Others (1–80 chars) before adding Donee.')
      : undefined;
  const donorResultDisplay = p.donorLookupResult ? sanitizeTinResultForDisplay({ tin: p.donorLookupResult.tin, name: p.donorLookupResult.name, classification: p.donorLookupResult.classification, allowRevealTin: false }) : null;
  const doneeResultDisplay = p.doneeLookupResult ? sanitizeTinResultForDisplay({ tin: p.doneeLookupResult.tin, name: p.doneeLookupResult.name, classification: p.doneeLookupResult.classification, allowRevealTin: false }) : null;
  const donorConfirmedHidden = Boolean(p.donor && !p.editingDonor);
  const doneeConfirmedHidden = Boolean(p.donee && !p.editingDonee);

  return (
    <div className="space-y-5" data-testid="gift-stage-1">
      {p.onChangeDeclaredRole && (
        <GiftTaxRoleExemptionControls
          mode="role"
          donor={p.donor}
          donee={p.donee}
          relationship={p.relationship}
          relationshipTag={p.relationshipTag}
          declaredRole={p.declaredRole ?? 'donor'}
          claimExemption={false}
          fullSiblingConfirmed={false}
          exemptionConfirmChecked={false}
          exemptionState={evaluateGiftExemptionState({ relationship: p.relationship, relationshipTag: p.relationshipTag, declaredRole: p.declaredRole ?? 'donor', claimExemption: false, fullSiblingConfirmed: false, exemptionConfirmationKey: '' })}
          onChangeDeclaredRole={p.onChangeDeclaredRole}
          onToggleClaimExemption={() => {}}
          onToggleFullSibling={() => {}}
          onToggleConfirmChecked={() => {}}
          onConfirmExemption={() => {}}
          onCancelExemption={() => {}}
        />
      )}
      {p.undoParty && (
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-2 text-sm">
          <span>{!undoCheck.ok ? (isBn ? `পূর্বাবস্থায় ফেরানো যাবে না: ${p.undoParty.party.name}-এর টিআইএন অন্য পক্ষে ব্যবহৃত হচ্ছে।` : `Cannot undo ${p.undoParty.party.name}: TIN is already confirmed on the other party.`) : (isBn ? `${p.undoParty.party.name} সরানো হয়েছে` : `Removed ${p.undoParty.party.name}`)}</span>
          <AppButton actionType="secondary" surface="soft" size="small" disabled={!undoCheck.ok} startIcon={<RotateCcw size={14} />} onClick={p.onUndoRemove} data-testid="gift-undo-remove-btn">{isBn ? 'পূর্বাবস্থায় ফেরান' : 'Undo'}</AppButton>
        </div>
      )}

      <section className="space-y-3" data-testid="gift-donor-section">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#17243c] dark:text-white m-0">{donorConfirmedHidden ? (isBn ? 'দাতা' : 'Donor') : p.editingDonor ? (isBn ? 'দাতা সম্পাদনা' : 'Edit donor') : (isBn ? 'দাতা যোগ করুন' : 'Add donor')}</h3>
            {!donorConfirmedHidden && <p className="text-sm text-[#526880] dark:text-slate-400 m-0 mt-0.5">{p.editingDonor ? (isBn ? 'নতুন ব্যক্তি খুঁজুন, অথবা আগের ব্যক্তিকে রাখতে বাতিল করুন।' : 'Search for a replacement, or cancel to keep the current person.') : (isBn ? 'টিআইএন লিখে অনুসন্ধান করুন।' : 'Enter a TIN and search.')}</p>}
          </div>
          {donorConfirmedHidden && <CheckCircle2 size={18} className="text-[#2c5ead]" />}
        </div>

        {donorConfirmedHidden && p.donor ? (
          <div className="p-3.5 rounded-xl bg-[#f7faff] dark:bg-slate-800/70 border border-[#cedded] dark:border-slate-700 flex flex-wrap items-center justify-between gap-3 text-sm" data-testid="gift-donor-confirmed">
            <div className="min-w-0">
              <div className="font-semibold text-[#17243c] dark:text-white break-words" data-testid="gift-confirmed-name-donor">{maskSelectedPartyName(p.donor.name)}</div>
              <div className="font-mono text-[#526880] dark:text-slate-400">{maskTinForDisplay(p.donor.tin)}</div>
            </div>
            {p.ownDonorLocked && p.onChangeDeclaredRole ? (
              <AppButton actionType="secondary" surface="outlined" size="small" onClick={() => p.onChangeDeclaredRole?.('facilitator')} data-testid="gift-change-role-donor-btn">
                {isBn ? 'ভূমিকা পরিবর্তন করুন' : 'Change role'}
              </AppButton>
            ) : (
              <AppButton actionType="secondary" surface="outlined" size="small" onClick={() => p.onEditParty('donor')} data-testid="gift-edit-donor-btn">{isBn ? 'দাতা সম্পাদনা' : 'Edit Donor'}</AppButton>
            )}
          </div>
        ) : (
          <>
            {p.editingDonor && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex flex-wrap items-center justify-between gap-2 text-sm" role="status">
                <span className="text-amber-900 dark:text-amber-200">{isBn ? 'নতুন ব্যক্তি যোগ না করা পর্যন্ত বর্তমান নির্বাচন এই পেমেন্টে থাকবে।' : 'Current selection stays in this payment until a replacement is added.'}</span>
                {p.onCancelEditParty && <AppButton actionType="secondary" surface="soft" size="small" onClick={() => p.onCancelEditParty?.('donor')} data-testid="gift-cancel-edit-donor-btn">{isBn ? 'সম্পাদনা বাতিল' : 'Cancel editing'}</AppButton>}
              </div>
            )}
            <AppTinLookupField id="gift-donor-tin-lookup" label={t('giftDonorTin')} searchLabel={isBn ? 'দাতার টিআইএন খুঁজুন' : 'Search Donor TIN'} value={p.donorTinInput} onChange={p.onChangeDonorTin} onSearch={p.onSearchDonor} canSearch={p.donorTinInput.length === 12} suggestedTins={[...(p.suggestedTins ?? GIFT_SUGGESTED_TINS)]} submitOnEnter error={Boolean(p.donorLookupError || p.errors.donor)} helperText={p.donorLookupError || p.errors.donor || t('tinHelperText')} inputTestId="gift-donor-tin-input" />
            {donorResultDisplay && (
              <AppTinResultCard testId="gift-donor-result-card" addButtonTestId="gift-add-donor-btn" name={donorResultDisplay.name} maskedTin={donorResultDisplay.maskedTin} classification={donorResultDisplay.classification} duplicateMessage={donorDupMsg} canAdd={!donorDupMsg} onAdd={p.onAddDonor} addLabel={isBn ? 'দাতা যোগ করুন' : 'Add Donor'} />
            )}
          </>
        )}
      </section>

      <section className="pt-5 border-t border-[#dce5f0] dark:border-slate-800 space-y-3" data-testid="gift-donee-section">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#17243c] dark:text-white m-0">{doneeConfirmedHidden ? (isBn ? 'গ্রহীতা' : 'Donee') : p.editingDonee ? (isBn ? 'গ্রহীতা সম্পাদনা' : 'Edit donee') : (isBn ? 'গ্রহীতা যোগ করুন' : 'Add donee')}</h3>
            {!doneeConfirmedHidden && <p className="text-sm text-[#526880] dark:text-slate-400 m-0 mt-0.5">{p.editingDonee ? (isBn ? 'নতুন ব্যক্তি খুঁজুন, অথবা আগের ব্যক্তিকে রাখতে বাতিল করুন।' : 'Search for a replacement, or cancel to keep the current person.') : (isBn ? 'টিআইএন লিখে অনুসন্ধান করুন এবং সম্পর্ক নির্বাচন করুন।' : 'Enter a TIN, search, and select relationship.')}</p>}
          </div>
          {doneeConfirmedHidden && <CheckCircle2 size={18} className="text-[#8251b4]" />}
        </div>

        {doneeConfirmedHidden && p.donee ? (
          <div className="p-3.5 rounded-xl bg-[#fbf9fe] dark:bg-purple-950/20 border border-[#dfd4ee] dark:border-purple-900/50 flex flex-wrap items-center justify-between gap-3 text-sm" data-testid="gift-donee-confirmed">
            <div className="min-w-0">
              <div className="font-semibold text-[#17243c] dark:text-white break-words" data-testid="gift-confirmed-name-donee">{maskSelectedPartyName(p.donee.name)}</div>
              <div className="font-mono text-[#526880] dark:text-slate-400">{maskTinForDisplay(p.donee.tin)}</div>
            </div>
            <AppButton actionType="secondary" surface="outlined" size="small" onClick={() => p.onEditParty('donee')} data-testid="gift-edit-donee-btn">{isBn ? 'গ্রহীতা সম্পাদনা' : 'Edit Donee'}</AppButton>
          </div>
        ) : (
          <>
            {p.editingDonee && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex flex-wrap items-center justify-between gap-2 text-sm" role="status">
                <span className="text-amber-900 dark:text-amber-200">{isBn ? 'নতুন ব্যক্তি যোগ না করা পর্যন্ত বর্তমান নির্বাচন এই পেমেন্টে থাকবে।' : 'Current selection stays in this payment until a replacement is added.'}</span>
                {p.onCancelEditParty && <AppButton actionType="secondary" surface="soft" size="small" onClick={() => p.onCancelEditParty?.('donee')} data-testid="gift-cancel-edit-donee-btn">{isBn ? 'সম্পাদনা বাতিল' : 'Cancel editing'}</AppButton>}
              </div>
            )}
            <div className={`p-3.5 rounded-xl bg-[#fbf9fe] dark:bg-purple-950/20 border border-[#dfd4ee] dark:border-purple-900/50 grid grid-cols-1 ${p.relationship === 'Others' ? 'sm:grid-cols-2' : ''} gap-3`} data-testid="gift-donee-classification">
              <AppAutocomplete label={t('relationship')} ariaLabel={isBn ? 'গ্রহীতার ট্যাগ / সম্পর্ক' : 'Tag / Relationship'} value={p.relationship || null} required error={Boolean(p.errors.relationship)} helperText={p.errors.relationship || t('relationshipHelper')} onChange={(val) => p.onSelectRelationship((val ?? '') as GiftRelationship)} options={relationshipOptions} />
              {p.relationship === 'Others' && (
                <AppTextField data-testid="gift-others-relationship-input" label={isBn ? 'সম্পর্ক লিখুন (১–৮০ অক্ষর)' : 'Specify relationship (1–80 chars)'} value={p.relationshipTag} required slotProps={{ htmlInput: { maxLength: 80 } }} error={Boolean(p.errors.relationshipTag)} helperText={p.errors.relationshipTag || (isBn ? 'অন্যান্য সম্পর্কের বিবরণ দিন (১–৮০ অক্ষর)' : 'Required for Others (1–80 characters)')} onChange={(e) => p.onChangeRelationshipTag(e.target.value)} />
              )}
            </div>
            <AppTinLookupField id="gift-donee-tin-lookup" label={t('giftDoneeTin')} searchLabel={isBn ? 'গ্রহীতার টিআইএন খুঁজুন' : 'Search Donee TIN'} value={p.doneeTinInput} onChange={p.onChangeDoneeTin} onSearch={p.onSearchDonee} canSearch={p.doneeTinInput.length === 12} suggestedTins={[...(p.suggestedTins ?? GIFT_SUGGESTED_TINS)]} submitOnEnter error={Boolean(p.doneeLookupError || p.errors.donee)} helperText={p.doneeLookupError || p.errors.donee || t('tinHelperText')} inputTestId="gift-donee-tin-input" />
            {doneeResultDisplay && (
              <AppTinResultCard testId="gift-donee-result-card" addButtonTestId="gift-add-donee-btn" name={doneeResultDisplay.name} maskedTin={doneeResultDisplay.maskedTin} classification={doneeResultDisplay.classification} duplicateMessage={doneeDupMsg} canAdd={!doneeDupMsg && relationshipValid} onAdd={p.onAddDonee} addLabel={isBn ? 'গ্রহীতা যোগ করুন' : 'Add Donee'} />
            )}
          </>
        )}
      </section>

      <p className="text-sm text-[#526880] dark:text-slate-400 m-0">
        {isBn ? 'শুধু নমুনা অনুসন্ধান — এনবিআর যাচাইকৃত পরিচয় নয়।' : 'Sample lookup only — not an NBR verified identity.'}
      </p>

      {!p.hideInlineFooter && (
        <div className="flex flex-wrap justify-end items-center gap-3 pt-2">
          <AppButton actionType="primary" endIcon={<ArrowRight size={16} />} onClick={p.onNext} previewRestricted sx={{ minHeight: 45, px: 3, borderRadius: '9px' }}>{isBn ? 'দান ও করের তথ্যে এগিয়ে যান' : 'Continue to Gift & Tax Information'}</AppButton>
        </div>
      )}
    </div>
  );
};
