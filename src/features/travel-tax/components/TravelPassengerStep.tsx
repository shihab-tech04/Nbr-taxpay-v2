import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Alert from '@mui/material/Alert';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import { ArrowRight, CheckCircle2, Edit3, Plus, Trash2 } from 'lucide-react';
import { AppButton, AppIconButton } from '../../../design-system/buttons';
import { AppConfirmDialog } from '../../../design-system/modals';
import { AppCheckbox } from '../../../design-system/selection';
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
  onEditConfirmed: (id: string) => void;
  onRemoveConfirmed: (id: string) => void;
  onSaveDraft: () => void;
  onProceed: () => void;
}

export const TravelPassengerStep: React.FC<TravelPassengerStepProps> = ({
  confirmedPassengers, draft, entryOpen, editingId, errors, routeSeedError, isAuthenticated, taxpayerName, taxpayerTin,
  onChangeDraft, onCheckBdPassport, onConfirmPassenger, onOpenAddAnother,
  onCancelEntry, onEditConfirmed, onRemoveConfirmed, onSaveDraft, onProceed,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const needsRevalCount = confirmedPassengers.filter((p) => p.needsRevalidation).length;
  const [pendingRemove, setPendingRemove] = useState<ConfirmedPassenger | null>(null);

  return (
    <div data-testid="travel-stage-1" className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold">{isBn ? 'ধাপ ১: যাত্রীর তথ্য' : 'Stage 1: Passenger Information'}</h2>
          <p className="text-xs text-slate-500">
            {isBn ? 'পরবর্তী ধাপে যেতে প্রতিটি যাত্রী নিশ্চিত করুন। চূড়ান্ত কর পরবর্তী ধাপে ভ্রমণের তারিখের ভিত্তিতে হিসাব করা হবে।' : 'Confirm each passenger before adding another or continuing. Illustrative tax is calculated on the travel date in the next stage.'}
          </p>
        </div>
        <AppButton actionType="secondary" size="small" previewRestricted startIcon={<Plus size={14} />} disabled={entryOpen} onClick={onOpenAddAnother}>
          {isBn ? 'আরেকজন যাত্রী যোগ করুন' : 'Add Another Passenger'}
        </AppButton>
      </div>

      <div data-testid="travel-taxpayer-context" className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-slate-700 dark:text-slate-200">
          {isAuthenticated
            ? (isBn ? `সাইন-ইন করদাতা: ${taxpayerName || 'Taxpayer'}` : `Signed-In Taxpayer: ${taxpayerName || 'Taxpayer'}`)
            : (isBn ? 'অতিথি / ওয়াক-ইন ভ্রমণ কর এন্ট্রি (লগইন বাধ্যতামূলক নয়)' : 'Guest / Walk-In Entry (sign-in optional)')}
        </span>
        <span className="font-mono text-teal-700 dark:text-teal-300">
          {isAuthenticated && taxpayerTin ? `TIN: ${taxpayerTin}` : (isBn ? 'ক্যানোনিকাল ভ্রমণ কর ফর্ম' : 'Canonical Travel Tax Flow')}
        </span>
      </div>

      {routeSeedError && <Alert severity="error" data-testid="travel-route-state-error">{routeSeedError}</Alert>}
      {needsRevalCount > 0 && (
        <Alert severity="warning" data-testid="travel-revalidation-notice">
          {isBn ? 'খসড়া বা পূর্বের চালান থেকে লোড করা যাত্রীদের মাস্ক করা পাসপোর্ট নম্বর পুনরায় লিখে নিশ্চিত করুন।' : 'Passengers loaded from a saved draft or previous challan require full passport re-entry and confirmation.'}
        </Alert>
      )}
      {errors.passport && !entryOpen && <Alert severity="error">{errors.passport}</Alert>}

      {confirmedPassengers.length > 0 && (
        <div data-testid="confirmed-passengers-list" className="space-y-2">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">{isBn ? `নিশ্চিত যাত্রী (${confirmedPassengers.length})` : `Confirmed Passengers (${confirmedPassengers.length})`}</p>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
            {confirmedPassengers.map((p, idx) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs">
                <div>
                  <strong className="text-slate-900 dark:text-white">#{idx + 1} {p.passengerName}</strong>
                  <span className="ml-2 font-mono text-slate-500">{p.passportType} · {p.passportMasked}</span>
                  <span className="ml-2 font-mono text-slate-500">DOB: {p.dob}</span>
                  {p.nationality && <span className="ml-2 text-slate-500">({p.nationality})</span>}
                  {p.needsRevalidation && <span className="ml-2 text-amber-700 dark:text-amber-400 font-semibold">{isBn ? 'পাসপোর্ট পুনঃযাচাই প্রয়োজন' : 'Revalidate Passport'}</span>}
                </div>
                <div className="flex items-center gap-1">
                  <AppIconButton size="small" aria-label={`Edit passenger ${p.passengerName}`} onClick={() => onEditConfirmed(p.id)}><Edit3 size={14} /></AppIconButton>
                  <AppIconButton size="small" intent="destructive" aria-label={`Remove passenger ${p.passengerName}`} onClick={() => setPendingRemove(p)}><Trash2 size={14} /></AppIconButton>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {entryOpen && (
        <div className="p-4 sm:p-5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-4">
          <Tabs
            value={draft.passportType}
            onChange={(_, val: 'BD' | 'Foreign') => onChangeDraft({ ...draft, passportType: val, passportNumber: '', passengerName: '', dob: '', nationality: '', bdChecked: false })}
            aria-label="Passport Nationality Type"
          >
            <Tab value="BD" label={isBn ? 'বাংলাদেশি পাসপোর্ট' : 'Bangladeshi'} />
            <Tab value="Foreign" label={isBn ? 'বিদেশি পাসপোর্ট' : 'Foreign'} />
          </Tabs>

          <TravelPassportFields draft={draft} errors={errors} onChangeDraft={onChangeDraft} onCheckBdPassport={onCheckBdPassport} />

          <div className="pt-1 space-y-2">
            <AppCheckbox
              checked={draft.medicalAssessment}
              previewRestricted
              onChange={(event) => onChangeDraft({ ...draft, medicalAssessment: event.target.checked })}
              label={isBn ? 'চিকিৎসাজনিত অব্যাহতি মূল্যায়নের আবেদন (বহির্গমন বন্দরে ব্যক্তিগত যাচাই)' : 'Request individual medical exemption assessment at departure port'}
            />
            {draft.medicalAssessment && (
              <Alert severity="warning" data-testid="medical-assessment-block">
                {isBn
                  ? 'চিকিৎসাজনিত অব্যাহতি অনলাইনে দেওয়া হয় না। ব্যক্তিগত মূল্যায়নের জন্য অনুগ্রহ করে বহির্গমন বন্দরের কর ডেস্কে নথিপত্রসহ যোগাযোগ করুন — এই ধাপ থেকে অনলাইনে এগিয়ে যাওয়া যাবে না।'
                  : 'Medical exemptions are not granted automatically online. Report to the departure port tax desk for individual manual assessment — online continuation is blocked while checked.'}
              </Alert>
            )}
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            {confirmedPassengers.length > 0 && <AppButton type="button" actionType="secondary" size="small" onClick={onCancelEntry}>{t('cancel')}</AppButton>}
            <AppButton type="button" actionType="primary" size="small" previewRestricted disabled={draft.medicalAssessment} startIcon={<CheckCircle2 size={15} />} onClick={onConfirmPassenger}>
              {editingId ? (isBn ? 'যাত্রী হালনাগাদ ও নিশ্চিত' : 'Update & Confirm Passenger') : (isBn ? 'যাত্রী নিশ্চিত করুন' : 'Confirm Passenger')}
            </AppButton>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        {isAuthenticated ? <AppButton type="button" actionType="secondary" previewRestricted onClick={onSaveDraft}>{t('saveDraft')}</AppButton> : <span />}
        <AppButton type="button" actionType="primary" previewRestricted disabled={confirmedPassengers.length === 0 || draft.medicalAssessment || entryOpen} endIcon={<ArrowRight size={16} />} onClick={onProceed}>
          {isBn ? 'ভ্রমণের তথ্যে যান' : 'Proceed to Travel Details'}
        </AppButton>
      </div>

      <AppConfirmDialog
        open={Boolean(pendingRemove)}
        onClose={() => setPendingRemove(null)}
        intent="destructive"
        title={isBn ? 'যাত্রী তালিকা থেকে সরাবেন?' : 'Remove Passenger?'}
        message={
          pendingRemove
            ? (isBn ? `"${pendingRemove.passengerName}" (${pendingRemove.passportMasked}) যাত্রীকে তালিকা থেকে সরাতে চান?` : `Remove "${pendingRemove.passengerName}" (${pendingRemove.passportMasked}) from this Travel Tax list?`)
            : ''
        }
        confirmLabel={isBn ? 'সরান' : 'Remove'}
        cancelLabel={t('cancel')}
        onConfirm={() => { if (pendingRemove) onRemoveConfirmed(pendingRemove.id); }}
      />
    </div>
  );
};
