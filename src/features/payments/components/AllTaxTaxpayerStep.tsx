import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, ShieldCheck, Trash2, Users } from 'lucide-react';
import { AppButton, AppIconButton } from '../../../design-system/buttons';
import { maskTinForDisplay } from '../../../design-system/forms';
import { formatBeneficiaryDisplayTag } from '../../../shared/beneficiaryUtils';
import type { Beneficiary } from '../../../types/tax';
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
  selectedTaxpayers: readonly SelectedTaxpayerEntry[];
  onChangeSelectedTaxpayers: (next: SelectedTaxpayerEntry[]) => void;
  onRequestRemoveTaxpayer: (tin: string) => void;
  onRequestRemoveTaxpayers?: (tins: string[]) => void;
  onSaveNewBeneficiary?: (b: Omit<Beneficiary, 'id' | 'createdAt'>) => void;
  onManageBeneficiaries: () => void;
  onNext: () => void;
}

export const AllTaxTaxpayerStep: React.FC<AllTaxTaxpayerStepProps> = ({
  isAuthenticated, userTin, userName, userCircle = 'Circle-10', userTaxpayerType = 'Individual',
  automaticScope, beneficiaries, selectedTaxpayers, onChangeSelectedTaxpayers, onRequestRemoveTaxpayer, onRequestRemoveTaxpayers,
  onSaveNewBeneficiary, onManageBeneficiaries, onNext,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const [errorMsg, setErrorMsg] = useState('');

  const handleToggleAllBeneficiaries = (checked: boolean) => {
    setErrorMsg('');
    if (checked) {
      const merged = [...selectedTaxpayers];
      beneficiaries.forEach((b) => {
        if (!merged.some((tp) => tp.tin === b.tin)) {
          merged.push({ tin: b.tin, name: b.name.trim() || formatBeneficiaryDisplayTag(b, t), source: 'beneficiary', beneficiaryId: b.id });
        }
      });
      onChangeSelectedTaxpayers(merged);
      return;
    }
    const selectedBenTins = selectedTaxpayers
      .filter((tp) => beneficiaries.some((b) => b.tin === tp.tin))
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
    <div data-testid="alltax-taxpayer-step" className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex items-center gap-2"><Users className="text-teal-700" size={20} /><h3 className="text-lg font-bold m-0">{isBn ? 'করদাতার তথ্য' : 'Taxpayer Information'}</h3></div>
        <span data-testid="alltax-auto-scope-badge" className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-sm font-semibold text-teal-800 dark:text-teal-200">
          <ShieldCheck size={15} />{scopeLabel}
        </span>
      </div>

      {errorMsg && <div role="alert" className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 text-sm text-rose-700">{errorMsg}</div>}

      {isAuthenticated && (
        <AllTaxOwnAndSavedTaxpayers
          userTin={userTin} userName={userName} userCircle={userCircle} userTaxpayerType={userTaxpayerType}
          beneficiaries={beneficiaries} selectedTaxpayers={selectedTaxpayers}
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

      {selectedTaxpayers.length > 0 && (
        <div data-testid="selected-taxpayers-list" className="space-y-2">
          <p className="text-base font-semibold text-slate-700 dark:text-slate-200 m-0">{isBn ? `নির্বাচিত করদাতা (${selectedTaxpayers.length})` : `Selected Taxpayers (${selectedTaxpayers.length})`}</p>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
            {selectedTaxpayers.map((tp) => (
              <div key={tp.tin} className="flex items-center justify-between px-4 py-2.5 min-h-[48px] text-sm">
                <div><strong className="text-base text-slate-900 dark:text-white">{tp.name}</strong><span className="ml-2 font-mono text-slate-600 dark:text-slate-300">{maskTinForDisplay(tp.tin)}</span></div>
                <AppIconButton size="small" intent="destructive" aria-label={isBn ? `${tp.name} সরান` : `Remove taxpayer ${maskTinForDisplay(tp.tin)}`} data-testid={`alltax-remove-taxpayer-${tp.tin}`} onClick={() => onRequestRemoveTaxpayer(tp.tin)}><Trash2 size={16} /></AppIconButton>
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
