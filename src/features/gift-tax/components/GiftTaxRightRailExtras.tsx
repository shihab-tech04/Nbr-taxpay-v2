import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pencil, RotateCcw, Trash2 } from 'lucide-react';
import { AppButton, AppIconButton } from '../../../design-system/buttons';
import { maskTinForDisplay } from '../../../design-system/forms';
import { maskSelectedPartyName } from '../../../shared/tinDisplay';
import { resolveGiftAssessmentYear } from '../giftTaxDate';
import { canUndoGiftPartyRemoval, formatGiftTaka, getRelationshipLabel } from '../giftTaxLogic';
import { getGiftDeclaredRoleLabel, getGiftExemptionStatusDisplay, resolveDonorZoneCircleDisplay, type GiftDeclaredRole } from '../giftTaxRelationshipEligibility';
import type { GiftPartyRecord, GiftRelationship, GiftTaxCalculation, RemovedPartyUndoState } from '../giftTaxTypes';
import { GiftTaxSlabBreakdown } from './GiftTaxSlabBreakdown';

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
  ownDonorLocked?: boolean;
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
  ownDonorLocked = false,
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
    const resolvedAy = resolveGiftAssessmentYear(assessmentYear, giftDate) ?? (isBn ? 'উপলব্ধ নয়' : 'Unavailable');
    const ratesText = calculation && calculation.appliedRates.length > 0 ? calculation.appliedRates.map((r) => `${r}%`).join(', ') : '0%';
    const exText = getGiftExemptionStatusDisplay(claimExemption, Boolean(calculation?.exemptionApplied), isBn);

    return (
      <div className="space-y-3 pt-3 border-t border-citizen-border" data-testid="gift-tax-payment-summary-rows">
        <dl className="m-0 space-y-2 text-sm">
          <div className="flex justify-between gap-2"><dt className="text-citizen-muted">{isBn ? 'দাতা' : 'Donor'}</dt><dd className="m-0 font-semibold text-right text-citizen-text" data-testid="gift-summary-donor-name">{donor ? maskSelectedPartyName(donor.name) : '—'}</dd></div>
          <div className="flex justify-between gap-2"><dt className="text-citizen-muted">{isBn ? 'দাতার টিআইএন' : 'Donor TIN'}</dt><dd className="m-0 font-mono text-right text-citizen-text">{donor ? maskTinForDisplay(donor.tin) : '—'}</dd></div>
          <div className="flex justify-between gap-2"><dt className="text-citizen-muted">{isBn ? 'দাতার অঞ্চল' : 'Donor Zone'}</dt><dd className={`m-0 text-right ${zoneVerified ? 'text-citizen-text' : 'text-amber-700 dark:text-amber-300 font-medium'}`} data-testid="gift-rail-donor-zone">{zoneText}</dd></div>
          <div className="flex justify-between gap-2"><dt className="text-citizen-muted">{isBn ? 'দাতার সার্কেল' : 'Donor Circle'}</dt><dd className={`m-0 text-right ${circleVerified ? 'text-citizen-text' : 'text-amber-700 dark:text-amber-300 font-medium'}`} data-testid="gift-rail-donor-circle">{circleText}</dd></div>
          <div className="flex justify-between gap-2"><dt className="text-citizen-muted">{isBn ? 'গ্রহীতা' : 'Donee'}</dt><dd className="m-0 font-semibold text-right text-citizen-text" data-testid="gift-summary-donee-name">{donee ? maskSelectedPartyName(donee.name) : '—'}</dd></div>
          <div className="flex justify-between gap-2"><dt className="text-citizen-muted">{isBn ? 'গ্রহীতার টিআইএন' : 'Donee TIN'}</dt><dd className="m-0 font-mono text-right text-citizen-text">{donee ? maskTinForDisplay(donee.tin) : '—'}</dd></div>
          <div className="flex justify-between gap-2"><dt className="text-citizen-muted">{isBn ? 'ট্যাগ / সম্পর্ক' : 'Tag / Relationship'}</dt><dd className="m-0 font-semibold text-right text-citizen-gift-dark">{relText}</dd></div>
          <div className="flex justify-between gap-2"><dt className="text-citizen-muted">{isBn ? 'ঘোষিত ভূমিকা' : 'Declared Role'}</dt><dd className="m-0 text-right text-citizen-text" data-testid="gift-rail-declared-role">{getGiftDeclaredRoleLabel(declaredRole, isBn)}</dd></div>
          <div className="flex justify-between gap-2"><dt className="text-citizen-muted">{isBn ? 'করবর্ষ' : 'Assessment year'}</dt><dd className="m-0 font-mono font-semibold text-right text-citizen-text" data-testid="gift-rail-ay"><output data-testid="gift-details-assessment-year" aria-live="polite">{resolvedAy}</output></dd></div>
          <div className="flex justify-between gap-2"><dt className="text-citizen-muted">{isBn ? 'অব্যাহতি অবস্থা' : 'Exemption'}</dt><dd className="m-0 text-right font-semibold text-citizen-gift-dark">{exText}</dd></div>
          <div className="flex justify-between gap-2"><dt className="text-citizen-muted">{isBn ? 'সীমা / প্রকৃত অব্যাহতি' : 'Limit / Exempted'}</dt><dd className="m-0 font-mono text-right text-emerald-700 dark:text-emerald-400">৳ 20,000 / ৳ {formatGiftTaka(calculation?.actualExemptedAmount ?? 0)}</dd></div>
          <div className="flex justify-between gap-2"><dt className="text-citizen-muted">{isBn ? 'করযোগ্য / প্রযোজ্য হার' : 'Taxable / Rates'}</dt><dd className="m-0 font-mono text-right text-citizen-text">৳ {formatGiftTaka(calculation?.taxableAmount ?? 0)} ({ratesText})</dd></div>
        </dl>

        <div data-testid="gift-rail-slabs-details">
          <GiftTaxSlabBreakdown calculation={calculation ?? null} language={lang} />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3" data-testid="gift-right-rail-parties">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="font-medium text-citizen-muted">{isBn ? 'এই পেমেন্টের দাতা ও গ্রহীতা' : 'Donor & Donee in this Payment'}</span>
        <span data-testid="gift-tax-selected-count" className="font-mono font-bold text-citizen-text">{selectedCount}/2</span>
      </div>

      {undoParty && (
        <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-2">
          <span className="text-sm text-amber-900 dark:text-amber-200 truncate">{!undoCheck.ok ? (isBn ? 'টিআইএন ইতিমধ্যে অন্য পক্ষে যুক্ত' : 'Cannot undo (duplicate TIN)') : (isBn ? `সরানো হয়েছে: ${undoParty.party.name}` : `Removed ${undoParty.party.name}`)}</span>
          <AppButton actionType="secondary" surface="soft" size="medium" disabled={!undoCheck.ok} startIcon={<RotateCcw size={13} />} onClick={onUndoRemove} data-testid="gift-rail-undo-btn" sx={{ minHeight: 44 }}>{isBn ? 'পূর্বাবস্থায়' : 'Undo'}</AppButton>
        </div>
      )}

      <section className="space-y-1.5" data-testid="gift-rail-donor">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-citizen-primary">{isBn ? 'দাতা' : 'Donor'}</span>
          <div className="flex items-center gap-1">
            <span className="text-sm font-semibold text-citizen-muted">{donor ? (isBn ? 'যোগ হয়েছে' : 'Added') : (isBn ? 'অপেক্ষমাণ' : 'Pending')}</span>
            {donor && !ownDonorLocked && (
              <>
                <AppIconButton size="small" aria-label={isBn ? 'দাতা সম্পাদনা' : 'Edit Donor'} onClick={() => onEditParty('donor')} data-testid="gift-rail-edit-donor"><Pencil size={14} /></AppIconButton>
                <AppIconButton size="small" intent="destructive" aria-label={isBn ? 'দাতা সরান' : 'Remove Donor'} onClick={() => onRemoveParty('donor')} data-testid="gift-rail-remove-donor"><Trash2 size={14} /></AppIconButton>
              </>
            )}
          </div>
        </div>
        {donor ? (
          <div className="p-3 rounded-xl bg-citizen-surface border border-citizen-border border-l-[3px] border-l-citizen-primary" data-testid="gift-rail-donor-card">
            <div className="text-sm font-semibold text-citizen-text break-words" data-testid="gift-masked-name-donor">{maskSelectedPartyName(donor.name)}</div>
            <div className="text-sm font-mono text-citizen-muted">{maskTinForDisplay(donor.tin)}</div>
          </div>
        ) : (
          <div className="p-3 rounded-xl border border-dashed border-citizen-border bg-citizen-surface text-sm text-citizen-muted">{isBn ? 'এখনো দাতা যোগ করা হয়নি' : 'No Donor added yet'}</div>
        )}
      </section>

      <section className="space-y-1.5" data-testid="gift-rail-donee">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-citizen-gift">{isBn ? 'গ্রহীতা' : 'Donee'}</span>
          <div className="flex items-center gap-1">
            <span className="text-sm font-semibold text-citizen-muted">{donee ? (isBn ? 'যোগ হয়েছে' : 'Added') : (isBn ? 'অপেক্ষমাণ' : 'Pending')}</span>
            {donee && (
              <>
                <AppIconButton size="small" aria-label={isBn ? 'গ্রহীতা সম্পাদনা' : 'Edit Donee'} onClick={() => onEditParty('donee')} data-testid="gift-rail-edit-donee"><Pencil size={14} /></AppIconButton>
                <AppIconButton size="small" intent="destructive" aria-label={isBn ? 'গ্রহীতা সরান' : 'Remove Donee'} onClick={() => onRemoveParty('donee')} data-testid="gift-rail-remove-donee"><Trash2 size={14} /></AppIconButton>
              </>
            )}
          </div>
        </div>
        {donee ? (
          <div className="p-3 rounded-xl bg-citizen-surface border border-citizen-border border-l-[3px] border-l-citizen-gift" data-testid="gift-rail-donee-card">
            <div className="text-sm font-semibold text-citizen-text break-words" data-testid="gift-masked-name-donee">{maskSelectedPartyName(donee.name)}</div>
            <div className="text-sm font-mono text-citizen-muted">{maskTinForDisplay(donee.tin)}</div>
            {(relationship || relationshipTag) && <div className="text-sm text-citizen-gift-dark mt-1 break-words">{relText}</div>}
          </div>
        ) : (
          <div className="p-3 rounded-xl border border-dashed border-citizen-border bg-citizen-surface text-sm text-citizen-muted">{isBn ? 'এখনো গ্রহীতা যোগ করা হয়নি' : 'No Donee added yet'}</div>
        )}
      </section>
    </div>
  );
};
