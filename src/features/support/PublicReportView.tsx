import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppButton } from '../../design-system/buttons';
import { AppAlert } from '../../design-system/feedback';
import { AppSelectField, AppTextArea, AppTextField } from '../../design-system/forms';
import { AppPageContainer, AppPageHeader } from '../../design-system/layout';
import { PUBLIC_PREVIEW } from '../../shared/previewMode';
import {
  PUBLIC_INCIDENT_CATEGORIES,
  createIncidentRequestKey,
  submitPublicIncidentReport,
  validatePublicIncidentInput,
  type PublicIncidentCategory,
  type PublicIncidentSubmission,
} from './publicIncidentReportLogic';

export const PublicReportView: React.FC = () => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const tr = (en: string, bn: string) => (isBn ? bn : en);

  const [category, setCategory] = useState<PublicIncidentCategory>('payment');
  const [details, setDetails] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [ack, setAck] = useState<PublicIncidentSubmission | null>(null);
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ category?: string; details?: string }>({});
  const [trackRef, setTrackRef] = useState('');
  const [trackStatus, setTrackStatus] = useState<string | null>(null);

  const selectedCategory = PUBLIC_INCIDENT_CATEGORIES.find((c) => c.value === category);

  const handleContinueReview = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors = validatePublicIncidentInput({ category, details }, isBn);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    setReviewing(true);
  };

  const handleSubmitConfirmed = () => {
    const res = submitPublicIncidentReport({
      category,
      details,
      requestKey: createIncidentRequestKey(),
      isPreview: PUBLIC_PREVIEW,
      isBn,
    });
    if (res.status === 'submitted') {
      setAck(res.record);
      setReviewing(false);
      setSubmitMessage(null);
    } else {
      setSubmitMessage(res.message);
      setReviewing(false);
    }
  };

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = trackRef.trim().toUpperCase();
    if (!cleaned) {
      setTrackStatus(tr('Enter a report reference (for example, KRB-...).', 'রিপোর্ট রেফারেন্স লিখুন (যেমন: KRB-...)।'));
      return;
    }
    if (ack && cleaned === ack.trackingReference.toUpperCase()) {
      setTrackStatus(tr('Received (recorded in this session)', 'জমা হয়েছে (এই সেশনে সংরক্ষিত)'));
      return;
    }
    setTrackStatus(
      tr(
        'Report status lookup requires a connected reporting service. Check the reference or call 16555.',
        'রিপোর্টের অবস্থা দেখতে সংযুক্ত রিপোর্টিং সেবা প্রয়োজন। রেফারেন্স যাচাই করুন বা ১৬৫৫৫ নম্বরে যোগাযোগ করুন।',
      ),
    );
  };

  const resetForm = () => {
    setCategory('payment');
    setDetails('');
    setReviewing(false);
    setAck(null);
    setSubmitMessage(null);
    setErrors({});
  };

  return (
    <AppPageContainer innerClassName="max-w-3xl space-y-6 pb-12" data-testid="public-report-view">
      <AppPageHeader
        title={tr('Report a problem', 'সমস্যা জানান')}
        subtitle={tr(
          'Describe an issue with a payment, receipt or account security.',
          'পেমেন্ট, রসিদ বা নিরাপত্তা সংক্রান্ত সমস্যার বিবরণ দিন।',
        )}
      />

      <section className="rounded-2xl border border-citizen-border bg-citizen-surface p-5 sm:p-6 space-y-4">
        {submitMessage && <AppAlert severity="warning">{submitMessage}</AppAlert>}

        {ack ? (
          <div className="space-y-3" data-testid="public-report-ack">
            <h2 className="text-lg font-semibold text-citizen-text">{tr('Report submitted', 'রিপোর্ট জমা হয়েছে')}</h2>
            <p className="text-sm text-citizen-muted" role="status">
              {tr('Save this reference for follow-up.', 'আপনার রেফারেন্স নম্বরটি সংরক্ষণ করুন।')}
            </p>
            <p className="font-mono text-base font-semibold text-citizen-text">{ack.trackingReference}</p>
            <p className="text-sm text-citizen-muted">
              {tr('Submitting a report does not verify or settle a payment.', 'রিপোর্ট জমা হওয়া মানে পেমেন্ট যাচাই বা নিষ্পত্তি হওয়া নয়।')}
            </p>
            <AppButton actionType="secondary" surface="outlined" size="small" onClick={resetForm}>
              {tr('New report', 'নতুন রিপোর্ট')}
            </AppButton>
          </div>
        ) : reviewing ? (
          <div className="space-y-4" data-testid="public-report-review">
            <h2 className="text-lg font-semibold text-citizen-text">{tr('Review your details', 'আপনার বিবরণ যাচাই করুন')}</h2>
            <dl className="space-y-2 text-sm">
              <div>
                <dt className="text-citizen-muted">{tr('Issue type', 'সমস্যার ধরন')}</dt>
                <dd className="font-medium text-citizen-text">{selectedCategory ? tr(selectedCategory.labelEn, selectedCategory.labelBn) : category}</dd>
              </div>
              <div>
                <dt className="text-citizen-muted">{tr('Details', 'বিবরণ')}</dt>
                <dd className="whitespace-pre-wrap text-citizen-text">{details}</dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-2">
              <AppButton actionType="secondary" surface="outlined" size="small" onClick={() => setReviewing(false)}>
                {tr('Edit', 'সম্পাদনা করুন')}
              </AppButton>
              <AppButton actionType="primary" size="small" onClick={handleSubmitConfirmed}>
                {tr('Submit report', 'রিপোর্ট জমা দিন')}
              </AppButton>
            </div>
          </div>
        ) : (
          <form onSubmit={handleContinueReview} className="space-y-4">
            <AppSelectField
              label={tr('Issue type', 'সমস্যার ধরন')}
              value={category}
              onChange={(e) => setCategory(e.target.value as PublicIncidentCategory)}
              options={PUBLIC_INCIDENT_CATEGORIES.map((c) => ({ value: c.value, label: tr(c.labelEn, c.labelBn) }))}
            />
            <AppTextArea
              label={tr('Describe the issue', 'সমস্যার বিবরণ লিখুন')}
              value={details}
              onChange={(e) => { setDetails(e.target.value); if (errors.details) setErrors({}); }}
              error={Boolean(errors.details)}
              helperText={errors.details}
              placeholder={tr('Do not include passwords, PINs or full card numbers.', 'পাসওয়ার্ড, পিন বা সম্পূর্ণ কার্ড নম্বর লিখবেন না।')}
              rows={4}
            />
            <AppButton type="submit" actionType="primary" geometry="action" size="small">
              {tr('Review details', 'বিবরণ যাচাই করুন')}
            </AppButton>
          </form>
        )}
      </section>

      <section className="rounded-2xl border border-citizen-border bg-citizen-surface p-5 sm:p-6 space-y-4" aria-labelledby="track-report-title">
        <h2 id="track-report-title" className="text-base font-semibold text-citizen-text">
          {tr('Track a report', 'রিপোর্টের অবস্থা দেখুন')}
        </h2>
        <form onSubmit={handleTrackSubmit} className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
          <div className="flex-1">
            <AppTextField
              label={tr('Report reference', 'রিপোর্ট রেফারেন্স')}
              value={trackRef}
              onChange={(e) => setTrackRef(e.target.value)}
              placeholder="KRB-..."
            />
          </div>
          <AppButton type="submit" actionType="secondary" surface="outlined" size="small">
            {tr('Check status', 'অবস্থা দেখুন')}
          </AppButton>
        </form>
        {trackStatus && <p className="text-sm text-citizen-muted" role="status">{trackStatus}</p>}
      </section>
    </AppPageContainer>
  );
};
