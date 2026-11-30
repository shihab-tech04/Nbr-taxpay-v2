import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Alert from '@mui/material/Alert';
import { CheckCircle2, HelpCircle, Info, ShieldCheck, XCircle } from 'lucide-react';
import { AppButton, AppIconButton } from '../../../design-system/buttons';
import { maskTinForDisplay } from '../../../design-system/forms';
import { AppCheckbox, AppRadioGroup, AppSwitch } from '../../../design-system/selection';
import { getRelationshipLabel } from '../giftTaxLogic';
import {
  GIFT_RELATIONSHIP_LAW_URL,
  getGiftDeclaredRoleLabel,
  type EvaluatedGiftExemptionState,
  type GiftDeclaredRole,
} from '../giftTaxRelationshipEligibility';
import type { GiftPartyRecord, GiftRelationship } from '../giftTaxTypes';

interface GiftTaxRoleExemptionControlsProps {
  donor: GiftPartyRecord | null;
  donee: GiftPartyRecord | null;
  relationship: GiftRelationship | '';
  relationshipTag: string;
  declaredRole: GiftDeclaredRole;
  claimExemption: boolean;
  fullSiblingConfirmed: boolean;
  exemptionConfirmChecked: boolean;
  exemptionState: EvaluatedGiftExemptionState;
  exemptionError?: string;
  mode?: 'both' | 'role' | 'exemption';
  onChangeDeclaredRole: (role: GiftDeclaredRole) => void;
  onToggleClaimExemption: (checked: boolean) => void;
  onToggleFullSibling: (checked: boolean) => void;
  onToggleConfirmChecked: (checked: boolean) => void;
  onConfirmExemption: () => void;
  onCancelExemption: () => void;
}

