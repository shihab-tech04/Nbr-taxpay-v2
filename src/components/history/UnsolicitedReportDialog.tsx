import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppSelectField, AppTextArea } from '../../design-system/forms';
import { AppDialog } from '../../design-system/modals';
import { ReceivedPaymentNoticeDetails } from './ReceivedPaymentNoticeDetails';
import type { ReceivedPaymentEntry } from '../../shared/receivedPaymentsLogic';
import {
  findActiveReportForRef,
  getUnsolicitedReasonLabel,
  getUnsolicitedStatusLabel,
  UNSOLICITED_REPORT_REASONS,
  validateUnsolicitedReportForm,
  type UnsolicitedReportFieldErrors,
} from '../../shared/unsolicitedReportsLogic';
import type { UnsolicitedPaymentReport, UnsolicitedReportReason } from '../../types/tax';

interface UnsolicitedReportDialogProps {
  open: boolean;
  onClose: () => void;
  entry: ReceivedPaymentEntry | null;
  recipientScope: string;
  existingReports: readonly UnsolicitedPaymentReport[];
  onSubmitReport: (input: {
    originalTransactionRef: string;
    reason: UnsolicitedReportReason;
    details: string;
  }) => UnsolicitedPaymentReport | null;
  disablePortal?: boolean;
}

