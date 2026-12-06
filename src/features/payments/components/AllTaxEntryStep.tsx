import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, FileCheck2, FolderOpen } from 'lucide-react';
import { PaymentChoiceCard } from '../../../components/payments/PaymentChoiceCard';
import { AppButton } from '../../../design-system/buttons';
import { formatIsoToDhakaYmd, formatYmdDisplay } from '../../../design-system/dates';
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
            <h3 className="text-base font-semibold text-citizen-text m-0">
              {isBn ? 'সংরক্ষিত খসড়া থেকে চালিয়ে যান' : 'Continue from draft'}
            </h3>
            <p className="text-sm text-citizen-muted m-0 mt-0.5">
              {isBn ? 'যাচাই ও সম্পাদনার জন্য সংরক্ষিত পেমেন্ট বেছে নিন।' : 'Select a saved payment to review and edit.'}
            </p>
          </div>
          {!onChangeShowDraftList && (
            <AppButton
              actionType="secondary"
              surface="outlined"
              startIcon={<ArrowLeft size={15} aria-hidden="true" />}
              onClick={() => setShowDraftList(false)}
              sx={{ minHeight: 44, borderRadius: '8px' }}
            >
              {isBn ? 'পেছনে যান' : 'Back'}
            </AppButton>
          )}
        </div>

        <div data-testid="saved-payment-draft-list" className="grid grid-cols-1 gap-3">
          {ownedDrafts.map((draft) => {
            const draftTotal = draft.items.reduce((s, item) => s + item.amount, 0);
            const ymd = formatIsoToDhakaYmd(draft.updatedAt);
            const updated = ymd ? formatYmdDisplay(ymd, isBn ? 'bn' : 'en') : draft.updatedAt;
            return (
              <PaymentChoiceCard
                key={draft.id}
                testId={`alltax-resume-draft-${draft.id}`}
                minHeight={82}
                tone="primary"
                icon={<FolderOpen size={21} aria-hidden="true" />}
                title={draft.title}
                description={`${draft.items.length} ${isBn ? 'টি খাত' : 'head(s)'} · ৳ ${draftTotal.toLocaleString()} · ${updated}`}
                onClick={() => onResumeDraft(draft)}
              />
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div data-testid="alltax-entry-step" className="space-y-4">
      <h3 className="text-base font-semibold text-citizen-text m-0">
        {isBn ? 'আপনি কীভাবে এগোতে চান?' : 'How would you like to proceed?'}
      </h3>

      <div className="grid grid-cols-1 gap-3" role="group" aria-label={isBn ? 'পেমেন্ট শুরুর বিকল্প' : 'Payment start options'}>
        <PaymentChoiceCard
          testId="alltax-start-new-btn"
          tone="primary"
          icon={<FileCheck2 size={22} strokeWidth={1.9} aria-hidden="true" />}
          title={isBn ? 'নতুন কর পরিশোধ শুরু করুন' : 'Start new Tax payment'}
          description={isBn ? 'বিদ্যমান কর পরিশোধের ধাপ অনুসরণ করুন।' : 'Follow the existing payment steps.'}
          onClick={onStartNew}
        />
        <PaymentChoiceCard
          testId="alltax-continue-draft-section"
          tone="neutral"
          disabled={ownedDrafts.length === 0}
          icon={<FolderOpen size={22} strokeWidth={1.9} aria-hidden="true" />}
          title={isBn ? 'সংরক্ষিত খসড়া থেকে চালিয়ে যান' : 'Continue from draft'}
          description={isBn ? `সংরক্ষিত পেমেন্ট (${ownedDrafts.length}) থেকে বেছে নিন।` : `Choose a saved payment (${ownedDrafts.length}).`}
          onClick={() => setShowDraftList(true)}
        />
      </div>
    </div>
  );
};