export const GiftTaxRoleExemptionControls: React.FC<GiftTaxRoleExemptionControlsProps> = ({
  donor, donee, relationship, relationshipTag, declaredRole, claimExemption, fullSiblingConfirmed,
  exemptionConfirmChecked, exemptionState, exemptionError, mode = 'both', onChangeDeclaredRole, onToggleClaimExemption,
  onToggleFullSibling, onToggleConfirmChecked, onConfirmExemption, onCancelExemption,
}) => {
  const { i18n } = useTranslation();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const isBn = lang === 'bn';
  const [exemptionInfoOpen, setExemptionInfoOpen] = useState(false);
  const relLabel = relationship
    ? relationship === 'Others' && relationshipTag.trim()
      ? `${getRelationshipLabel(relationship, lang)} (${relationshipTag.trim()})`
      : getRelationshipLabel(relationship, lang)
    : '—';
  const canConfirm = Boolean(
    exemptionState.eligible &&
      exemptionConfirmChecked &&
      (!exemptionState.requiresFullSiblingDeclaration || fullSiblingConfirmed) &&
      exemptionState.expectedConfirmationKey
  );

  return (
    <div className="space-y-4" data-testid="gift-role-exemption-controls">
      {(mode === 'both' || mode === 'role') && (
        <div className="p-4 rounded-xl border border-[#dbe3ef] dark:border-slate-700 bg-white dark:bg-slate-900 space-y-2">
          <AppRadioGroup
            id="gift-declared-role"
            name="gift-declared-role"
            orientation="horizontal"
            label={<span className="text-sm font-bold text-[#17243c] dark:text-white">{isBn ? 'ঘোষিত ভূমিকা (তথ্য উপস্থাপনকারী)' : 'Declared Role (Filing Context)'}</span>}
            value={declaredRole}
            onChange={(_, val) => onChangeDeclaredRole(val as GiftDeclaredRole)}
            options={[
              { value: 'donor', label: getGiftDeclaredRoleLabel('donor', isBn), description: isBn ? 'দাতা নিজেই তথ্য প্রদান করছেন' : 'Donor preparing this estimate directly' },
              { value: 'facilitator', label: getGiftDeclaredRoleLabel('facilitator', isBn), description: isBn ? 'দাতার পক্ষে সহায়তাকারী তথ্য দিচ্ছেন' : 'Facilitating payment details on behalf of Donor' },
            ]}
          />
          <p className="text-sm text-[#526880] dark:text-slate-400 m-0">
            {isBn
              ? 'এই ভূমিকা শুধুমাত্র ঘোষণামূলক—এটি প্রকৃত পেমেন্টকারী, অনুমোদন বা দাতার কর ক্রেডিট (On Behalf Of: দাতা) পরিবর্তন করে না।'
              : 'Declared Role is informational only—it never alters Actual Payer details, account permissions, or Donor tax credit (On Behalf Of: Donor).'}
          </p>
        </div>
      )}

      {(mode === 'both' || mode === 'exemption') && (
      <div className="p-4 rounded-xl border border-[#dfd4ee] dark:border-purple-900/60 bg-[#fbf9fe] dark:bg-purple-950/20 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-start gap-1.5">
            <AppSwitch
              id="gift-claim-exemption-switch"
              data-testid="gift-claim-exemption-switch"
              checked={claimExemption}
              onChange={(_, c) => onToggleClaimExemption(c)}
              label={isBn ? 'নিকট-পরিবার অব্যাহতি দাবি করুন (ঐচ্ছিক)' : 'Claim Close-Family Exemption (Opt-In)'}
              description={isBn ? 'সম্পর্ক নির্বাচন করলেই স্বয়ংক্রিয়ভাবে অব্যাহতি প্রযোজ্য হয় না—প্রযোজ্য ক্ষেত্রে নিজে সক্রিয় করে নিশ্চিত করুন।' : 'Never applied automatically from relationship selection—toggle on and explicitly confirm when applicable.'}
            />
            <AppIconButton
              size="small"
              data-testid="gift-exemption-info-btn"
              aria-label={isBn ? 'অব্যাহতি সংক্রান্ত তথ্য দেখুন' : 'Exemption eligibility details'}
              aria-expanded={exemptionInfoOpen}
              onClick={() => setExemptionInfoOpen((prev) => !prev)}
            >
              <HelpCircle size={16} />
            </AppIconButton>
          </div>
          {claimExemption && (
            <AppButton actionType="secondary" surface="outlined" size="small" startIcon={<XCircle size={14} />} onClick={onCancelExemption} data-testid="gift-cancel-exemption-btn">
              {isBn ? 'অব্যাহতি বাতিল করুন' : 'Cancel Exemption'}
            </AppButton>
          )}
        </div>

        {exemptionInfoOpen && (
          <div data-testid="gift-exemption-info-panel" className="p-3 rounded-lg border border-[#d6c8eb] dark:border-purple-800 bg-white dark:bg-slate-900 text-sm text-[#3b4d66] dark:text-slate-300 space-y-1">
            <p className="font-semibold text-[#17243c] dark:text-white m-0">{isBn ? 'দান কর আইন, ১৯৯০ (ধারা ৪) অব্যাহতি নির্দেশিকা' : 'Gift Tax Act, 1990 (Section 4) Exemption Guide'}</p>
            <p className="m-0">
              {isBn ? 'কেবল নিকটাত্মীয় (স্বামী/স্ত্রী, মাতা, পিতা, সন্তান বা সহোদর ভাই/বোন) ঐচ্ছিক ঘোষণা নিশ্চিত করলে শূন্য-কর প্রিভিউ প্রযোজ্য হয়।' : 'Opt-in zero-tax review applies only after deliberate confirmation for spouse, parents, children, or full-blood siblings.'}
            </p>
          </div>
        )}

        <div className="flex items-start gap-2 text-sm text-[#526880] dark:text-slate-300" data-testid="gift-exemption-eligibility-note">
          <Info size={15} className="shrink-0 mt-0.5 text-[#6c3e9e] dark:text-purple-300" />
          <span>
            {isBn ? exemptionState.reasonBn : exemptionState.reasonEn}{' '}
            <a
              href={GIFT_RELATIONSHIP_LAW_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#2c5ead] dark:text-blue-300 underline hover:opacity-80"
              data-testid="gift-exemption-law-link"
            >
              {isBn ? 'আইন দেখুন' : 'Read law'}
            </a>
          </span>
        </div>

        {claimExemption && !exemptionState.eligible && (
          <Alert severity="warning" data-testid="gift-exemption-ineligible-alert">
            {isBn
              ? 'নির্বাচিত সম্পর্কটি এই অব্যাহতি প্রতিষ্ঠা করে না। সাধারণ কর হিসাব (৳ ২০,০০০ মৌলিক ছাড়) প্রযোজ্য থাকবে।'
              : 'The selected relationship does not establish this exemption. The standard estimate remains applicable.'}
          </Alert>
        )}

        {claimExemption && exemptionState.eligible && (
          <div className="p-3.5 rounded-lg border border-[#d6c8eb] dark:border-purple-800 bg-white dark:bg-slate-900 space-y-3" data-testid="gift-exemption-confirm-box">
            {exemptionState.staleConfirmation && (
              <Alert severity="warning" data-testid="gift-exemption-stale-alert">
                {isBn ? 'দাতা, গ্রহীতা, সম্পর্ক বা ঘোষিত ভূমিকা পরিবর্তন হওয়ায় পূর্বের অব্যাহতি নিশ্চিতকরণ বাতিল হয়েছে। অনুগ্রহ করে পুনরায় নিশ্চিত করুন।' : 'Previous exemption confirmation was invalidated because Donor, Donee, Relationship, or Declared Role changed. Re-confirm to apply exemption.'}
              </Alert>
            )}

            <div className="text-sm grid grid-cols-1 sm:grid-cols-2 gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70">
              <div><span className="text-slate-500">{isBn ? 'দাতা:' : 'Donor:'}</span> <strong className="font-mono">{donor ? `${donor.name} (${maskTinForDisplay(donor.tin)})` : '—'}</strong></div>
              <div><span className="text-slate-500">{isBn ? 'গ্রহীতা:' : 'Donee:'}</span> <strong className="font-mono">{donee ? `${donee.name} (${maskTinForDisplay(donee.tin)})` : '—'}</strong></div>
              <div><span className="text-slate-500">{isBn ? 'সম্পর্ক:' : 'Relationship:'}</span> <strong>{relLabel}</strong></div>
              <div><span className="text-slate-500">{isBn ? 'ঘোষিত ভূমিকা:' : 'Declared Role:'}</span> <strong>{getGiftDeclaredRoleLabel(declaredRole, isBn)}</strong></div>
            </div>

            {exemptionState.requiresFullSiblingDeclaration && (
              <AppCheckbox
                id="gift-full-sibling-checkbox"
                data-testid="gift-full-sibling-checkbox"
                checked={fullSiblingConfirmed}
                onChange={(_, c) => onToggleFullSibling(c)}
                label={isBn ? 'আমি ঘোষণা করছি যে দাতা ও গ্রহীতা সহোদর ভাই/বোন (একই পিতা ও মাতা)।' : 'I declare that Donor and Donee are full-blood siblings (same father and mother).'}
              />
            )}

            {exemptionState.confirmationMatches ? (
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300" data-testid="gift-exemption-confirmed-badge">
                <CheckCircle2 size={17} />
                <span>{isBn ? 'অব্যাহতি দাবি নিশ্চিত ও প্রয়োগ করা হয়েছে (বর্তমান দাতা, গ্রহীতা, সম্পর্ক ও ভূমিকার সাথে সামঞ্জস্যপূর্ণ)।' : 'Exemption claim confirmed and applied for the current Donor, Donee, Relationship, and Declared Role.'}</span>
              </div>
            ) : (
              <div className="space-y-2.5">
                <AppCheckbox
                  id="gift-exemption-confirm-checkbox"
                  data-testid="gift-exemption-confirm-checkbox"
                  checked={exemptionConfirmChecked}
                  onChange={(_, c) => onToggleConfirmChecked(c)}
                  label={isBn ? 'উপরের দাতা, গ্রহীতা, সম্পর্ক ও ভূমিকার তথ্যের ভিত্তিতে অব্যাহতি দাবিটি নিশ্চিত করছি।' : 'I verify and deliberately confirm this exemption claim matches the Donor, Donee, Relationship, and Declared Role above.'}
                />
                <AppButton actionType="primary" size="small" disabled={!canConfirm} startIcon={<ShieldCheck size={15} />} onClick={onConfirmExemption} data-testid="gift-confirm-exemption-btn">
                  {isBn ? 'অব্যাহতি দাবি নিশ্চিত করুন' : 'Confirm Exemption Claim'}
                </AppButton>
              </div>
            )}
          </div>
        )}

        {exemptionError && <Alert severity="error" data-testid="gift-exemption-error">{exemptionError}</Alert>}
      </div>
      )}
    </div>
  );
};
