import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pencil, RotateCcw, Trash2 } from 'lucide-react';
import { AppButton, AppIconButton } from '../../../design-system/buttons';
import { maskTinForDisplay } from '../../../design-system/forms';
import { resolveGiftAssessmentYear } from '../giftTaxDate';
import { canUndoGiftPartyRemoval, formatGiftTaka, getRelationshipLabel } from '../giftTaxLogic';
import { getGiftDeclaredRoleLabel, resolveDonorZoneCircleDisplay, type GiftDeclaredRole } from '../giftTaxRelationshipEligibility';
import type { GiftPartyRecord, GiftRelationship, GiftTaxCalculation, RemovedPartyUndoState } from '../giftTaxTypes';

interface GiftTaxRightRailExtrasProps {
  stage?: 1 | 2 | 3;
  donor: GiftPartyRecord | null;
  donee: GiftPartyRecord | null;
  relationship: GiftRelationship | '';
  relationshipTag: string;
  giftDate?: string;
  assessmentYear?: string;
  declaredRole?: GiftDeclaredRole;
  claimExemption?: boolean;
  undoParty: RemovedPartyUndoState | null;
  calculation?: GiftTaxCalculation;
  onEditParty: (role: 'donor' | 'donee') => void;
  onRemoveParty: (role: 'donor' | 'donee') => void;
  onUndoRemove: () => void;
}

