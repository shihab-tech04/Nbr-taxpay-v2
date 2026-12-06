import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, CheckCircle2, Edit3 } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { AppSelectField, AppTextArea } from '../../../design-system/forms';
import { AppDialog } from '../../../design-system/modals';
import { PUBLIC_PREVIEW } from '../../../shared/previewMode';
import {
  createIncidentRequestKey,
  PUBLIC_INCIDENT_CATEGORIES,
  submitPublicIncidentReport,
  validatePublicIncidentInput,
  type PublicIncidentCategory,
  type PublicIncidentSubmission,
} from '../publicIncidentReportLogic';

interface PublicIncidentReportDialogProps {
  open: boolean;
  onClose: () => void;
  disablePortal?: boolean;
}

export const PublicIncidentReportDialog: React.FC<PublicIncidentReportDialogProps> = ({
  open,
  onClose,
  disablePortal = false,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const [category, setCategory] = useState<PublicIncidentCategory>('payment');
  const [details, setDetails] = useState('');
  const [phase, setPhase] = useState<'edit' | 'review' | 'submitted'>('edit');
  const [requestKey, setRequestKey] = useState(() => createIncidentRequestKey());
  const [errors, setErrors] = useState<{ category?: string; details?: string }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedRecord, setSubmittedRecord] = useState<PublicIncidentSubmission | null>(null);

  const resetAll = () => {
    setCategory('payment');
    setDetails('');
    setPhase('edit');
    setRequestKey(createIncidentRequestKey());
    setErrors({});
    setSubmitError(null);
    setSubmittedRecord(null);
    onClose();
  };

  const handleReview = () => {
    const nextErrors = validatePublicIncidentInput({ category, details }, isBn);
    if (nextErrors.category || nextErrors.details) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    setSubmitError(null);
    setPhase('review');
  };

  const handleSubmit = () => {
    const res = submitPublicIncidentReport({ category, details, requestKey, isPreview: PUBLIC_PREVIEW, isBn });
    if (res.status === 'submitted') {
      setSubmitError(null);
      setSubmittedRecord(res.record);
      setPhase('submitted');
      return;
    }
    setSubmitError(res.message);
  };

  const categoryLabel = PUBLIC_INCIDENT_CATEGORIES.find((c) => c.value === category);
  const title = isBn ? 'সাধারণ সমস্যা প্রতিবেদন (পাবলিক ইনটেক)' : 'Report an Issue (Public Intake)';

  return (
    <AppDialog
      open={open}
      onClose={resetAll}
      title={title}
      maxWidth="md"
      headerVariant="v1"
      responsiveBottomSheet
      disablePortal={disablePortal}
      isDirty={phase !== 'submitted' && Boolean(details.trim())}
      id="public-incident-report-dialog"
      actions={
        PUBLIC_PREVIEW || phase === 'submitted' ? (
          <AppButton type="button" actionType="primary" geometry="action" size="small" onClick={resetAll}>
            {isBn ? 'বন্ধ করুন' : 'Done'}
          </AppButton>
        ) : phase === 'edit' ? (
          <>
            <AppButton type="button" actionType="secondary" geometry="action" size="small" onClick={resetAll}>
              {isBn ? 'বাতিল' : 'Cancel'}
            </AppButton>
            <AppButton type="button" actionType="primary" geometry="action" size="small" data-testid="incident-review-btn" onClick={handleReview} sx={{ flex: '1 1 0' }}>
              {isBn ? 'পর্যালোচনা করুন' : 'Review report'}
            </AppButton>
          </>
        ) : (
          <>
            <AppButton type="button" actionType="secondary" surface="outlined" geometry="action" size="small" startIcon={<Edit3 size={14} />} data-testid="incident-edit-btn" onClick={() => setPhase('edit')}>
              {isBn ? 'সম্পাদনা করুন' : 'Edit'}
            </AppButton>
            <AppButton type="button" actionType="primary" geometry="action" size="small" data-testid="incident-submit-btn" onClick={handleSubmit} sx={{ flex: '1 1 0' }}>
              {isBn ? 'পরীক্ষামূলক জমা দিন' : 'Submit test report'}
            </AppButton>
          </>
        )
      }
    >
      {PUBLIC_PREVIEW ? (
        <div role="status" data-testid="public-incident-unavailable" className="p-4 rounded-xl border border-citizen-status-warning/30 bg-citizen-status-warning-bg text-sm text-citizen-status-warning flex items-start gap-2.5">
          <AlertTriangle size={18} className="shrink-0 mt-0.5" />
          <p>
            {isBn
              ? 'এই পাবলিক প্রিভিউ সংস্করণে সাধারণ অভিযোগ জমা দেওয়া বন্ধ রয়েছে। কোনো ট্র্যাকিং রেফারেন্স তৈরি হয়নি; অনুগ্রহ করে ১৬৫৫৫ নম্বরে যোগাযোগ করুন।'
              : 'Hosted public incident submission is unavailable in this preview because backend intake is not connected. No tracking reference is issued; please call 16555 for assistance.'}
          </p>
        </div>
      ) : phase === 'edit' ? (
        <div className="space-y-4">
          <AppSelectField
            label={isBn ? 'সমস্যার ধরন' : 'Issue category'}
            value={category}
            onChange={(e) => setCategory(e.target.value as PublicIncidentCategory)}
            error={Boolean(errors.category)}
            helperText={errors.category}
            options={PUBLIC_INCIDENT_CATEGORIES.map((c) => ({ value: c.value, label: isBn ? c.labelBn : c.labelEn }))}
            slotProps={{ htmlInput: { 'data-testid': 'incident-category-select' } }}
          />
          <AppTextArea
            label={isBn ? 'বিস্তারিত বিবরণ (১০–৫০০ অক্ষর)' : 'Issue description (10–500 characters)'}
            value={details}
            onChange={(e) => {
              setDetails(e.target.value);
              if (errors.details) setErrors((p) => ({ ...p, details: undefined }));
            }}
            rows={4}
            error={Boolean(errors.details)}
            helperText={errors.details || `${details.trim().length}/500`}
            slotProps={{ htmlInput: { maxLength: 500, 'data-testid': 'incident-details-input' } }}
            required
          />
        </div>
      ) : phase === 'review' ? (
        <div className="space-y-3 text-sm" data-testid="incident-review-summary">
          <div className="p-4 rounded-xl bg-citizen-surface-subtle border border-citizen-border space-y-2 text-citizen-text">
            <div><span className="text-citizen-muted">{isBn ? 'ধরন:' : 'Category:'}</span> <span className="font-semibold">{isBn ? categoryLabel?.labelBn : categoryLabel?.labelEn}</span></div>
            <div><span className="text-citizen-muted">{isBn ? 'বিবরণ:' : 'Description:'}</span><p className="mt-1 whitespace-pre-wrap break-words">{details.trim()}</p></div>
          </div>
          {submitError && <div role="alert" className="p-3 rounded-xl bg-citizen-status-error-bg border border-citizen-status-error/30 text-citizen-status-error">{submitError}</div>}
        </div>
      ) : (
        <div className="space-y-3 text-sm" data-testid="incident-submitted-panel">
          <div className="p-4 rounded-xl border border-citizen-status-success/30 bg-citizen-status-success-bg flex items-start gap-2.5">
            <CheckCircle2 size={18} className="text-citizen-status-success shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-semibold text-citizen-status-success">
                {isBn ? 'স্থানীয় পরীক্ষামূলক রেফারেন্স তৈরি হয়েছে' : 'Synthetic test acknowledgement recorded'}
              </div>
              <div className="font-mono font-semibold text-citizen-text" data-testid="incident-tracking-ref">{submittedRecord?.trackingReference}</div>
            </div>
          </div>
          <p data-testid="incident-synthetic-notice" className="text-sm text-citizen-muted">
            {isBn
              ? 'সতর্কতা: এটি শুধু স্থানীয় পরীক্ষার কৃত্রিম রেফারেন্স; সরকারি এনবিআর বা অফিস ব্যবস্থায় কোনো অভিযোগ পাঠানো হয়নি।'
              : 'Test provenance only — this synthetic reference was issued by the isolated local adapter and is not a live NBR submission.'}
          </p>
        </div>
      )}
    </AppDialog>
  );
};
