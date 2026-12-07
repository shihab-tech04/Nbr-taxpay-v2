import React from 'react';
import { useTranslation } from 'react-i18next';
import { AppButton } from '../../../design-system/buttons';
import { AppAutocomplete, AppTextField } from '../../../design-system/forms';
import { countTrimmedUnicodeChars, MAX_BENEFICIARY_LABEL_CHARS } from '../../../shared/beneficiaryUtils';
import type { BeneficiaryList } from '../../../types/tax';

interface BeneficiaryListActionPanelsProps {
  subMode: 'select' | 'create' | 'rename' | 'delete';
  activeList: BeneficiaryList | null;
  otherLists: readonly BeneficiaryList[];
  membersInActive: number;
  listNameInput: string;
  transferToListId: string;
  errorMsg: string;
  onChangeListNameInput: (val: string) => void;
  onChangeTransferToListId: (val: string) => void;
  onSaveListName: (e: React.FormEvent) => void;
  onCancelSubMode: () => void;
  onConfirmDeleteList: () => void;
}

export const BeneficiaryListActionPanels: React.FC<BeneficiaryListActionPanelsProps> = ({
  subMode,
  activeList,
  otherLists,
  membersInActive,
  listNameInput,
  transferToListId,
  errorMsg,
  onChangeListNameInput,
  onChangeTransferToListId,
  onSaveListName,
  onCancelSubMode,
  onConfirmDeleteList,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';

  if (subMode === 'create' || subMode === 'rename') {
    const charCount = countTrimmedUnicodeChars(listNameInput);
    return (
      <form
        onSubmit={onSaveListName}
        className="space-y-3 p-3 rounded-xl bg-citizen-surface-subtle border border-citizen-border"
      >
        <AppTextField
          label={isBn ? 'তালিকার নাম' : 'List Label'}
          value={listNameInput}
          onChange={(e) => onChangeListNameInput(e.target.value)}
          error={Boolean(errorMsg)}
          helperText={errorMsg || `${charCount}/${MAX_BENEFICIARY_LABEL_CHARS} · ${isBn ? 'সর্বোচ্চ ৮০ অক্ষর।' : 'Up to 80 characters.'}`}
          required
        />
        <div className="flex justify-end gap-2">
          <AppButton type="button" actionType="secondary" size="small" onClick={onCancelSubMode}>{t('cancel')}</AppButton>
          <AppButton type="submit" actionType="primary" size="small" previewRestricted>{t('save')}</AppButton>
        </div>
      </form>
    );
  }

  if (subMode === 'delete' && activeList) {
    return (
      <div className="space-y-3 p-3 rounded-xl bg-citizen-status-error-bg border border-citizen-border text-sm">
        {membersInActive > 0 ? (
          otherLists.length === 0 ? (
            <p role="alert" className="text-citizen-status-error">
              {isBn
                ? 'এই তালিকায় সদস্য রয়েছে এবং স্থানান্তর করার জন্য অন্য কোনো তালিকা নেই। প্রথমে নতুন তালিকা তৈরি করুন।'
                : 'This list has members and no target list exists. Create another list first.'}
            </p>
          ) : (
            <>
              <p className="text-citizen-text">
                {isBn
                  ? `এই তালিকায় ${membersInActive} জন সদস্য রয়েছে। মুছে ফেলার আগে স্থানান্তরের তালিকা নির্বাচন করুন:`
                  : `${membersInActive} beneficiary(ies) belong to "${activeList.name}". Choose a transfer list before deleting:`}
              </p>
              <AppAutocomplete
                label={isBn ? 'স্থানান্তর তালিকা' : 'Transfer Members To'}
                value={transferToListId || null}
                disableClearable
                options={otherLists.map((l) => ({ value: l.id, label: l.name }))}
                onChange={onChangeTransferToListId}
                helperText={!transferToListId ? (isBn ? 'মুছে ফেলার আগে স্পষ্টভাবে তালিকা নির্বাচন করুন।' : 'Explicit destination selection required before deletion.') : undefined}
                required
              />
            </>
          )
        ) : (
          <p className="text-citizen-muted">
            {isBn ? `"${activeList.name}" তালিকাটি মুছে ফেলা হবে।` : `Delete empty list "${activeList.name}" permanently?`}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <AppButton type="button" actionType="secondary" size="small" onClick={onCancelSubMode}>{t('cancel')}</AppButton>
          <AppButton
            type="button"
            actionType="primary"
            intent="destructive"
            size="small"
            disabled={membersInActive > 0 && (otherLists.length === 0 || !transferToListId)}
            onClick={onConfirmDeleteList}
          >
            {t('delete')}
          </AppButton>
        </div>
      </div>
    );
  }

  return null;
};
