import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, FileCheck2, FolderOpen } from 'lucide-react';
import { AppButton, AppCardButton } from '../../../design-system/buttons';
import type { PaymentDraft } from '../../../types/tax';

interface AllTaxEntryStepProps {
  ownedDrafts: readonly PaymentDraft[];
  showDraftList?: boolean;
  onChangeShowDraftList?: (show: boolean) => void;
  onStartNew: () => void;
  onResumeDraft: (draft: PaymentDraft) => void;
}

export const AllTaxEntryStep: React.FC<AllTaxEntryStepProps> = ({
  ownedDrafts,
  showDraftList: controlledShowDraftList,
  onChangeShowDraftList,
  onStartNew,
  onResumeDraft,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const [internalShowDraftList, setInternalShowDraftList] = useState(false);
  const showDraftList = controlledShowDraftList ?? internalShowDraftList;
  const setShowDraftList = (next: boolean) => {
    setInternalShowDraftList(next);
    onChangeShowDraftList?.(next);
  };

  if (showDraftList) {
    return (
      <div data-testid="alltax-entry-step" className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#17243c] dark:text-white m-0">
              {isBn ? 'সংরক্ষিত খসড়া থেকে চালিয়ে যান' : 'Continue from draft'}
            </h3>
            <p className="text-sm text-[#5c6d84] dark:text-slate-300 m-0 mt-0.5">
              {isBn ? 'যাচাই ও সম্পাদনার জন্য সংরক্ষিত পেমেন্ট বেছে নিন।' : 'Select a saved payment to review and edit.'}
            </p>
          </div>
          {!onChangeShowDraftList && (
            <AppButton
              actionType="secondary"
              surface="outlined"
              startIcon={<ArrowLeft size={15} aria-hidden="true" />}
              onClick={() => setShowDraftList(false)}
              sx={{ minHeight: 40, borderRadius: '8px' }}
            >
              {isBn ? 'পেছনে যান' : 'Back'}
            </AppButton>
          )}
        </div>

        <div data-testid="saved-payment-draft-list" className="grid grid-cols-1 gap-3">
          {ownedDrafts.map((draft) => {
            const draftTotal = draft.items.reduce((s, item) => s + item.amount, 0);
            const updated = new Date(draft.updatedAt).toLocaleDateString(isBn ? 'bn-BD' : 'en-GB');
            return (
              <AppCardButton
                key={draft.id}
                data-testid={`alltax-resume-draft-${draft.id}`}
                onClick={() => onResumeDraft(draft)}
                className="w-full min-h-[82px] p-4 rounded-xl border border-[#d8e3f1] dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-[#2d5eac] hover:bg-[#f6f9fe] dark:hover:bg-slate-800/80 text-left flex items-center gap-3.5 transition-colors"
                sx={{ width: '100%', alignItems: 'center', gap: 1.75, p: 2, borderRadius: '12px', border: '1px solid #d8e3f1' }}
              >
                <span className="w-11 h-11 rounded-xl bg-[#eef4fc] dark:bg-blue-950/60 text-[#2d5eac] dark:text-blue-300 grid place-items-center shrink-0">
                  <FolderOpen size={21} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1 space-y-0.5">
                  <strong className="block text-base font-bold text-[#17243c] dark:text-white break-words">{draft.title}</strong>
                  <span className="block text-sm text-[#5c6d84] dark:text-slate-400 font-mono">
                    {draft.items.length} {isBn ? 'টি খাত' : 'head(s)'} · ৳ {draftTotal.toLocaleString()} · {updated}
                  </span>
                </span>
                <ArrowRight size={18} className="text-[#2d5eac] shrink-0" aria-hidden="true" />
              </AppCardButton>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div data-testid="alltax-entry-step" className="space-y-4">
      <h3 className="text-base font-bold text-[#17243c] dark:text-white m-0">
        {isBn ? 'আপনি কীভাবে এগোতে চান?' : 'How would you like to proceed?'}
      </h3>

      <div className="grid grid-cols-1 gap-3" role="group" aria-label={isBn ? 'পেমেন্ট শুরুর বিকল্প' : 'Payment start options'}>
        <AppCardButton
          data-testid="alltax-start-new-btn"
          onClick={onStartNew}
          className="w-full min-h-[88px] p-4 rounded-xl border border-[#d8e3f1] dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-[#2d5eac] hover:bg-[#f6f9fe] dark:hover:bg-slate-800/80 text-left flex items-center gap-3.5 transition-colors"
          sx={{ width: '100%', alignItems: 'center', gap: 1.75, p: 2, borderRadius: '12px', border: '1px solid #d8e3f1' }}
        >
          <span className="w-11 h-11 rounded-xl bg-[#eef4fc] dark:bg-blue-950/60 text-[#2d5eac] dark:text-blue-300 grid place-items-center shrink-0">
            <FileCheck2 size={22} strokeWidth={1.9} aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1 space-y-1">
            <strong className="block text-base font-bold text-[#17243c] dark:text-white">
              {isBn ? 'নতুন কর পরিশোধ শুরু করুন' : 'Start new Tax payment'}
            </strong>
            <span className="block text-sm text-[#5c6d84] dark:text-slate-400">
              {isBn ? 'বিদ্যমান কর পরিশোধের ধাপ অনুসরণ করুন।' : 'Follow the existing payment steps.'}
            </span>
          </span>
          <ArrowRight className="text-[#2d5eac] shrink-0" size={18} strokeWidth={1.9} aria-hidden="true" />
        </AppCardButton>

        <AppCardButton
          data-testid="alltax-continue-draft-section"
          disabled={ownedDrafts.length === 0}
          onClick={() => setShowDraftList(true)}
          className="w-full min-h-[88px] p-4 rounded-xl border border-[#d8e3f1] dark:border-slate-700 bg-white dark:bg-slate-900 enabled:hover:border-[#2d5eac] enabled:hover:bg-[#f6f9fe] dark:enabled:hover:bg-slate-800/80 disabled:opacity-55 disabled:cursor-not-allowed text-left flex items-center gap-3.5 transition-colors"
          sx={{ width: '100%', alignItems: 'center', gap: 1.75, p: 2, borderRadius: '12px', border: '1px solid #d8e3f1' }}
        >
          <span className="w-11 h-11 rounded-xl bg-[#eef1f4] dark:bg-slate-800 text-[#364c69] dark:text-slate-300 grid place-items-center shrink-0">
            <FolderOpen size={22} strokeWidth={1.9} aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1 space-y-1">
            <strong className="block text-base font-bold text-[#17243c] dark:text-white">
              {isBn ? 'সংরক্ষিত খসড়া থেকে চালিয়ে যান' : 'Continue from draft'}
            </strong>
            <span className="block text-sm text-[#5c6d84] dark:text-slate-400">
              {isBn ? `সংরক্ষিত পেমেন্ট (${ownedDrafts.length}) থেকে বেছে নিন।` : `Choose a saved payment (${ownedDrafts.length}).`}
            </span>
          </span>
          <ArrowRight className="text-[#5c6d84] shrink-0" size={18} strokeWidth={1.9} aria-hidden="true" />
        </AppCardButton>
      </div>
    </div>
  );
};
