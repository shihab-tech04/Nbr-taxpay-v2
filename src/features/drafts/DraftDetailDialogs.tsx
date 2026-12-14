import React from 'react';
import { useTranslation } from 'react-i18next';
import { Play } from 'lucide-react';
import { isRestrictedOperationAllowed } from '../../shared/previewPolicy';
import { AppButton } from '../../design-system/buttons';
import { AppConfirmDialog, AppDialog } from '../../design-system/modals';
import type { PaymentDraft } from '../../types/tax';

interface DraftDetailDialogsProps {
  linkedDraft: PaymentDraft | null;
  linkedDraftId: string;
  dismissedDraftParam: string;
  deleteTarget: PaymentDraft | null;
  onCloseDetail: () => void;
  onResumeDraft: (draft: PaymentDraft) => void;
  onCloseDelete: () => void;
  onConfirmDelete: (draft: PaymentDraft) => void;
}

export const DraftDetailDialogs: React.FC<DraftDetailDialogsProps> = ({
  linkedDraft,
  linkedDraftId,
  dismissedDraftParam,
  deleteTarget,
  onCloseDetail,
  onResumeDraft,
  onCloseDelete,
  onConfirmDelete,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';

  return (
    <>
      <AppDialog
        open={Boolean(linkedDraft && linkedDraftId !== dismissedDraftParam)}
        onClose={onCloseDetail}
        title={linkedDraft?.title ?? t('drafts')}
        subtitle={linkedDraft ? `${linkedDraft.category.replace(/_/g, ' ')} · ${linkedDraft.updatedAt}` : undefined}
        maxWidth="sm"
        headerVariant="v1"
        responsiveBottomSheet
        id="draft-detail-dialog"
        actions={
          <>
            <AppButton actionType="secondary" geometry="action" size="small" onClick={onCloseDetail}>{t('close')}</AppButton>
            {linkedDraft && linkedDraft.category !== 'gift_tax' && (
              <AppButton actionType="primary" geometry="action" size="small" previewRestricted startIcon={<Play size={14} />} onClick={() => onResumeDraft(linkedDraft)} sx={{ flex: '1 1 0' }}>
                {isBn ? 'চালিয়ে যান' : 'Continue'}
              </AppButton>
            )}
          </>
        }
      >
        {linkedDraft && (
          <div className="space-y-3 text-sm">
            <div className="p-3 rounded-xl bg-citizen-surface-subtle border border-citizen-border space-y-1">
              <div><span className="font-normal text-citizen-text">ID:</span> <span className="font-mono">{linkedDraft.id}</span></div>
              <div><span className="font-normal text-citizen-text">{isBn ? 'সর্বশেষ হালনাগাদ:' : 'Updated:'}</span> <span className="font-mono">{linkedDraft.updatedAt}</span></div>
              {linkedDraft.items.map((item, idx) => (
                <div key={`${item.headId}-${idx}`} className="flex justify-between gap-2 pt-1 border-t border-citizen-border">
                  <span>[{item.headCode}] {isBn ? item.headNameBn : item.headNameEn} ({item.assessmentYear})</span>
                  <span className="font-normal tabular-nums text-citizen-text whitespace-nowrap">৳ {item.amount.toLocaleString()}</span>
                </div>
              ))}
              {Boolean(linkedDraft.remarks) && (
                <div className="pt-1 border-t border-citizen-border font-sans">
                  <span className="font-normal text-citizen-text">{isBn ? 'মন্তব্য / রেফারেন্স:' : 'Remarks / Reference:'}</span>
                  <p data-testid="draft-detail-remarks" className="whitespace-pre-wrap break-words m-0 mt-0.5">{linkedDraft.remarks}</p>
                </div>
              )}
              {linkedDraft.travelDraft && (
                <div className="pt-1 border-t border-citizen-border">
                  {linkedDraft.travelDraft.travelMode} · {linkedDraft.travelDraft.departurePort || '—'} → {linkedDraft.travelDraft.destination || '—'} ({linkedDraft.travelDraft.passengers.length} {isBn ? 'জন' : 'passenger(s)'})
                </div>
              )}
              {linkedDraft.giftDraft && (
                <div className="pt-1 border-t border-citizen-border space-y-0.5">
                  <div>{isBn ? 'পক্ষে (দাতা):' : 'On Behalf Of (Donor):'} {linkedDraft.giftDraft.donor?.name ?? '—'} → {isBn ? 'মাধ্যমে (গ্রহীতা):' : 'Through (Donee):'} {linkedDraft.giftDraft.donee?.name ?? '—'} ({linkedDraft.giftDraft.relationshipTag || linkedDraft.giftDraft.donee?.relationshipTag || linkedDraft.giftDraft.relationship || linkedDraft.giftDraft.donee?.relationship || '—'})</div>
                  {linkedDraft.giftDraft.giftDate && <div>{t('giftDate')}: {linkedDraft.giftDraft.giftDate}</div>}
                  {linkedDraft.giftDraft.remarks && <div>{t('giftRemarksOptional')}: {linkedDraft.giftDraft.remarks}</div>}
                </div>
              )}
            </div>
          </div>
        )}
      </AppDialog>

      <AppConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={onCloseDelete}
        intent="destructive"
        title={isBn ? 'খসড়া মুছে ফেলবেন?' : 'Delete Draft?'}
        message={isBn ? `আপনি কি নিশ্চিতভাবে "${deleteTarget?.title ?? ''}" খসড়াটি মুছে ফেলতে চান?` : `Delete saved draft "${deleteTarget?.title ?? ''}"? This cannot be undone.`}
        confirmLabel={t('delete')}
        onConfirm={() => {
          if (deleteTarget && isRestrictedOperationAllowed('draft_write')) onConfirmDelete(deleteTarget);
        }}
      />
    </>
  );
};
