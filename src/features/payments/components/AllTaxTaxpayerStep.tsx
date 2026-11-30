import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, ShieldCheck, Users } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { formatBeneficiaryDisplayTag } from '../../../shared/beneficiaryUtils';
import type { Beneficiary, BeneficiaryList } from '../../../types/tax';
import type { SelectedTaxpayerEntry } from '../allTaxRowLogic';
import { AllTaxOwnAndSavedTaxpayers } from './AllTaxOwnAndSavedTaxpayers';
import { AllTaxTinLookupCard } from './AllTaxTinLookupCard';

interface AllTaxTaxpayerStepProps {
  isAuthenticated: boolean;
  userTin: string;
  userName: string;
  userCircle?: string;
  userTaxpayerType?: string;
  automaticScope: 'own' | 'facilitation';
  beneficiaries: readonly Beneficiary[];
  beneficiaryLists?: readonly BeneficiaryList[];
  selectedTaxpayers: readonly SelectedTaxpayerEntry[];
  onChangeSelectedTaxpayers: (next: SelectedTaxpayerEntry[]) => void;
  onRequestRemoveTaxpayer: (tin: string) => void;
  onRequestRemoveTaxpayers?: (tins: string[]) => void;
  onSaveNewBeneficiary?: (b: Omit<Beneficiary, 'id' | 'createdAt'>) => void;
  onManageBeneficiaries: () => void;
  onNext: () => void;
  hideInlineFooter?: boolean;
}

export const AllTaxTaxpayerStep: React.FC<AllTaxTaxpayerStepProps> = ({
  isAuthenticated, userTin, userName, userCircle = 'Circle-10', userTaxpayerType = 'Individual',
  automaticScope, beneficiaries, beneficiaryLists = [], selectedTaxpayers, onChangeSelectedTaxpayers, onRequestRemoveTaxpayer, onRequestRemoveTaxpayers,
  onSaveNewBeneficiary, onManageBeneficiaries, onNext, hideInlineFooter = false,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const [errorMsg, setErrorMsg] = useState('');

  const handleToggleAllBeneficiaries = (checked: boolean, targets: readonly Beneficiary[] = beneficiaries) => {
    setErrorMsg('');
    if (checked) {
      const merged = [...selectedTaxpayers];
      targets.forEach((b) => {
        if (!merged.some((tp) => tp.tin === b.tin)) {
          merged.push({ tin: b.tin, name: b.name.trim() || formatBeneficiaryDisplayTag(b, t), source: 'beneficiary', beneficiaryId: b.id });
        }
      });
      onChangeSelectedTaxpayers(merged);
      return;
    }
    const targetTins = new Set(targets.map((b) => b.tin));
    const selectedBenTins = selectedTaxpayers
      .filter((tp) => targetTins.has(tp.tin))
      .map((tp) => tp.tin);
    if (selectedBenTins.length === 0) return;
    if (onRequestRemoveTaxpayers) onRequestRemoveTaxpayers(selectedBenTins);
    else onChangeSelectedTaxpayers(selectedTaxpayers.filter((tp) => !selectedBenTins.includes(tp.tin)));
  };

  const handleToggleBeneficiary = (b: Beneficiary, checked: boolean) => {
    setErrorMsg('');
    if (checked) {
      if (!selectedTaxpayers.some((tp) => tp.tin === b.tin)) {
        onChangeSelectedTaxpayers([...selectedTaxpayers, { tin: b.tin, name: b.name.trim() || formatBeneficiaryDisplayTag(b, t), source: 'beneficiary', beneficiaryId: b.id }]);
      }
      return;
    }
    onRequestRemoveTaxpayer(b.tin);
  };

  const scopeLabel = selectedTaxpayers.length === 0
    ? (isBn ? 'স্বয়ংক্রিয় পরিধি নির্ধারণ' : 'Automatic Payment Scope')
    : automaticScope === 'facilitation'
      ? (isBn ? `স্বয়ংক্রিয় পরিধি: সহায়তা / একাধিক করদাতা (${selectedTaxpayers.length})` : `Automatic Scope: Facilitation / Multi-Taxpayer (${selectedTaxpayers.length})`)
      : (isBn ? 'স্বয়ংক্রিয় পরিধি: একক করদাতা' : 'Automatic Scope: Single Taxpayer Liability');

  return (
    <div data-testid="alltax-taxpayer-step" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e0e7f1] dark:border-slate-800 pb-3.5">
        <div className="flex items-center gap-2">
          <Users className="text-[#2d5eac]" size={20} />
          <h3 className="text-base font-bold text-[#17243c] dark:text-white m-0">
            {isBn ? 'করদাতার তথ্য' : 'Taxpayer Information'}
          </h3>
        </div>
        <span data-testid="alltax-auto-scope-badge" className="text-sm font-semibold text-[#2358a5] dark:text-blue-200 inline-flex items-center gap-1.5">
          <ShieldCheck size={15} />{scopeLabel}
        </span>
      </div>

      {errorMsg && <div role="alert" className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 text-sm text-rose-700">{errorMsg}</div>}

      {isAuthenticated && (
        <AllTaxOwnAndSavedTaxpayers
          userTin={userTin} userName={userName} userCircle={userCircle} userTaxpayerType={userTaxpayerType}
          beneficiaries={beneficiaries} beneficiaryLists={beneficiaryLists} selectedTaxpayers={selectedTaxpayers}
          onAddSelf={() => { setErrorMsg(''); if (!selectedTaxpayers.some((tp) => tp.tin === userTin)) onChangeSelectedTaxpayers([{ tin: userTin, name: userName, source: 'self' }, ...selectedTaxpayers]); }}
          onToggleBeneficiary={handleToggleBeneficiary} onToggleAllBeneficiaries={handleToggleAllBeneficiaries}
          onRequestRemoveTaxpayer={onRequestRemoveTaxpayer} onManageBeneficiaries={onManageBeneficiaries}
        />
      )}

      <AllTaxTinLookupCard
        isAuthenticated={isAuthenticated} userTin={userTin} beneficiaries={beneficiaries} selectedTaxpayers={selectedTaxpayers}
        onAddTaxpayer={(entry) => { if (!selectedTaxpayers.some((tp) => tp.tin === entry.tin)) onChangeSelectedTaxpayers([...selectedTaxpayers, entry]); }}
        onSaveNewBeneficiary={onSaveNewBeneficiary} onErrorMsg={setErrorMsg}
      />

      {!hideInlineFooter && (
        <div className="flex justify-end pt-3 border-t border-[#e0e7f1] dark:border-slate-800">
          <AppButton
            data-testid="alltax-continue-heads-btn"
            actionType="primary"
            endIcon={<ArrowRight size={16} />}
            sx={{ minHeight: 45, px: 3, borderRadius: '9px', bgcolor: '#2d5eac', '&:hover': { bgcolor: '#194780' }, width: { xs: '100%', sm: 'auto' } }}
            onClick={() => {
              if (selectedTaxpayers.length === 0) { setErrorMsg(isBn ? 'অনুগ্রহ করে অন্তত একজন করদাতা যুক্ত করুন।' : 'Add or select at least one taxpayer TIN before continuing.'); return; }
              setErrorMsg(''); onNext();
            }}
          >
            {isBn ? 'কর খাত নির্বাচনে এগিয়ে যান' : 'Continue to Payment Head'}
          </AppButton>
        </div>
      )}
    </div>
  );
};
