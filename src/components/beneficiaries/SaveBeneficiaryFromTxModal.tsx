import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { UserPlus } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppSelectField, AppTextField } from '../../design-system/forms';
import { AppDialog } from '../../design-system/modals';
import {
  APPROVED_RELATIONSHIPS,
  countTrimmedUnicodeChars,
  MAX_BENEFICIARY_LABEL_CHARS,
  RELATIONSHIP_I18N,
  extractEligibleTxPayees,
  validateBeneficiaryInput,
  type BeneficiaryFormErrors,
} from '../../shared/beneficiaryUtils';
import { isRestrictedOperationAllowed } from '../../shared/previewPolicy';
import type { Beneficiary, BeneficiaryList, PaymentTransaction } from '../../types/tax';

interface SaveBeneficiaryFromTxModalProps {
  open: boolean;
  onClose: () => void;
  transaction: PaymentTransaction | null;
  payerTin: string;
  beneficiaries: readonly Beneficiary[];
  lists: readonly BeneficiaryList[];
  onSaveBeneficiary: (payload: Omit<Beneficiary, 'id' | 'createdAt'>) => void;
  onSaved?: (nameOrTin: string) => void;
  disablePortal?: boolean;
}

export const SaveBeneficiaryFromTxModal: React.FC<SaveBeneficiaryFromTxModalProps> = ({
  open, onClose, transaction, payerTin, beneficiaries, lists, onSaveBeneficiary, onSaved, disablePortal = false,
}) => {
  if (!transaction || !open) return null;
  return (
    <SaveBeneficiaryFromTxModalInner
      key={`${transaction.id}-${transaction.transactionRef}`}
      open={open}
      onClose={onClose}
      transaction={transaction}
      payerTin={payerTin}
      beneficiaries={beneficiaries}
      lists={lists}
      onSaveBeneficiary={onSaveBeneficiary}
      onSaved={onSaved}
      disablePortal={disablePortal}
    />
  );
};

interface InnerProps extends Omit<SaveBeneficiaryFromTxModalProps, 'transaction'> {
  transaction: PaymentTransaction;
}

