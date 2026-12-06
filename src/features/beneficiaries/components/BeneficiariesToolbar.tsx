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
  embedded?: boolean;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  bulkBar?: React.ReactNode;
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
  embedded = false,
  title,
  subtitle,
  bulkBar,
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
      className={
        embedded
          ? 'border-b border-citizen-border bg-citizen-surface px-4 py-3.5 space-y-3'
          : 'bg-citizen-surface rounded-2xl border border-citizen-border p-4 space-y-3 shadow-sm'
      }
    >
      <div
        data-testid="beneficiaries-toolbar-primary-row"
        className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
      >
        {(title || subtitle) && (
          <div className="min-w-0 space-y-0.5">
            {title && <h2 className="text-base font-semibold text-citizen-text m-0">{title}</h2>}
            {subtitle && <p className="text-sm font-normal text-citizen-muted m-0">{subtitle}</p>}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 lg:justify-end min-w-0">
          <div className="w-full sm:w-56 xl:w-64">
            <AppSearchField
              label={isBn ? 'বেনিফিশিয়ারি খুঁজুন' : 'Search Beneficiaries'}
              value={search}
              onChange={(e) => onChangeSearch(e.target.value)}
              onClear={() => onChangeSearch('')}
              placeholder={isBn ? 'নাম, টিআইএন, ট্যাগ বা তালিকা লিখুন...' : 'Search by name, TIN, tag, or list...'}
              clearAriaLabel={t('clearSearch')}
            />
          </div>
          <div className="w-full sm:w-48 xl:w-52">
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

      <div className="pt-2.5 border-t border-citizen-border">
        <BeneficiaryListManager
          lists={lists}
          beneficiaries={beneficiaries}
          selectedListId={selectedListId}
          onSelectList={onSelectList}
          onCreateList={onCreateList}
          onRenameList={onRenameList}
          onDeleteList={onDeleteList}
        />
      </div>

      {bulkBar}
    </div>
  );
};
