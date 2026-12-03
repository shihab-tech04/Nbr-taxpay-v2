import React from 'react';
import { useTranslation } from 'react-i18next';
import { Trash2 } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { AppDialog } from '../../../design-system/modals';
import type { Beneficiary, BeneficiaryList } from '../../../types/tax';
import type { BeneficiaryFormErrors } from '../beneficiaryLogic';
import { BeneficiaryForm } from './BeneficiaryForm';

interface BeneficiaryFormDialogProps {
  open: boolean;
  editingTarget: Beneficiary | null;
  isDirty: boolean;
  name: string;
  tin: string;
  relationship: Beneficiary['relationship'] | '';
  relationshipNote: string;
  listId: string;
  lists: readonly BeneficiaryList[];
  phone: string;
  errors: BeneficiaryFormErrors;
  onClose: () => void;
  onRequestDelete: (target: Beneficiary) => void;
  onChangeName: (v: string) => void;
  onChangeTin: (v: string) => void;
  onChangeRelationship: (v: Beneficiary['relationship'] | '') => void;
  onChangeRelationshipNote: (v: string) => void;
  onChangeListId: (v: string) => void;
  onChangePhone: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  disablePortal?: boolean;
}

export const BeneficiaryFormDialog: React.FC<BeneficiaryFormDialogProps> = ({
  open, editingTarget, isDirty, name, tin, relationship, relationshipNote, listId, lists, phone, errors,
  onClose, onRequestDelete, onChangeName, onChangeTin, onChangeRelationship, onChangeRelationshipNote,
  onChangeListId, onChangePhone, onSubmit, disablePortal = false,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';

  return (
    <AppDialog
      open={open} onClose={onClose} disablePortal={disablePortal} title={editingTarget ? (isBn ? 'বেনিফিশিয়ারি সম্পাদনা' : 'Edit Beneficiary') : t('addBeneficiary')}
      maxWidth="md" responsiveBottomSheet isDirty={isDirty} id="add-beneficiary-dialog"
      actions={({ requestClose }) => (
        <div className="flex items-center justify-between gap-3 w-full">
          <div>
            {editingTarget && (
              <AppButton
                type="button" actionType="secondary" intent="destructive" size="small" previewRestricted
                data-testid="edit-beneficiary-delete-btn" startIcon={<Trash2 size={14} />}
                onClick={() => onRequestDelete(editingTarget)}
              >
                {t('delete')}
              </AppButton>
            )}
          </div>
          <div className="flex justify-end gap-3">
            <AppButton type="button" actionType="secondary" size="small" onClick={() => requestClose()}>{t('cancel')}</AppButton>
            <AppButton type="submit" form="beneficiary-form" actionType="primary" size="small" previewRestricted>{t('save')}</AppButton>
          </div>
        </div>
      )}
    >
      <BeneficiaryForm
        formId="beneficiary-form" name={name} tin={tin} relationship={relationship} relationshipNote={relationshipNote}
        listId={listId} lists={lists} phone={phone} errors={errors}
        onChangeName={onChangeName} onChangeTin={onChangeTin} onChangeRelationship={onChangeRelationship}
        onChangeRelationshipNote={onChangeRelationshipNote} onChangeListId={onChangeListId} onChangePhone={onChangePhone} onSubmit={onSubmit}
      />
    </AppDialog>
  );
};
