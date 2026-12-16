import React from 'react';
import { useTranslation } from 'react-i18next';
import { formatCorrectionChanges } from '../../../shared/correctionLogic';
import { buildPaymentStatusHistory, resolveCaseLifecycleStatus } from '../../../shared/paymentStatusLifecycle';
import type { CorrectionRequest } from '../../../types/tax';
import { AppDialog } from '../../../design-system/modals';
import { PaymentStatusBadge } from '../../../components/payments/PaymentStatusBadge';
import { StatusHistoryTimeline } from '../../../components/payments/StatusHistoryTimeline';

interface CorrectionDetailDialogProps {
  correction: CorrectionRequest | null;
  onClose: () => void;
  disablePortal?: boolean;
}

interface DiffRow {
  key: string;
  fieldLabel: string;
  originalValue: string;
  requestedValue: string;
}

function buildDiffRows(correction: CorrectionRequest, isBn: boolean): DiffRow[] {
  const rows: DiffRow[] = [];
  if (correction.currentAssessmentYear || correction.proposedAssessmentYear) {
    rows.push({
      key: 'ay',
      fieldLabel: isBn ? 'করবর্ষ' : 'Assessment year',
      originalValue: correction.currentAssessmentYear || '—',
      requestedValue: correction.proposedAssessmentYear || '—',
    });
  }
  if (correction.currentCircle || correction.proposedCircle) {
    rows.push({
      key: 'circle',
      fieldLabel: isBn ? 'কর সার্কেল' : 'Tax circle',
      originalValue: correction.currentCircle || '—',
      requestedValue: correction.proposedCircle || '—',
    });
  }
  if (correction.currentHeadCode || correction.proposedHeadCode) {
    rows.push({
      key: 'head',
      fieldLabel: isBn ? 'পেমেন্ট খাত' : 'Payment head',
      originalValue: `[${correction.currentHeadCode || '—'}] ${correction.currentHeadName || ''}`.trim(),
      requestedValue: `[${correction.proposedHeadCode || '—'}] ${correction.proposedHeadName || ''}`.trim(),
    });
  }
  return rows;
}