export const UnsolicitedReportDialog: React.FC<UnsolicitedReportDialogProps> = ({
  open,
  onClose,
  entry,
  recipientScope,
  existingReports,
  onSubmitReport,
  disablePortal = false,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n?.language === 'bn';
  const [reason, setReason] = useState<UnsolicitedReportReason | ''>('');
  const [details, setDetails] = useState('');
  const [errors, setErrors] = useState<UnsolicitedReportFieldErrors>({});
  const [submittedReport, setSubmittedReport] = useState<UnsolicitedPaymentReport | null>(null);
  const statusCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && submittedReport) statusCardRef.current?.focus();
  }, [open, submittedReport]);

  if (!entry) return null;

  const activeExisting = findActiveReportForRef(existingReports, recipientScope, entry.originalTransactionRef);
  const isDirty = Boolean(!submittedReport && !activeExisting && (reason || details.trim()));

  const resetAndClose = () => {
    setReason('');
    setDetails('');
    setErrors({});
    setSubmittedReport(null);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateUnsolicitedReportForm(
      { originalTransactionRef: entry.originalTransactionRef, reason, details },
      existingReports,
      recipientScope,
      isBn
    );
    if (errs.reason || errs.details || errs.banner) {
      setErrors(errs);
      return;
    }
    const created = onSubmitReport({
      originalTransactionRef: entry.originalTransactionRef,
      reason: reason as UnsolicitedReportReason,
      details: details.trim(),
    });
    if (!created) {
      setErrors({
        banner: isBn
          ? 'প্রতিবেদন জমা দেওয়া যায়নি বা ইতিমধ্যেই একটি সক্রিয় প্রতিবেদন রয়েছে।'
          : 'Could not log report or an active report already exists for this reference.',
      });
      return;
    }
    setErrors({});
    setSubmittedReport(created);
  };

  const displayReport = submittedReport ?? activeExisting ?? null;

  return (
    <AppDialog
      open={open} onClose={resetAndClose} isDirty={isDirty} dirtyCancelLabel={isBn ? 'বাতিল' : 'Cancel'} maxWidth="sm" headerVariant="v1"
      responsiveBottomSheet disablePortal={disablePortal} id="unsolicited-report-dialog"
      closeLabel={isBn ? 'অযাচিত প্রতিবেদন বন্ধ করুন' : 'Close unsolicited report dialog'}
      title={
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 flex items-center justify-center shrink-0">
            <ShieldAlert size={20} />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {isBn ? 'অপরিচিত বা অননুমোদিত পেমেন্ট প্রতিবেদন' : 'Report Unsolicited Payment'}
            </h3>
            <p className="text-sm font-mono text-slate-500">{entry.originalTransactionRef}</p>
          </div>
        </div>
      }
      actions={({ requestClose }) =>
        displayReport ? (
          <AppButton actionType="primary" geometry="action" size="small" onClick={resetAndClose}>{t('close')}</AppButton>
        ) : (
          <>
            <AppButton actionType="secondary" geometry="action" size="small" onClick={() => requestClose()}>{t('cancel')}</AppButton>
            <AppButton actionType="primary" geometry="action" size="small" type="submit" form="unsolicited-report-form" data-testid="unsolicited-submit-btn" sx={{ flex: '1 1 0' }}>
              {isBn ? 'প্রতিবেদন জমা দিন' : 'Submit Report'}
            </AppButton>
          </>
        )
      }
    >
      <div className="space-y-4">
        <ReceivedPaymentNoticeDetails entry={entry} isBn={isBn} variant="report" />

        {displayReport ? (
          <div ref={statusCardRef} tabIndex={-1} data-testid="unsolicited-report-status-card" className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2 text-sm focus:outline-none">
            <div className="flex items-center gap-2 font-bold text-emerald-800 dark:text-emerald-200">
              <CheckCircle2 size={16} />
              <span>
                {submittedReport
                  ? (isBn ? 'অযাচিত পেমেন্ট প্রতিবেদন নথিভুক্ত হয়েছে' : 'Unsolicited payment report recorded')
                  : (isBn ? 'এই রেফারেন্সে সক্রিয় প্রতিবেদন বিদ্যমান' : 'Active unsolicited report already logged')}
              </span>
            </div>
            <div className="font-mono text-slate-700 dark:text-slate-300">
              {displayReport.ticketNumber} · {getUnsolicitedStatusLabel(displayReport.status, isBn)}
            </div>
            <div className="text-slate-700 dark:text-slate-300">
              <strong>{isBn ? 'কারণ:' : 'Reason:'}</strong> {getUnsolicitedReasonLabel(displayReport.reason, isBn)}
            </div>
            {displayReport.details ? <p className="text-slate-600 dark:text-slate-400">{displayReport.details}</p> : null}
          </div>
        ) : (
          <form id="unsolicited-report-form" onSubmit={handleSubmit} noValidate className="space-y-4">
            {errors.banner && (
              <div role="alert" className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 text-sm text-rose-700 flex items-center gap-2">
                <AlertTriangle size={15} className="shrink-0" />
                <span>{errors.banner}</span>
              </div>
            )}
            <AppSelectField
              label={isBn ? 'প্রতিবেদনের কারণ' : 'Reason for Report'} value={reason} required error={Boolean(errors.reason)}
              helperText={errors.reason || (isBn ? 'কেন এই পেমেন্ট অযাচিত মনে করছেন তা নির্বাচন করুন।' : 'Select why this allocation was unexpected or unauthorized.')}
              onChange={(e) => { setReason(e.target.value as UnsolicitedReportReason | ''); if (errors.reason) setErrors((p) => ({ ...p, reason: undefined })); }}
              options={[
                { value: '', label: isBn ? '-- কারণ নির্বাচন করুন --' : '-- Select Reason --' },
                ...UNSOLICITED_REPORT_REASONS.map((r) => ({ value: r.value, label: isBn ? r.labelBn : r.labelEn })),
              ]}
            />
            <AppTextArea
              label={isBn ? 'অতিরিক্ত বিবরণ (ঐচ্ছিক)' : 'Additional details (optional)'} value={details} rows={3} error={Boolean(errors.details)}
              slotProps={{ htmlInput: { maxLength: 500 } }}
              helperText={errors.details || `${details.length}/500 · ${isBn ? 'ঐচ্ছিক। মূল লেনদেন অপরিবর্তিত থাকবে।' : 'Optional. Original payer transaction remains unmodified.'}`}
              onChange={(e) => { setDetails(e.target.value); if (errors.details) setErrors((p) => ({ ...p, details: undefined })); }}
              placeholder={isBn ? 'প্রাসঙ্গিক তথ্য দিন (ঐচ্ছিক)' : 'Provide any relevant information (optional)'}
            />
          </form>
        )}
      </div>
    </AppDialog>
  );
};
