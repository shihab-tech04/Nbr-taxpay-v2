import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, FileClock, PlusCircle } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import type { PaymentDraft } from '../../../types/tax';

interface AllTaxEntryStepProps {
  ownedDrafts: readonly PaymentDraft[];
  onStartNew: () => void;
  onResumeDraft: (draft: PaymentDraft) => void;
}

export const AllTaxEntryStep: React.FC<AllTaxEntryStepProps> = ({
  ownedDrafts,
  onStartNew,
  onResumeDraft,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';

  return (
    <div
      data-testid="alltax-entry-step"
      className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-6"
    >
      <div className="space-y-1 border-b border-slate-200 dark:border-slate-800 pb-4">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">
          {isBn ? 'আয়কর পরিশোধ শুরু করুন' : 'Choose How to Begin Tax Payment'}
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {isBn
            ? 'নতুন কর পেমেন্ট শুরু করুন অথবা আপনার সংরক্ষিত খসড়া থেকে চালিয়ে যান।'
            : 'Start a fresh tax payment for one or more taxpayers, or continue from a saved draft.'}
        </p>
      </div>

      <div className="p-5 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <PlusCircle className="text-teal-700 dark:text-teal-300 shrink-0 mt-0.5" size={22} />
          <div className="space-y-0.5">
            <h4 className="text-base font-bold text-slate-900 dark:text-white">
              {isBn ? 'নতুন কর পেমেন্ট শুরু করুন' : 'Start New Tax Payment'}
            </h4>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {isBn
                ? 'নিজের জন্য বা বেনিফিশিয়ারি/টিআইএন যুক্ত করে ধাপে ধাপে কর পরিশোধ করুন।'
                : 'Select own or verified taxpayer TINs, configure NBR tax heads, and review before paying.'}
            </p>
          </div>
        </div>
        <AppButton
          data-testid="alltax-start-new-btn"
          actionType="primary"
          endIcon={<ArrowRight size={16} />}
          onClick={onStartNew}
          sx={{ shrink: 0, whiteSpace: 'nowrap' }}
        >
          {isBn ? 'নতুন পেমেন্ট শুরু করুন' : 'Start New Tax Payment'}
        </AppButton>
      </div>

      <div data-testid="alltax-continue-draft-section" className="space-y-3">
        <div className="flex items-center gap-2">
          <FileClock className="text-slate-600 dark:text-slate-300" size={18} />
          <h4 className="text-base font-bold text-slate-900 dark:text-white">
            {isBn ? `খসড়া থেকে চালিয়ে যান (${ownedDrafts.length})` : `Continue from Draft (${ownedDrafts.length})`}
          </h4>
        </div>

        {ownedDrafts.length === 0 ? (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-300">
            {isBn
              ? 'আপনার কোনো সংরক্ষিত আয়কর খসড়া নেই।'
              : 'You have no saved All Tax payment drafts yet.'}
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            {ownedDrafts.map((draft) => {
              const draftTotal = draft.items.reduce((s, item) => s + item.amount, 0);
              return (
                <div key={draft.id} className="p-4 min-h-[48px] bg-white dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="text-base font-semibold text-slate-900 dark:text-white break-words">
                      {draft.title}
                    </div>
                    <div className="text-sm font-mono text-slate-600 dark:text-slate-300">
                      {draft.items.length} {isBn ? 'টি খাত' : 'head(s)'} · ৳ {draftTotal.toLocaleString()} · {new Date(draft.updatedAt).toLocaleDateString(isBn ? 'bn-BD' : 'en-GB')}
                    </div>
                  </div>
                  <AppButton
                    data-testid={`alltax-resume-draft-${draft.id}`}
                    actionType="secondary"
                    surface="soft"
                    size="medium"
                    endIcon={<ArrowRight size={14} />}
                    onClick={() => onResumeDraft(draft)}
                    sx={{ minHeight: 38, px: 1.5, py: 0.5 }}
                  >
                    {isBn ? 'চালিয়ে যান' : 'Continue Draft'}
                  </AppButton>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
