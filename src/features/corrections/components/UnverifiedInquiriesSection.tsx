import React from 'react';
import { useTranslation } from 'react-i18next';
import type { UnverifiedCorrectionInquiry } from '../../../types/tax';

interface UnverifiedInquiriesSectionProps {
  inquiries: UnverifiedCorrectionInquiry[];
}

export const UnverifiedInquiriesSection: React.FC<UnverifiedInquiriesSectionProps> = ({ inquiries }) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';

  if (inquiries.length === 0) return null;

  return (
    <section className="space-y-3" data-testid="unverified-inquiries-section">
      <div>
        <h2 className="text-base font-semibold text-citizen-text">{t('unverifiedInquiryAction')}</h2>
        <p className="text-sm text-citizen-muted">
          {isBn
            ? 'অযাচাইকৃত অনুসন্ধানসমূহ কর ক্রেডিট, পরিমাণ বা মালিকানা পরিবর্তন করে না।'
            : 'Read-only inquiry intake logs; tax credit, paid amount, and ownership remain unchanged.'}
        </p>
      </div>
      <div className="space-y-2">
        {inquiries.map((inq) => (
          <div key={inq.id} className="p-4 rounded-xl bg-citizen-surface border border-citizen-border text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <strong className="font-mono font-semibold text-citizen-text">{inq.ticketNumber}</strong>
                <span className="font-mono text-citizen-primary">Ref: {inq.originalReference}</span>
              </div>
              <p className="text-citizen-text">{inq.reason}</p>
              <p className="text-sm text-citizen-muted">{isBn ? 'প্রত্যাশিত ফলাফল:' : 'Requested outcome:'} {inq.requestedOutcome}</p>
            </div>
            <div className="flex sm:flex-col items-end justify-between gap-1 shrink-0">
              <span className="px-2.5 py-0.5 rounded-full bg-citizen-surface-subtle text-citizen-text border border-citizen-border font-medium">
                {inq.status}
              </span>
              <span className="font-mono text-sm text-citizen-muted">{inq.createdAt}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