const SaveBeneficiaryFromTxModalInner: React.FC<InnerProps> = ({
  open, onClose, transaction, payerTin, beneficiaries, lists, onSaveBeneficiary, onSaved, disablePortal = false,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const lang = isBn ? 'bn' : 'en';
  const candidates = useMemo(() => extractEligibleTxPayees(transaction, payerTin, beneficiaries), [transaction, payerTin, beneficiaries]);
  const defaultCandidate = candidates.find((c) => !c.alreadySaved) ?? candidates[0] ?? null;

  const [selectedTin, setSelectedTin] = useState(() => defaultCandidate?.tin ?? '');
  const [name, setName] = useState(() => defaultCandidate?.name ?? '');
  const [relationship, setRelationship] = useState<Beneficiary['relationship'] | ''>('');
  const [relationshipNote, setRelationshipNote] = useState('');
  const [listId, setListId] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState<BeneficiaryFormErrors>({});

  const activeCandidate = candidates.find((c) => c.tin === selectedTin) ?? defaultCandidate;
  const activeTin = activeCandidate?.tin ?? '';
  const isDirty = Boolean(relationship || relationshipNote.trim() || listId || phone.trim() || name.trim() !== (defaultCandidate?.name ?? '').trim());

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isRestrictedOperationAllowed('beneficiary_write')) return;
    const nextErrors = validateBeneficiaryInput({ name, tin: activeTin, relationship, relationshipNote, listId, phone }, beneficiaries, undefined, lang);
    if (Object.keys(nextErrors).length > 0 || !relationship) { setErrors(nextErrors); return; }
    onSaveBeneficiary({
      name: name.trim(), tin: activeTin.trim(), relationship,
      relationshipNote: relationship === 'Others' ? relationshipNote.trim() : undefined,
      listId: listId || undefined, phone: phone.trim() || undefined,
    });
    const savedLabel = name.trim() || activeTin.trim();
    onClose();
    onSaved?.(savedLabel);
  };

  return (
    <AppDialog
      open={open} onClose={onClose} isDirty={isDirty} dirtyCancelLabel={isBn ? 'বাতিল' : 'Cancel'} disablePortal={disablePortal} maxWidth="sm" headerVariant="v1" responsiveBottomSheet id="save-payee-from-history-dialog"
      title={<div className="flex items-center gap-2"><UserPlus size={20} className="text-citizen-primary" /><span>{isBn ? 'পেমেন্ট ইতিহাস থেকে প্রাপক সংরক্ষণ' : 'Save Payee from Payment History'}</span></div>}
      subtitle={isBn ? `রেফারেন্স: ${transaction.transactionRef}` : `Source Ref: ${transaction.transactionRef}`}
      actions={({ requestClose }) => (
        <>
          <AppButton type="button" actionType="secondary" geometry="action" size="small" onClick={() => requestClose()}>{t('cancel')}</AppButton>
          <AppButton type="submit" form="save-payee-history-form" actionType="primary" geometry="action" size="small" previewRestricted disabled={candidates.length === 0 || Boolean(activeCandidate?.alreadySaved)} sx={{ flex: '1 1 0' }}>
            {isBn ? 'প্রাপক সংরক্ষণ' : 'Save Beneficiary'}
          </AppButton>
        </>
      )}
    >
      <form id="save-payee-history-form" onSubmit={handleSubmit} noValidate className="space-y-4">
        {activeCandidate?.alreadySaved && (
          <div role="alert" className="p-3 rounded-lg bg-citizen-status-warning-bg border border-citizen-border text-sm text-citizen-status-warning">
            {isBn ? `টিআইএন ${activeCandidate.tin} ইতিমধ্যে আপনার বেনিফিশিয়ারি তালিকায় সংরক্ষিত আছে।` : `TIN ${activeCandidate.tin} is already saved in your Beneficiaries list (duplicate prevention).`}
          </div>
        )}

        <AppSelectField
          label={isBn ? 'প্রাপক নির্বাচন করুন' : 'Payee Allocation TIN'} value={activeTin}
          onChange={(e) => {
            const nextTin = e.target.value;
            setSelectedTin(nextTin);
            setName(candidates.find((c) => c.tin === nextTin)?.name ?? '');
            setErrors((p) => ({ ...p, tin: undefined }));
          }}
          error={Boolean(errors.tin)} helperText={errors.tin || (isBn ? 'এই পেমেন্ট থেকে প্রাপকের ১২-অঙ্কের টিআইএন' : '12-digit payee TIN from this transaction')}
          options={candidates.map((c) => ({ value: c.tin, label: `${c.name || c.tin} (${c.tin})${c.alreadySaved ? (isBn ? ' · সংরক্ষিত' : ' · Already Saved') : ''}` }))}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <AppTextField label={t('beneficiaryNameOptional')} value={name} onChange={(e) => { setName(e.target.value); if (errors.name) setErrors((p) => ({ ...p, name: undefined })); }} placeholder={t('beneficiaryNamePlaceholder')} error={Boolean(errors.name)} helperText={errors.name || t('beneficiaryNameOptionalHelper')} />
          <AppSelectField
            label={t('relationship')}
            value={relationship}
            required
            error={Boolean(errors.relationship)}
            helperText={errors.relationship || t('relationshipHelper')}
            onChange={(e) => {
              const nextRel = e.target.value as Beneficiary['relationship'] | '';
              setRelationship(nextRel);
              if (nextRel !== 'Others') setRelationshipNote('');
              setErrors((p) => ({ ...p, relationship: undefined, relationshipNote: undefined }));
            }}
            options={[
              { value: '', label: isBn ? '-- সম্পর্ক নির্বাচন করুন --' : '-- Select Relationship --' },
              ...APPROVED_RELATIONSHIPS.map((rel) => ({ value: rel, label: t(RELATIONSHIP_I18N[rel]) })),
            ]}
          />
          {relationship === 'Others' && (
            <AppTextField
              label={isBn ? 'কাস্টম সম্পর্ক উল্লেখ করুন' : 'Custom Relationship Tag'}
              value={relationshipNote}
              onChange={(e) => { setRelationshipNote(e.target.value); if (errors.relationshipNote) setErrors((p) => ({ ...p, relationshipNote: undefined })); }}
              placeholder={isBn ? 'যেমন: ব্যবসায়িক অংশীদার' : 'e.g. Business Partner'}
              error={Boolean(errors.relationshipNote)}
              helperText={errors.relationshipNote || `${countTrimmedUnicodeChars(relationshipNote)}/${MAX_BENEFICIARY_LABEL_CHARS} · ${isBn ? '১–৮০ অক্ষরের মধ্যে লিখুন।' : 'Required (1–80 characters).'}`}
              required
            />
          )}
          <AppSelectField
            label={isBn ? 'তালিকা / গ্রুপ' : 'List / Group'}
            value={listId}
            onChange={(e) => setListId(e.target.value)}
            options={[
              { value: '', label: isBn ? 'তালিকাবিহীন' : 'Unassigned' },
              ...lists.map((l) => ({ value: l.id, label: l.name })),
            ]}
          />
          <AppTextField
            label={t('phone')}
            value={phone}
            onChange={(e) => { setPhone(e.target.value); if (errors.phone) setErrors((p) => ({ ...p, phone: undefined })); }}
            placeholder={t('phonePlaceholder')}
            error={Boolean(errors.phone)}
            helperText={errors.phone}
            slotProps={{ htmlInput: { inputMode: 'tel', maxLength: 15 } }}
          />
        </div>
      </form>
    </AppDialog>
  );
};
