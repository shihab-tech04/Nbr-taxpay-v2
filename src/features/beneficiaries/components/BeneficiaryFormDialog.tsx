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
  onCreateList?: (name: string) => BeneficiaryList | null;
  onSubmit: (e: React.FormEvent) => void;
  disablePortal?: boolean;
}

export const BeneficiaryFormDialog: React.FC<BeneficiaryFormDialogProps> = ({
  open, editingTarget, isDirty, name, tin, relationship, relationshipNote, listId, lists, phone, errors,
  onClose, onRequestDelete, onChangeName, onChangeTin, onChangeRelationship, onChangeRelationshipNote,
  onChangeListId, onChangePhone, onCreateList, onSubmit, disablePortal = false,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';

  return (
    <AppDialog
      open={open} onClose={onClose} disablePortal={disablePortal} title={editingTarget ? (isBn ? 'বেনিফিশিয়ারি সম্পাদনা' : 'Edit Beneficiary') : t('addBeneficiary')}
      maxWidth="md" headerVariant="v1" responsiveBottomSheet isDirty={isDirty} id="add-beneficiary-dialog"
      actions={({ requestClose }) => (
        <>
          {editingTarget && (
            <AppButton
              type="button" actionType="secondary" intent="destructive" geometry="action" size="small" previewRestricted
              data-testid="edit-beneficiary-delete-btn" startIcon={<Trash2 size={14} />}
              onClick={() => onRequestDelete(editingTarget)}
            >
              {t('delete')}
            </AppButton>
          )}
          <AppButton type="button" actionType="secondary" geometry="action" size="small" onClick={() => requestClose()}>{t('cancel')}</AppButton>
          <AppButton type="submit" form="beneficiary-form" actionType="primary" geometry="action" size="small" previewRestricted sx={{ flex: '1 1 0' }}>
            {editingTarget ? t('save') : t('addBeneficiary')}
          </AppButton>
        </>
      )}
    >
      <BeneficiaryForm
        formId="beneficiary-form" name={name} tin={tin} relationship={relationship} relationshipNote={relationshipNote}
        listId={listId} lists={lists} phone={phone} errors={errors}
        onChangeName={onChangeName} onChangeTin={onChangeTin} onChangeRelationship={onChangeRelationship}
        onChangeRelationshipNote={onChangeRelationshipNote} onChangeListId={onChangeListId} onChangePhone={onChangePhone} onCreateList={onCreateList} onSubmit={onSubmit}
      />
    </AppDialog>
  );
};
