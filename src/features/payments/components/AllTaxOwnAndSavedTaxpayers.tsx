import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, Plus, Settings2, Trash2, UserCheck } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { AppSearchField, maskTinForDisplay } from '../../../design-system/forms';
import { AppCheckbox } from '../../../design-system/selection';
import { formatBeneficiaryDisplayTag } from '../../../shared/beneficiaryUtils';
import type { Beneficiary } from '../../../types/tax';
import type { SelectedTaxpayerEntry } from '../allTaxRowLogic';

interface AllTaxOwnAndSavedTaxpayersProps {
  userTin: string;
  userName: string;
  userCircle: string;
  userTaxpayerType: string;
  beneficiaries: readonly Beneficiary[];
  selectedTaxpayers: readonly SelectedTaxpayerEntry[];
  onAddSelf: () => void;
  onToggleBeneficiary: (beneficiary: Beneficiary, checked: boolean) => void;
  onToggleAllBeneficiaries: (checked: boolean) => void;
  onRequestRemoveTaxpayer: (tin: string) => void;
  onManageBeneficiaries: () => void;
}

export const AllTaxOwnAndSavedTaxpayers: React.FC<AllTaxOwnAndSavedTaxpayersProps> = ({
  userTin,
  userName,
  userCircle,
  userTaxpayerType,
  beneficiaries,
  selectedTaxpayers,
  onAddSelf,
  onToggleBeneficiary,
  onToggleAllBeneficiaries,
  onRequestRemoveTaxpayer,
  onManageBeneficiaries,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const [benFilter, setBenFilter] = useState('');

  const isSelfSelected = selectedTaxpayers.some((tp) => tp.tin === userTin);
  const filteredBeneficiaries = useMemo(() => {
    const q = benFilter.trim().toLowerCase();
    if (!q) return beneficiaries;
    return beneficiaries.filter((b) =>
      b.name.toLowerCase().includes(q) ||
      b.relationship.toLowerCase().includes(q) ||
      (b.relationshipNote?.toLowerCase().includes(q) ?? false) ||
      maskTinForDisplay(b.tin).toLowerCase().includes(q) ||
      b.tin.includes(q)
    );
  }, [benFilter, beneficiaries]);

  const allSelected = beneficiaries.length > 0 && beneficiaries.every((b) => selectedTaxpayers.some((tp) => tp.tin === b.tin));
  const someSelected = beneficiaries.some((b) => selectedTaxpayers.some((tp) => tp.tin === b.tin));

  return (
    <div className="space-y-4">
      <div
        data-testid="alltax-own-taxpayer-card"
        className="p-4 rounded-xl bg-teal-50/60 dark:bg-teal-950/25 border border-teal-200 dark:border-teal-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 text-xs font-bold text-teal-800 dark:text-teal-200">
            <UserCheck size={16} />
            <span>{isBn ? 'নিজস্ব করদাতা প্রোফাইল' : 'Signed-In Taxpayer Profile'}</span>
          </div>
          <div className="text-sm font-semibold text-slate-900 dark:text-white break-words">{userName}</div>
          <div className="text-xs font-mono text-slate-600 dark:text-slate-300">
            TIN: {maskTinForDisplay(userTin)} · {userCircle} · {userTaxpayerType}
          </div>
        </div>
        {isSelfSelected ? (
          <AppButton data-testid="alltax-toggle-own-btn" actionType="secondary" intent="destructive" surface="soft" size="small" startIcon={<Trash2 size={14} />} onClick={() => onRequestRemoveTaxpayer(userTin)}>
            {isBn ? 'সরিয়ে ফেলুন' : 'Remove Self'}
          </AppButton>
        ) : (
          <AppButton data-testid="alltax-toggle-own-btn" actionType="primary" size="small" startIcon={<Plus size={14} />} onClick={onAddSelf}>
            {isBn ? 'নিজেকে যুক্ত করুন' : 'Include Self'}
          </AppButton>
        )}
      </div>

      <div
        data-testid="alltax-saved-beneficiaries-card"
        className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} className="text-teal-700 dark:text-teal-300" />
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200 m-0">
              {isBn ? `সংরক্ষিত বেনিফিশিয়ারি (${beneficiaries.length})` : `Saved Beneficiaries (${beneficiaries.length})`}
            </h4>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {beneficiaries.length > 0 && (
              <AppCheckbox
                data-testid="facilitation-select-all-beneficiaries"
                checked={allSelected}
                indeterminate={!allSelected && someSelected}
                onChange={(_, checked) => onToggleAllBeneficiaries(checked)}
                label={isBn ? 'সব নির্বাচন' : 'Select All'}
              />
            )}
            <AppButton
              data-testid="alltax-manage-beneficiary-btn"
              actionType="secondary"
              surface="outlined"
              size="small"
              startIcon={<Settings2 size={14} />}
              onClick={onManageBeneficiaries}
            >
              {isBn ? 'বেনিফিশিয়ারি পরিচালনা' : 'Manage Beneficiary'}
            </AppButton>
          </div>
        </div>

        {beneficiaries.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 m-0">
            {isBn
              ? 'কোনো সংরক্ষিত বেনিফিশিয়ারি নেই। নিচের টিআইএন অনুসন্ধান ব্যবহার করুন বা বেনিফিশিয়ারি পরিচালনা খুলুন।'
              : 'No saved beneficiaries yet. Search by 12-digit TIN below or open Manage Beneficiary.'}
          </p>
        ) : (
          <>
            {beneficiaries.length > 2 && (
              <AppSearchField
                label={isBn ? 'বেনিফিশিয়ারি খুঁজুন' : 'Filter saved beneficiaries'}
                value={benFilter}
                onChange={(e) => setBenFilter(e.target.value)}
                onClear={() => setBenFilter('')}
              />
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {filteredBeneficiaries.map((b) => {
                const tag = formatBeneficiaryDisplayTag(b, t);
                const masked = maskTinForDisplay(b.tin);
                const label = b.name.trim() ? `${b.name.trim()} · ${tag} (${masked})` : `${tag} (${masked})`;
                const checked = selectedTaxpayers.some((tp) => tp.tin === b.tin);
                return (
                  <AppCheckbox
                    key={b.id}
                    data-testid={`alltax-beneficiary-checkbox-${b.tin}`}
                    checked={checked}
                    onChange={(_, c) => onToggleBeneficiary(b, c)}
                    label={label}
                  />
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
