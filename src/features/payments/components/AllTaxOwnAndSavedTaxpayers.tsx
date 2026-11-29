import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, Settings2, UserCheck } from 'lucide-react';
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
        className={`p-4 rounded-xl border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          isSelfSelected
            ? 'bg-[#f4f8fe] dark:bg-blue-950/30 border-[#2d5eac] dark:border-blue-700'
            : 'bg-white dark:bg-slate-900 border-[#dbe3ef] dark:border-slate-800'
        }`}
      >
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 text-base font-bold text-[#2358a5] dark:text-blue-200">
            <UserCheck size={17} />
            <span>{isBn ? 'আপনার নিজের করদাতা প্রোফাইল' : 'Own Taxpayer Profile'}</span>
          </div>
          <div className="text-base font-semibold text-[#17243c] dark:text-white break-words">{userName}</div>
          <div className="text-sm font-mono text-[#5c6d84] dark:text-slate-300">
            TIN: {maskTinForDisplay(userTin)} · {userCircle} · {userTaxpayerType}
          </div>
        </div>
        <AppCheckbox
          size="medium"
          data-testid="alltax-own-taxpayer-checkbox"
          checked={isSelfSelected}
          onChange={(_, checked) => (checked ? onAddSelf() : onRequestRemoveTaxpayer(userTin))}
          label={<span className="text-base font-semibold">{isBn ? 'নিজের জন্য পরিশোধ করুন' : 'Select own taxpayer'}</span>}
        />
      </div>

      <div
        data-testid="alltax-saved-beneficiaries-card"
        className="p-4 rounded-xl bg-[#fafbfc] dark:bg-slate-800/60 border border-[#dbe3ef] dark:border-slate-800 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={17} className="text-[#2d5eac] dark:text-blue-300" />
            <h4 className="text-base font-bold text-[#17243c] dark:text-slate-100 m-0">
              {isBn ? `সংরক্ষিত বেনিফিশিয়ারি (${beneficiaries.length})` : `Saved Beneficiaries (${beneficiaries.length})`}
            </h4>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {beneficiaries.length > 0 && (
              <AppCheckbox
                size="medium"
                data-testid="facilitation-select-all-beneficiaries"
                checked={allSelected}
                indeterminate={!allSelected && someSelected}
                onChange={(_, checked) => onToggleAllBeneficiaries(checked)}
                label={<span className="text-sm font-semibold">{isBn ? 'সব নির্বাচন' : 'Select All'}</span>}
              />
            )}
            <AppButton
              data-testid="alltax-manage-beneficiary-btn"
              actionType="secondary"
              surface="outlined"
              size="medium"
              startIcon={<Settings2 size={15} />}
              onClick={onManageBeneficiaries}
              sx={{ minHeight: 38, px: 1.5, py: 0.5 }}
            >
              {isBn ? 'বেনিফিশিয়ারি পরিচালনা' : 'Manage Beneficiary'}
            </AppButton>
          </div>
        </div>

        {beneficiaries.length === 0 ? (
          <p className="text-sm text-slate-600 dark:text-slate-300 m-0">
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
                    size="medium"
                    key={b.id}
                    data-testid={`alltax-beneficiary-checkbox-${b.tin}`}
                    checked={checked}
                    onChange={(_, c) => onToggleBeneficiary(b, c)}
                    label={<span className="text-sm font-medium">{label}</span>}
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