export const CorrectionDetailDialog: React.FC<CorrectionDetailDialogProps> = ({ correction, onClose, disablePortal = false }) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const lang = isBn ? 'bn' : 'en';
  const canonicalStatus = correction ? resolveCaseLifecycleStatus(correction) : 'REQUESTED_FOR_CORRECTION';
  const historyEntries = correction ? buildPaymentStatusHistory({ cases: [correction] }, lang) : [];
  const diffs = correction ? buildDiffRows(correction, isBn) : [];
  const isDecided = Boolean(correction && (correction.status === 'Approved' || correction.status === 'Rejected'));

  return (
    <AppDialog
      open={Boolean(correction)}
      onClose={onClose}
      title={correction?.ticketNumber || correction?.challanNumber || t('corrections')}
      subtitle={correction ? `${correction.challanNumber} · ${correction.status}` : undefined}
      maxWidth="sm"
      headerVariant="v1"
      responsiveBottomSheet
      disablePortal={disablePortal}
      id="correction-detail-dialog"
    >
      {correction && (
        <div className="space-y-5 text-sm" data-testid="correction-detail-body">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 rounded-xl border border-citizen-border bg-citizen-surface-subtle px-5 py-4">
            <div className="min-w-0 space-y-1">
              <span className="block text-sm font-medium text-citizen-muted">
                {isBn ? 'জমা দেওয়ার তারিখ' : 'Submitted on'}
              </span>
              <p className="font-mono text-[15px] font-medium text-citizen-text m-0">{correction.createdAt}</p>
            </div>
            <div className="flex shrink-0 flex-col items-start gap-1.5 sm:items-end">
              <span className="text-sm font-medium text-citizen-muted">{t('status')}</span>
              <PaymentStatusBadge status={canonicalStatus} language={lang} testId="correction-detail-status-badge" />
            </div>
          </div>

          {(correction.ticketNumber || correction.id || correction.challanNumber) && (
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              {(correction.ticketNumber || correction.id) && (
                <div className="min-w-0">
                  <dt className="text-citizen-muted">{isBn ? 'কেস রেফারেন্স' : 'Case reference'}</dt>
                  <dd className="font-mono break-all text-citizen-text m-0" dir="ltr">
                    {correction.ticketNumber || correction.id}
                  </dd>
                </div>
              )}
              {correction.challanNumber && (
                <div className="min-w-0">
                  <dt className="text-citizen-muted">{isBn ? 'মূল পেমেন্টের রেফারেন্স' : 'Original payment reference'}</dt>
                  <dd className="font-mono break-all text-citizen-text m-0" dir="ltr">
                    {correction.challanNumber}
                  </dd>
                </div>
              )}
            </dl>
          )}

          <section className="space-y-2.5" aria-label={isBn ? 'প্রস্তাবিত পরিবর্তন' : 'Requested changes'}>
            <h3 className="text-base font-bold text-citizen-text m-0">
              {isBn ? 'প্রস্তাবিত পরিবর্তন' : 'Requested changes'}
            </h3>
            {diffs.length > 0 ? (
              <div className="overflow-x-auto rounded-xl border border-citizen-border bg-citizen-surface">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-citizen-border bg-citizen-surface-subtle text-citizen-text">
                      <th scope="col" className="px-4 py-3 font-medium">{isBn ? 'ক্ষেত্র' : 'Field'}</th>
                      <th scope="col" className="px-4 py-3 font-medium">{isBn ? 'মূল তথ্য' : 'Original value'}</th>
                      <th scope="col" className="px-4 py-3 font-semibold">{isBn ? 'প্রস্তাবিত তথ্য' : 'Requested value'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-citizen-border">
                    {diffs.map((diff) => (
                      <tr key={diff.key}>
                        <td className="px-4 py-3 font-semibold text-citizen-text">{diff.fieldLabel}</td>
                        <td className="px-4 py-3 text-citizen-muted">{diff.originalValue}</td>
                        <td className="px-4 py-3 font-semibold text-citizen-text">{diff.requestedValue}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="rounded-xl border border-citizen-border bg-citizen-surface px-4 py-3 text-citizen-primary">
                {formatCorrectionChanges(correction, isBn)}
              </div>
            )}
          </section>

          {correction.description && (
            <section className="space-y-2.5 border-t border-citizen-border pt-4" aria-label={isBn ? 'সংশোধনের কারণ' : 'Reason for correction'}>
              <h3 className="text-base font-bold text-citizen-text m-0">
                {isBn ? 'সংশোধনের কারণ' : 'Reason for correction'}
              </h3>
              <div className="rounded-xl border border-citizen-border bg-citizen-surface px-4 py-3.5 text-[15px] leading-relaxed text-citizen-text">
                <p className="whitespace-pre-wrap break-words m-0">{correction.description}</p>
              </div>
            </section>
          )}

          {isDecided && (
            <section className="space-y-2.5 border-t border-citizen-border pt-4" aria-label={isBn ? 'অফিসের সিদ্ধান্ত' : 'Office decision'}>
              <h3 className="text-base font-bold text-citizen-text m-0">
                {isBn ? 'অফিসের সিদ্ধান্ত' : 'Office decision'}
              </h3>
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-citizen-border bg-citizen-surface px-5 py-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <span className="block text-sm font-medium text-citizen-muted">{isBn ? 'সিদ্ধান্তের তারিখ ও সময়' : 'Decision date & time'}</span>
                  <p className="text-[15px] font-medium text-citizen-text m-0">{correction.createdAt}</p>
                </div>
                <div className="space-y-1">
                  <span className="block text-sm font-medium text-citizen-muted">{isBn ? 'পর্যালোচনার মন্তব্য' : 'Review remarks'}</span>
                  <p className="text-[15px] leading-relaxed text-citizen-text m-0">{isBn ? 'কোনো মন্তব্য লিপিবদ্ধ নেই।' : 'No remarks recorded.'}</p>
                </div>
              </div>
            </section>
          )}

          <StatusHistoryTimeline entries={historyEntries} language={lang} testId="correction-detail-timeline" />
        </div>
      )}
    </AppDialog>
  );
};