export const GiftTaxRightRailExtras: React.FC<GiftTaxRightRailExtrasProps> = ({
  stage = 1,
  donor,
  donee,
  relationship,
  relationshipTag,
  giftDate,
  assessmentYear,
  declaredRole = 'donor',
  claimExemption = false,
  undoParty,
  calculation,
  onEditParty,
  onRemoveParty,
  onUndoRemove,
}) => {
  const { i18n } = useTranslation();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const isBn = lang === 'bn';
  const undoCheck = canUndoGiftPartyRemoval(undoParty, donor, donee);
  const selectedCount = Number(Boolean(donor)) + Number(Boolean(donee));
  const relText = relationship
    ? `${getRelationshipLabel(relationship, lang)}${relationship === 'Others' && relationshipTag.trim() ? ` (${relationshipTag.trim()})` : ''}`
    : '—';

  if (stage >= 2) {
    const { zoneText, zoneVerified, circleText, circleVerified } = resolveDonorZoneCircleDisplay(donor, isBn);
    const resolvedAy = resolveGiftAssessmentYear(assessmentYear, giftDate);
    const ratesText = calculation && calculation.appliedRates.length > 0 ? calculation.appliedRates.map((r) => `${r}%`).join(', ') : '0%';
    const exText = calculation?.exemptionApplied
      ? (isBn ? 'নিশ্চিতকৃত (প্রযোজ্য)' : 'Confirmed (Applied)')
      : claimExemption
        ? (isBn ? 'দাবিকৃত (অনিশ্চিত)' : 'Pending confirmation')
        : (isBn ? 'দাবি করা হয়নি' : 'Not claimed');

    return (
      <div className="space-y-3 pt-3 border-t border-[#dfe7f1] dark:border-slate-800" data-testid="gift-tax-payment-summary-rows">
        <dl className="m-0 space-y-2 text-sm">
          <div className="flex justify-between gap-2"><dt className="text-[#586b84] dark:text-slate-400">{isBn ? 'দাতা' : 'Donor'}</dt><dd className="m-0 font-semibold text-right text-[#17243c] dark:text-white">{donor?.name ?? '—'}</dd></div>
          <div className="flex justify-between gap-2"><dt className="text-[#586b84] dark:text-slate-400">{isBn ? 'দাতার টিআইএন' : 'Donor TIN'}</dt><dd className="m-0 font-mono text-right text-[#17243c] dark:text-white">{donor ? maskTinForDisplay(donor.tin) : '—'}</dd></div>
          <div className="flex justify-between gap-2"><dt className="text-[#586b84] dark:text-slate-400">{isBn ? 'দাতার অঞ্চল' : 'Donor Zone'}</dt><dd className={`m-0 text-right ${zoneVerified ? 'text-[#17243c] dark:text-white' : 'text-amber-700 dark:text-amber-300 font-medium'}`} data-testid="gift-rail-donor-zone">{zoneText}</dd></div>
          <div className="flex justify-between gap-2"><dt className="text-[#586b84] dark:text-slate-400">{isBn ? 'দাতার সার্কেল' : 'Donor Circle'}</dt><dd className={`m-0 text-right ${circleVerified ? 'text-[#17243c] dark:text-white' : 'text-amber-700 dark:text-amber-300 font-medium'}`} data-testid="gift-rail-donor-circle">{circleText}</dd></div>
          <div className="flex justify-between gap-2"><dt className="text-[#586b84] dark:text-slate-400">{isBn ? 'গ্রহীতা' : 'Donee'}</dt><dd className="m-0 font-semibold text-right text-[#17243c] dark:text-white">{donee?.name ?? '—'}</dd></div>
          <div className="flex justify-between gap-2"><dt className="text-[#586b84] dark:text-slate-400">{isBn ? 'গ্রহীতার টিআইএন' : 'Donee TIN'}</dt><dd className="m-0 font-mono text-right text-[#17243c] dark:text-white">{donee ? maskTinForDisplay(donee.tin) : '—'}</dd></div>
          <div className="flex justify-between gap-2"><dt className="text-[#586b84] dark:text-slate-400">{isBn ? 'ট্যাগ / সম্পর্ক' : 'Tag / Relationship'}</dt><dd className="m-0 font-semibold text-right text-[#63438e] dark:text-purple-300">{relText}</dd></div>
          <div className="flex justify-between gap-2"><dt className="text-[#586b84] dark:text-slate-400">{isBn ? 'ঘোষিত ভূমিকা' : 'Declared Role'}</dt><dd className="m-0 text-right text-[#17243c] dark:text-white" data-testid="gift-rail-declared-role">{getGiftDeclaredRoleLabel(declaredRole, isBn)}</dd></div>
          <div className="flex justify-between gap-2"><dt className="text-[#586b84] dark:text-slate-400">{isBn ? 'নমুনা করবর্ষ (AY)' : 'Sample AY'}</dt><dd className="m-0 font-mono font-semibold text-right text-[#17243c] dark:text-white" data-testid="gift-rail-ay">{resolvedAy}</dd></div>
          <div className="flex justify-between gap-2"><dt className="text-[#586b84] dark:text-slate-400">{isBn ? 'অব্যাহতি অবস্থা' : 'Exemption'}</dt><dd className="m-0 text-right font-semibold text-[#6c3e9e] dark:text-purple-300">{exText}</dd></div>
          <div className="flex justify-between gap-2"><dt className="text-[#586b84] dark:text-slate-400">{isBn ? 'সীমা / প্রকৃত অব্যাহতি' : 'Limit / Exempted'}</dt><dd className="m-0 font-mono text-right text-emerald-700 dark:text-emerald-400">৳ 20,000 / ৳ {formatGiftTaka(calculation?.actualExemptedAmount ?? 0)}</dd></div>
          <div className="flex justify-between gap-2"><dt className="text-[#586b84] dark:text-slate-400">{isBn ? 'করযোগ্য / প্রযোজ্য হার' : 'Taxable / Rates'}</dt><dd className="m-0 font-mono text-right text-[#17243c] dark:text-white">৳ {formatGiftTaka(calculation?.taxableAmount ?? 0)} ({ratesText})</dd></div>
        </dl>

        {calculation && calculation.giftAmount > 0 && (
          <details className="p-2.5 rounded-lg bg-[#f0f4f9] dark:bg-slate-800 text-xs space-y-1.5" data-testid="gift-rail-slabs-details">
            <summary className="font-semibold text-[#2c5ead] dark:text-blue-300 cursor-pointer select-none">
              {isBn ? 'কর স্লাব ও ব্র্যাকেট বিস্তারিত' : 'Tax Slab Breakdown Details'}
            </summary>
            {calculation.brackets.length > 0 ? (
              <div className="pt-2 space-y-1 font-mono divide-y divide-slate-200 dark:divide-slate-700">
                {calculation.brackets.map((b) => (
                  <div key={b.id} className="pt-1 flex justify-between gap-2 text-slate-700 dark:text-slate-300">
                    <span>{isBn ? b.labelBn : b.labelEn}</span>
                    <strong>৳ {formatGiftTaka(b.taxAmount)}</strong>
                  </div>
                ))}
              </div>
            ) : (
              <p className="pt-1.5 m-0 text-slate-600 dark:text-slate-300">
                {calculation.exemptionApplied
                  ? (isBn ? 'নিশ্চিতকৃত অব্যাহতির কারণে প্রযোজ্য করযোগ্য স্লাব শূন্য (৳ ০)।' : 'Taxable slab is ৳ 0 due to confirmed close-family exemption.')
                  : (isBn ? 'দানের পরিমাণ ২০,০০০ টাকার মৌলিক ছাড় সীমার মধ্যে (৳ ০)।' : 'Gift amount is within the ৳ 20,000 basic allowance (৳ 0 tax).')}
              </p>
            )}
          </details>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3" data-testid="gift-right-rail-parties">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="font-medium text-[#526880] dark:text-slate-400">{isBn ? 'এই পেমেন্টের দাতা ও গ্রহীতা' : 'Donor & Donee in this Payment'}</span>
        <span data-testid="gift-tax-selected-count" className="font-mono font-bold text-[#22354d] dark:text-slate-200">{selectedCount}/2</span>
      </div>

      {undoParty && (
        <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-2">
          <span className="text-sm text-amber-900 dark:text-amber-200 truncate">{!undoCheck.ok ? (isBn ? 'টিআইএন ইতিমধ্যে অন্য পক্ষে যুক্ত' : 'Cannot undo (duplicate TIN)') : (isBn ? `সরানো হয়েছে: ${undoParty.party.name}` : `Removed ${undoParty.party.name}`)}</span>
          <AppButton actionType="secondary" surface="soft" size="small" disabled={!undoCheck.ok} startIcon={<RotateCcw size={13} />} onClick={onUndoRemove} data-testid="gift-rail-undo-btn">{isBn ? 'পূর্বাবস্থায়' : 'Undo'}</AppButton>
        </div>
      )}

      <section className="space-y-1.5" data-testid="gift-rail-donor">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-[#2c5ead] dark:text-blue-300">{isBn ? 'দাতা' : 'Donor'}</span>
          <div className="flex items-center gap-1">
            <span className="text-xs font-semibold text-[#526880] dark:text-slate-400">{donor ? (isBn ? 'যোগ হয়েছে' : 'Added') : (isBn ? 'অপেক্ষমাণ' : 'Pending')}</span>
            {donor && (
              <>
                <AppIconButton size="small" aria-label={isBn ? 'দাতা সম্পাদনা' : 'Edit Donor'} onClick={() => onEditParty('donor')} data-testid="gift-rail-edit-donor"><Pencil size={14} /></AppIconButton>
                <AppIconButton size="small" intent="destructive" aria-label={isBn ? 'দাতা সরান' : 'Remove Donor'} onClick={() => onRemoveParty('donor')} data-testid="gift-rail-remove-donor"><Trash2 size={14} /></AppIconButton>
              </>
            )}
          </div>
        </div>
        {donor ? (
          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-[#dbe3ef] dark:border-slate-700 border-l-[3px] border-l-[#2c5ead]" data-testid="gift-rail-donor-card">
            <div className="text-sm font-semibold text-[#17243c] dark:text-white break-words">{donor.name}</div>
            <div className="text-sm font-mono text-[#68788e] dark:text-slate-400">{maskTinForDisplay(donor.tin)}</div>
          </div>
        ) : (
          <div className="p-3 rounded-xl border border-dashed border-[#dbe3ef] dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-[#657890] dark:text-slate-400">{isBn ? 'এখনো দাতা যোগ করা হয়নি' : 'No Donor added yet'}</div>
        )}
      </section>

      <section className="space-y-1.5" data-testid="gift-rail-donee">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-[#8251b4] dark:text-purple-300">{isBn ? 'গ্রহীতা' : 'Donee'}</span>
          <div className="flex items-center gap-1">
            <span className="text-xs font-semibold text-[#526880] dark:text-slate-400">{donee ? (isBn ? 'যোগ হয়েছে' : 'Added') : (isBn ? 'অপেক্ষমাণ' : 'Pending')}</span>
            {donee && (
              <>
                <AppIconButton size="small" aria-label={isBn ? 'গ্রহীতা সম্পাদনা' : 'Edit Donee'} onClick={() => onEditParty('donee')} data-testid="gift-rail-edit-donee"><Pencil size={14} /></AppIconButton>
                <AppIconButton size="small" intent="destructive" aria-label={isBn ? 'গ্রহীতা সরান' : 'Remove Donee'} onClick={() => onRemoveParty('donee')} data-testid="gift-rail-remove-donee"><Trash2 size={14} /></AppIconButton>
              </>
            )}
          </div>
        </div>
        {donee ? (
          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-[#dbe3ef] dark:border-slate-700 border-l-[3px] border-l-[#8251b4]" data-testid="gift-rail-donee-card">
            <div className="text-sm font-semibold text-[#17243c] dark:text-white break-words">{donee.name}</div>
            <div className="text-sm font-mono text-[#68788e] dark:text-slate-400">{maskTinForDisplay(donee.tin)}</div>
            {(relationship || relationshipTag) && <div className="text-sm text-[#63438e] dark:text-purple-300 mt-1 break-words">{relText}</div>}
          </div>
        ) : (
          <div className="p-3 rounded-xl border border-dashed border-[#dbe3ef] dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-[#657890] dark:text-slate-400">{isBn ? 'এখনো গ্রহীতা যোগ করা হয়নি' : 'No Donee added yet'}</div>
        )}
      </section>
    </div>
  );
};
