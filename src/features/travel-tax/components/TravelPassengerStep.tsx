import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, CheckCircle2, Plus } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { AppAlert } from '../../../design-system/feedback';
import { AppSegmentedTabs } from '../../../design-system/navigation';
import { maskTinForDisplay } from '../../../shared/tinDisplay';
import { TravelMedicalGuidanceSection } from './TravelMedicalGuidanceSection';
import { TravelPassportFields } from './TravelPassportFields';
import type { ConfirmedPassenger, DraftPassengerInput, TravelPassengerErrors } from '../travelTaxTypes';

interface TravelPassengerStepProps {
  confirmedPassengers: readonly ConfirmedPassenger[];
  draft: DraftPassengerInput;
  entryOpen: boolean;
  editingId: string | null;
  errors: TravelPassengerErrors;
  routeSeedError?: string;
  isAuthenticated: boolean;
  taxpayerName?: string;
  taxpayerTin?: string;
  onChangeDraft: (next: DraftPassengerInput) => void;
  onCheckBdPassport: () => void;
  onConfirmPassenger: () => void;
  onOpenAddAnother: () => void;
  onCancelEntry: () => void;
  onSaveDraft: () => void;
  onProceed: () => void;
  hideInlineFooter?: boolean;
}

export const TravelPassengerStep: React.FC<TravelPassengerStepProps> = ({
  confirmedPassengers, draft, entryOpen, editingId, errors, routeSeedError, isAuthenticated, taxpayerName, taxpayerTin,
  onChangeDraft, onCheckBdPassport, onConfirmPassenger, onOpenAddAnother,
  onCancelEntry, onSaveDraft, onProceed, hideInlineFooter = false,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const needsRevalCount = confirmedPassengers.filter((p) => p.needsRevalidation).length;
  const entryCardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!entryOpen || !editingId) return;
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    entryCardRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' });
  }, [entryOpen, editingId]);

  return (
    <div data-testid="travel-stage-1" className="bg-citizen-surface rounded-2xl border border-citizen-border p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-citizen-border pb-4">
        <div>
          <h2 className="text-lg font-semibold text-citizen-text">{isBn ? 'ধাপ ১: যাত্রীর তথ্য' : 'Stage 1: Passenger information'}</h2>
          <p className="text-sm text-citizen-muted">
            {isBn ? 'পরবর্তী ধাপে যেতে প্রতিটি যাত্রী নিশ্চিত করুন। চূড়ান্ত কর পরবর্তী ধাপে ভ্রমণের তারিখের ভিত্তিতে হিসাব করা হবে।' : 'Confirm each passenger before adding another or continuing. Illustrative tax is calculated on the travel date in the next stage.'}
          </p>
        </div>
        <AppButton actionType="secondary" size="medium" previewRestricted startIcon={<Plus size={14} />} disabled={entryOpen} onClick={onOpenAddAnother} sx={{ minHeight: 44 }}>
          {isBn ? 'আরেকজন যাত্রী যোগ করুন' : 'Add another passenger'}
        </AppButton>
      </div>

      <div data-testid="travel-taxpayer-context" className="px-3.5 py-2.5 rounded-xl bg-citizen-surface-subtle border border-citizen-border text-sm flex flex-wrap items-center justify-between gap-2">
        <span className="font-normal text-citizen-text">
          {isAuthenticated
            ? (isBn ? `লগইনকৃত করদাতা: ${taxpayerName || 'Taxpayer'}` : `Logged-in taxpayer: ${taxpayerName || 'Taxpayer'}`)
            : (isBn ? 'অতিথি / ওয়াক-ইন ভ্রমণ কর এন্ট্রি (লগইন বাধ্যতামূলক নয়)' : 'Guest / walk-in entry (login optional)')}
        </span>
        <span className="font-mono text-citizen-primary">
          {isAuthenticated && taxpayerTin ? `TIN: ${maskTinForDisplay(taxpayerTin)}` : (isBn ? 'ভ্রমণ কর পেমেন্ট' : 'Travel tax payment')}
        </span>
      </div>

      {routeSeedError && <AppAlert severity="error" data-testid="travel-route-state-error">{routeSeedError}</AppAlert>}
      {needsRevalCount > 0 && (
        <AppAlert severity="warning" data-testid="travel-revalidation-notice">
          {isBn ? 'খসড়া বা পূর্বের চালান থেকে লোড করা যাত্রীদের মাস্ক করা পাসপোর্ট নম্বর পুনরায় লিখে নিশ্চিত করুন।' : 'Passengers loaded from a saved draft or previous challan require full passport re-entry and confirmation.'}
        </AppAlert>
      )}
      {errors.passport && !entryOpen && <AppAlert severity="error">{errors.passport}</AppAlert>}

      {entryOpen && (
        <div ref={entryCardRef} className="p-4 sm:p-5 rounded-xl bg-citizen-surface-subtle border border-citizen-border space-y-4">
          <AppSegmentedTabs<'BD' | 'Foreign'>
            value={draft.passportType}
            onChange={(val) => onChangeDraft({ ...draft, passportType: val, passportNumber: '', passengerName: '', dob: '', nationality: '', bdChecked: false, medicalAssessment: false })}
            ariaLabel={isBn ? 'পাসপোর্টের ধরন' : 'Passport nationality type'}
            testId="travel-passport-tabs"
            options={[
              { value: 'BD', id: 'travel-passport-tab-bd', ariaControls: 'travel-passport-tabpanel', label: isBn ? 'বাংলাদেশি পাসপোর্ট' : 'Bangladeshi' },
              { value: 'Foreign', id: 'travel-passport-tab-foreign', ariaControls: 'travel-passport-tabpanel', label: isBn ? 'বিদেশি পাসপোর্ট' : 'Foreign' },
            ]}
          />

          <div role="tabpanel" id="travel-passport-tabpanel" aria-labelledby={draft.passportType === 'BD' ? 'travel-passport-tab-bd' : 'travel-passport-tab-foreign'}>
            <TravelPassportFields draft={draft} errors={errors} onChangeDraft={onChangeDraft} onCheckBdPassport={onCheckBdPassport} />
          </div>

          <TravelMedicalGuidanceSection
            checked={draft.medicalAssessment}
            onChange={(medicalAssessment) => onChangeDraft({ ...draft, medicalAssessment })}
          />

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            {confirmedPassengers.length > 0 && (
              <AppButton type="button" actionType="secondary" size="medium" data-testid={editingId ? 'cancel-edit-passenger-btn' : 'cancel-adding-passenger-btn'} onClick={onCancelEntry} sx={{ minHeight: 44 }}>
                {editingId ? t('cancel') : (isBn ? 'যোগ করা বাতিল করুন' : 'Cancel adding')}
              </AppButton>
            )}
            <AppButton type="button" actionType="primary" size="medium" previewRestricted disabled={draft.medicalAssessment} startIcon={<CheckCircle2 size={15} />} onClick={onConfirmPassenger} sx={{ minHeight: 44 }}>
              {editingId ? (isBn ? 'যাত্রী হালনাগাদ ও নিশ্চিত' : 'Update & confirm passenger') : (isBn ? 'যাত্রী নিশ্চিত করুন' : 'Confirm passenger')}
            </AppButton>
          </div>
        </div>
      )}

      {!hideInlineFooter && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          {isAuthenticated ? <AppButton type="button" actionType="secondary" previewRestricted onClick={onSaveDraft}>{t('saveDraft')}</AppButton> : <span />}
          <AppButton type="button" actionType="primary" previewRestricted disabled={confirmedPassengers.length === 0 || draft.medicalAssessment || entryOpen} endIcon={<ArrowRight size={16} />} onClick={onProceed}>
            {isBn ? 'ভ্রমণের তথ্যে যান' : 'Proceed to travel details'}
          </AppButton>
        </div>
      )}
    </div>
  );
};
