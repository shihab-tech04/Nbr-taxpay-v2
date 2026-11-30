import React from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, RefreshCw, Save, X } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import type { PaymentDraft } from '../../types/tax';

interface DraftConflictBannerProps {
  conflictDraft: PaymentDraft | null;
  missingDraftConflict?: boolean;
  onReloadLatest: () => void;
  onOverwrite: () => void;
  onSaveAsNew?: () => void;
  onDismiss: () => void;
}

export const DraftConflictBanner: React.FC<DraftConflictBannerProps> = ({
  conflictDraft,
  missingDraftConflict = false,
  onReloadLatest,
  onOverwrite,
  onSaveAsNew,
  onDismiss,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  if (!conflictDraft && !missingDraftConflict) return null;

  return (
    <div
      role="alert"
      data-testid="draft-conflict-banner"
      className="mb-4 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700 text-sm text-amber-950 dark:text-amber-100 space-y-3"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <AlertTriangle size={18} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="font-bold">
              {conflictDraft
                ? isBn
                  ? `খসড়া সংস্করণ দ্বন্দ্ব (${conflictDraft.title})`
                  : `Draft Revision Conflict (${conflictDraft.title})`
                : isBn
                  ? 'সংরক্ষিত খসড়াটি আর পাওয়া যাচ্ছে না'
                  : 'Saved Draft No Longer Exists'}
            </div>
            <p className="m-0 text-sm text-amber-900 dark:text-amber-200">
              {conflictDraft
                ? isBn
                  ? `এই খসড়াটি অন্য কোথাও সংস্করণ #${conflictDraft.revision ?? 1}-এ হালনাগাদ হয়েছে। কোনো তথ্য নষ্ট না করতে আপনি সর্বশেষ খসড়া লোড করতে পারেন বা আপনার বর্তমান পরিবর্তন দিয়ে প্রতিস্থাপন করতে পারেন।`
                  : `This draft was updated elsewhere to revision #${conflictDraft.revision ?? 1}. Load the latest version or overwrite with your current edits.`
                : isBn
                  ? 'সংরক্ষিত খসড়াটি অন্য কোথাও মুছে ফেলা হয়েছে বা ইতিমধ্যে পরিশোধ সম্পন্ন হয়েছে। আপনি চাইলে বর্তমান তথ্যগুলো নতুন খসড়া হিসেবে সংরক্ষণ করতে পারেন।'
                  : 'This saved draft was removed or already submitted elsewhere. Save your current edits as a new draft or dismiss this notice.'}
            </p>
          </div>
        </div>
        <AppButton
          type="button"
          actionType="secondary"
          surface="ghost"
          size="small"
          aria-label={isBn ? 'বন্ধ করুন' : 'Dismiss'}
          onClick={onDismiss}
        >
          <X size={15} />
        </AppButton>
      </div>
      <div className="flex flex-wrap gap-2">
        {conflictDraft ? (
          <>
            <AppButton
              type="button"
              actionType="secondary"
              surface="outlined"
              size="small"
              data-testid="draft-conflict-reload-btn"
              startIcon={<RefreshCw size={14} />}
              onClick={onReloadLatest}
            >
              {isBn ? 'সর্বশেষ খসড়া লোড করুন' : 'Load Latest Draft'}
            </AppButton>
            <AppButton
              type="button"
              actionType="primary"
              size="small"
              data-testid="draft-conflict-overwrite-btn"
              startIcon={<Save size={14} />}
              onClick={onOverwrite}
            >
              {isBn ? 'আমার সম্পাদনা দিয়ে সংরক্ষণ করুন' : 'Overwrite with My Edits'}
            </AppButton>
          </>
        ) : (
          onSaveAsNew && (
            <AppButton
              type="button"
              actionType="primary"
              size="small"
              data-testid="draft-conflict-save-new-btn"
              startIcon={<Save size={14} />}
              onClick={onSaveAsNew}
            >
              {isBn ? 'নতুন খসড়া হিসেবে সংরক্ষণ করুন' : 'Save as New Draft'}
            </AppButton>
          )
        )}
      </div>
    </div>
  );
};
