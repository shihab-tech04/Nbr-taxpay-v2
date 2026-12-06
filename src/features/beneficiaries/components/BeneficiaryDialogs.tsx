import React from 'react';
import { useTranslation } from 'react-i18next';
import { ReceiptModal } from '../../../components/ReceiptModal';
import { AppToast } from '../../../design-system/feedback';
import { AppConfirmDialog } from '../../../design-system/modals';
import type { Beneficiary, BeneficiaryList, PaymentTransaction } from '../../../types/tax';
import {
  formatBeneficiaryDisplayName,
  type BeneficiaryFormErrors,
} from '../beneficiaryLogic';
import { BeneficiaryFormDialog } from './BeneficiaryFormDialog';
import { BeneficiaryTimelineDialog } from './BeneficiaryTimelineDialog';

interface BeneficiaryDialogsProps {
  modalOpen: boolean;
  editingTarget: Beneficiary | null;
  isDirty: boolean;
  name: string;
  tin: string;
  relationship: Beneficiary['relationship'] | '';
  relationshipNote: string;
  listId: string;
  beneficiaryLists: readonly BeneficiaryList[];
  phone: string;
  errors: BeneficiaryFormErrors;
  onCloseForm: () => void;
  onRequestDelete: (target: Beneficiary) => void;
  onChangeName: (v: string) => void;
  onChangeTin: (v: string) => void;
  onChangeRelationship: (rel: Beneficiary['relationship'] | '') => void;
  onChangeRelationshipNote: (v: string) => void;
  onChangeListId: (v: string) => void;
  onChangePhone: (v: string) => void;
  onCreateList: (name: string) => BeneficiaryList | null;
  onSubmitForm: (e: React.FormEvent) => void;
  timelineTarget: Beneficiary | null;
  transactions: readonly PaymentTransaction[];
  activeScope: string;
  onCloseTimeline: () => void;
  onOpenReceipt: (state: { tx: PaymentTransaction; focusedRecipient?: { tin: string; name?: string; allocatedAmount: number } }) => void;
  receiptState: { tx: PaymentTransaction; focusedRecipient?: { tin: string; name?: string; allocatedAmount: number } } | null;
  onCloseReceipt: () => void;
  isAuthenticated: boolean;
  deleteTarget: Beneficiary | null;
  onCloseDelete: () => void;
  onConfirmDelete: () => void;
  toastMsg: string | null;
  onCloseToast: () => void;
}

export const BeneficiaryDialogs: React.FC<BeneficiaryDialogsProps> = (props) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';

  return (
    <>
      <BeneficiaryFormDialog
        open={props.modalOpen}
        editingTarget={props.editingTarget}
        isDirty={props.isDirty}
        name={props.name}
        tin={props.tin}
        relationship={props.relationship}
        relationshipNote={props.relationshipNote}
        listId={props.listId}
        lists={props.beneficiaryLists}
        phone={props.phone}
        errors={props.errors}
        onClose={props.onCloseForm}
        onRequestDelete={props.onRequestDelete}
        onChangeName={props.onChangeName}
        onChangeTin={props.onChangeTin}
        onChangeRelationship={props.onChangeRelationship}
        onChangeRelationshipNote={props.onChangeRelationshipNote}
        onChangeListId={props.onChangeListId}
        onChangePhone={props.onChangePhone}
        onCreateList={props.onCreateList}
        onSubmit={props.onSubmitForm}
      />
      <BeneficiaryTimelineDialog
        beneficiary={props.timelineTarget}
        lists={props.beneficiaryLists}
        transactions={props.transactions}
        ownerScope={props.activeScope}
        onClose={props.onCloseTimeline}
        onViewReceipt={(tx, entry) => {
          if (!props.timelineTarget) return;
          props.onOpenReceipt({
            tx,
            focusedRecipient: {
              tin: props.timelineTarget.tin,
              name: props.timelineTarget.name,
              allocatedAmount: entry.allocatedAmount,
            },
          });
        }}
      />
      <ReceiptModal
        open={Boolean(props.receiptState)}
        onClose={props.onCloseReceipt}
        transaction={props.receiptState?.tx ?? null}
        isAuthenticated={props.isAuthenticated}
        focusedRecipient={props.receiptState?.focusedRecipient ?? null}
      />
      <AppConfirmDialog
        open={Boolean(props.deleteTarget)}
        onClose={props.onCloseDelete}
        intent="destructive"
        title={isBn ? 'বেনিফিশিয়ারি মুছে ফেলবেন?' : 'Delete Beneficiary?'}
        message={
          props.deleteTarget
            ? isBn
              ? `${formatBeneficiaryDisplayName(props.deleteTarget, t)} তালিকা থেকে মুছে ফেলা হবে। পূর্বের পেমেন্ট রেকর্ড সংরক্ষিত থাকবে।`
              : `Remove ${formatBeneficiaryDisplayName(props.deleteTarget, t)}? Historical payment records will remain preserved.`
            : ''
        }
        confirmLabel={t('delete')}
        onConfirm={props.onConfirmDelete}
      />
      <AppToast open={Boolean(props.toastMsg)} onClose={props.onCloseToast} message={props.toastMsg} severity="success" />
    </>
  );
};
