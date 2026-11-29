import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppSelectField, AppTextArea } from '../../design-system/forms';
import { AppDialog } from '../../design-system/modals';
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
      open={open} onClose={resetAndClose} isDirty={isDirty} dirtyCancelLabel={isBn ? 'বাতিল' : 'Cancel'} maxWidth="sm"
      disablePortal={disablePortal} id="unsolicited-report-dialog"
      closeLabel={isBn ? 'অযাচিত প্রতিবেদন বন্ধ করুন' : 'Close unsolicited report dialog'}
      title={
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 flex items-center justify-center shrink-0">
            <ShieldAlert size={20} />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {isBn ? 'অযাচিত পেমেন্ট প্রতিবেদন' : 'Report Unsolicited Payment'}
            </h3>
            <p className="text-xs font-mono text-slate-500">{entry.originalTransactionRef}</p>
          </div>
        </div>
      }
      actions={
        displayReport ? (
          <AppButton actionType="primary" size="small" onClick={resetAndClose}>{t('close')}</AppButton>
        ) : (
          <div className="flex flex-wrap justify-end gap-2 w-full">
            <AppButton actionType="secondary" size="small" onClick={resetAndClose}>{t('cancel')}</AppButton>
            <AppButton actionType="primary" size="small" type="submit" form="unsolicited-report-form" data-testid="unsolicited-submit-btn">
              {isBn ? 'প্রতিবেদন জমা দিন' : 'Submit Report'}
            </AppButton>
          </div>
        )
      }
    >
      <div className="space-y-4">
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 grid grid-cols-2 gap-2 text-xs">
          <div>
            <span className="text-slate-500 block">{isBn ? 'মূল রেফারেন্স' : 'Original Reference'}</span>
            <strong className="font-mono text-slate-900 dark:text-white">{entry.originalTransactionRef}</strong>
          </div>
          <div>
            <span className="text-slate-500 block">{isBn ? 'প্রদানকারী (Payer)' : 'Paid By (Payer)'}</span>
            <span className="font-medium text-slate-800 dark:text-slate-200">{entry.payerName} ({entry.payerTin})</span>
          </div>
          <div>
            <span className="text-slate-500 block">{t('challanNumberLabel')}</span>
            <span className="font-mono">{entry.challanNumber}</span>
          </div>
          <div>
            <span className="text-slate-500 block">{isBn ? 'বরাদ্দকৃত পরিমাণ' : 'Allocated Amount'}</span>
            <strong className="font-mono text-teal-700 dark:text-teal-400">৳ {entry.allocatedAmount.toLocaleString()}</strong>
          </div>
        </div>

        {displayReport ? (
          <div ref={statusCardRef} tabIndex={-1} data-testid="unsolicited-report-status-card" className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2 text-xs focus:outline-none">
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
            <p className="text-slate-600 dark:text-slate-400">{displayReport.details}</p>
          </div>
        ) : (
          <form id="unsolicited-report-form" onSubmit={handleSubmit} noValidate className="space-y-4">
            {errors.banner && (
              <div role="alert" className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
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
              label={isBn ? 'বিস্তারিত বিবরণ' : 'Report Details'} value={details} rows={3} required error={Boolean(errors.details)}
              helperText={errors.details || (isBn ? 'ন্যূনতম ১০ অক্ষর (সর্বোচ্চ ৫০০ অক্ষর)। মূল লেনদেন অপরিবর্তিত থাকবে।' : 'Required (10–500 characters). Original payer transaction remains unmodified.')}
              onChange={(e) => { setDetails(e.target.value); if (errors.details) setErrors((p) => ({ ...p, details: undefined })); }}
              placeholder={isBn ? 'উদাহরণ: আমি এই করদাতাকে আমার টিআইএন-এ কোনো কর পরিশোধের অনুমতি দেইনি।' : 'Example: I did not authorize this taxpayer to make a payment under my TIN.'}
            />
          </form>
        )}
      </div>
    </AppDialog>
  );
};
