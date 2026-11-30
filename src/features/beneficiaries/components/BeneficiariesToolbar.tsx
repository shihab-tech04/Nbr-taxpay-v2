import React from 'react';
import { useTranslation } from 'react-i18next';
import { RotateCcw } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { AppSearchField, AppSelectField } from '../../../design-system/forms';
import type { Beneficiary, BeneficiaryList } from '../../../types/tax';
import { BeneficiaryListManager } from './BeneficiaryListManager';

interface TagOption {
  value: string;
  label: string;
}

interface BeneficiariesToolbarProps {
  lists: readonly BeneficiaryList[];
  beneficiaries: readonly Beneficiary[];
  selectedListId: string;
  selectedTagKey: string;
  tagOptions: readonly TagOption[];
  search: string;
  onSelectList: (id: string) => void;
  onCreateList: (name: string) => BeneficiaryList | null;
  onRenameList: (listId: string, name: string) => void;
  onDeleteList: (listId: string, transferToListId?: string) => boolean;
  onSelectTagKey: (tagKey: string) => void;
  onChangeSearch: (q: string) => void;
  onResetAll: () => void;
}

export const BeneficiariesToolbar: React.FC<BeneficiariesToolbarProps> = ({
  lists,
  beneficiaries,
  selectedListId,
  selectedTagKey,
  tagOptions,
  search,
  onSelectList,
  onCreateList,
  onRenameList,
  onDeleteList,
  onSelectTagKey,
  onChangeSearch,
  onResetAll,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const hasFilters = selectedListId !== 'all' || selectedTagKey !== 'all' || Boolean(search.trim());

  return (
    <div
      data-testid="beneficiaries-shared-toolbar"
      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-sm"
    >
      <BeneficiaryListManager
        lists={lists}
        beneficiaries={beneficiaries}
        selectedListId={selectedListId}
        onSelectList={onSelectList}
        onCreateList={onCreateList}
        onRenameList={onRenameList}
        onDeleteList={onDeleteList}
      />

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end pt-2 border-t border-slate-100 dark:border-slate-800">
        <div className="sm:col-span-6">
          <AppSearchField
            label={isBn ? 'বেনিফিশিয়ারি খুঁজুন' : 'Search Beneficiaries'}
            value={search}
            onChange={(e) => onChangeSearch(e.target.value)}
            onClear={() => onChangeSearch('')}
            placeholder={isBn ? 'নাম, টিআইএন, ট্যাগ বা তালিকা লিখুন...' : 'Search by name, TIN, tag, or list...'}
            clearAriaLabel={t('clearSearch')}
          />
        </div>
        <div className="sm:col-span-4">
          <AppSelectField
            label={isBn ? 'সম্পর্ক / ট্যাগ ফিল্টার' : 'Filter by Relation / Tag'}
            value={selectedTagKey}
            onChange={(e) => onSelectTagKey(e.target.value)}
            data-testid="beneficiary-tag-filter"
            options={[
              { value: 'all', label: isBn ? 'সকল সম্পর্ক ও ট্যাগ' : 'All Relations & Tags' },
              ...tagOptions,
            ]}
          />
        </div>
        <div className="sm:col-span-2 flex justify-end">
          {hasFilters && (
            <AppButton
              actionType="secondary"
              surface="ghost"
              size="small"
              data-testid="beneficiaries-reset-filters-btn"
              startIcon={<RotateCcw size={13} />}
              onClick={onResetAll}
            >
              {isBn ? 'রিসেট' : 'Reset'}
            </AppButton>
          )}
        </div>
      </div>
    </div>
  );
};
