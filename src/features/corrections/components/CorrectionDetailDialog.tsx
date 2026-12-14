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

export const CorrectionDetailDialog: React.FC<CorrectionDetailDialogProps> = ({ correction, onClose, disablePortal = false }) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const lang = isBn ? 'bn' : 'en';
  const canonicalStatus = correction ? resolveCaseLifecycleStatus(correction) : 'REQUESTED_FOR_CORRECTION';
  const historyEntries = correction ? buildPaymentStatusHistory({ cases: [correction] }, lang) : [];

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
        <div className="space-y-4 text-sm" data-testid="correction-detail-body">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-citizen-surface-subtle">
            <div><span className="text-citizen-muted block">{t('correctionTicketLabel')}</span><span className="font-mono font-normal text-citizen-text">{correction.ticketNumber || correction.id}</span></div>
            <div><span className="text-citizen-muted block mb-0.5">{t('status')}</span><PaymentStatusBadge status={canonicalStatus} language={lang} testId="correction-detail-status-badge" /></div>
            <div><span className="text-citizen-muted block">{t('challanNumberLabel')}</span><span className="font-mono font-normal text-citizen-text">{correction.challanNumber}</span></div>
            <div><span className="text-citizen-muted block">{isBn ? 'পেমেন্ট রেফারেন্স' : 'Payment Reference'}</span><span className="font-mono font-normal text-citizen-text">{correction.transactionRef || correction.transactionId}</span></div>
            {correction.taxpayerTin && <div><span className="text-citizen-muted block">{t('taxpayerTin')}</span><span className="font-mono font-normal text-citizen-text">{correction.taxpayerTin}</span></div>}
            <div><span className="text-citizen-muted block">{t('submissionDateLabel')}</span><span className="font-mono font-normal text-citizen-text">{correction.createdAt}</span></div>
          </div>

          <div className="p-3 rounded-xl border border-citizen-border space-y-2">
            <div className="font-normal text-citizen-text">{t('requestedChangesLabel')}</div>
            <div className="text-citizen-primary font-normal">{formatCorrectionChanges(correction, isBn)}</div>
            {(correction.currentHeadCode || correction.proposedHeadCode) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-citizen-border text-sm">
                <div>
                  <span className="text-citizen-muted block">{isBn ? 'বর্তমান তথ্য' : 'Current Values'}</span>
                  <div>AY: <span className="font-mono">{correction.currentAssessmentYear || '—'}</span></div>
                  <div>{correction.currentCircle || '—'}</div>
                  <div>[{correction.currentHeadCode || '—'}] {correction.currentHeadName || ''}</div>
                </div>
                <div>
                  <span className="text-citizen-muted block">{isBn ? 'প্রস্তাবিত তথ্য' : 'Proposed Values'}</span>
                  <div>AY: <span className="font-mono">{correction.proposedAssessmentYear || '—'}</span></div>
                  <div>{correction.proposedCircle || '—'}</div>
                  <div>[{correction.proposedHeadCode || '—'}] {correction.proposedHeadName || ''}</div>
                </div>
              </div>
            )}
          </div>

          <div>
            <div className="text-citizen-muted mb-1">{isBn ? 'আবেদনের বিস্তারিত কারণ' : 'Reason & Explanation'}</div>
            <p className="p-3 rounded-xl bg-citizen-surface-subtle text-citizen-text whitespace-pre-line">{correction.description}</p>
          </div>

          <StatusHistoryTimeline entries={historyEntries} language={lang} testId="correction-detail-timeline" />
        </div>
      )}
    </AppDialog>
  );
};
