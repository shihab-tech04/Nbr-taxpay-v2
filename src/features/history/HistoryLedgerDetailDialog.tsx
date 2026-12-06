import React from 'react';
import { ArrowRight, Clock3, FileText } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppDialog } from '../../design-system/modals';
import { getRecordedLedgerLawReference } from '../../shared/ledgerLawReferences';
import { maskTransactionTin } from '../../shared/transactionTableSummary';
import { TaxHeadLawInfo } from '../../components/payments/TaxHeadLawInfo';
import type { Language } from '../../types/tax';
import {
  formatLedgerDateTime,
  formatMinorBdt,
  type PaymentLifecycleRecord,
  type TaxAccountEvent,
} from './historyLedgerTypes';

interface HistoryLedgerDetailDialogProps {
  selectedEvent: TaxAccountEvent | null;
  selectedPayment: PaymentLifecycleRecord | null;
  language: Language;
  canShowBalance?: boolean;
  simulationPresentation?: boolean;
  onCloseEvent: () => void;
  onClosePayment: () => void;
  onOpenPayment?: (paymentId: string) => void;
  disablePortal?: boolean;
}

const FactItem: React.FC<{ title: string; value: React.ReactNode }> = ({ title, value }) => (
  <div className="min-w-0">
    <dt className="text-sm text-citizen-muted">{title}</dt>
    <dd className="mt-0.5 break-words text-sm font-normal text-citizen-text">{value || '—'}</dd>
  </div>
);

export const HistoryLedgerDetailDialog: React.FC<HistoryLedgerDetailDialogProps> = ({
  selectedEvent,
  selectedPayment,
  language,
  canShowBalance = false,
  simulationPresentation = false,
  onCloseEvent,
  onClosePayment,
  onOpenPayment,
  disablePortal = false,
}) => {
  const bn = language === 'bn';
  const t = (en: string, b: string) => (bn ? b : en);
  const unavailable = t('Not available', 'পাওয়া যায়নি');

  const stateText = (value?: string) => {
    if (!value) return t('Not verified', 'যাচাই হয়নি');
    const known: Record<string, [string, string]> = {
      'Not verified': ['Not verified', 'যাচাই হয়নি'],
      SIMULATED_SUCCESS: ['Payment record saved', 'পেমেন্ট রেকর্ড সংরক্ষিত'],
      PENDING: ['Pending', 'অপেক্ষমাণ'],
    };
    return known[value] ? t(...known[value]) : value;
  };

  const eventStatusText = selectedEvent
    ? (selectedEvent.simulationOnly && simulationPresentation && selectedEvent.status === 'SCENARIO_POSTED'
        ? t('Simulated posting', 'সিমুলেটেড পোস্টিং')
        : selectedEvent.status || '—')
    : '—';
  const verifiedLawRef = selectedEvent?.dhara ? getRecordedLedgerLawReference(selectedEvent.dhara, language) : null;

  return (
    <>
      {selectedEvent && (
        <AppDialog
          open
          disablePortal={disablePortal}
          onClose={onCloseEvent}
          maxWidth="md"
          headerVariant="v1"
          responsiveBottomSheet
          id="tax-event-details-dialog"
          title={selectedEvent.title}
          actions={onOpenPayment && selectedEvent.paymentId ? (
            <AppButton
              actionType="primary"
              geometry="action"
              size="small"
              startIcon={<FileText size={15} />}
              endIcon={<ArrowRight size={14} />}
              onClick={() => {
                const id = selectedEvent.paymentId!;
                onCloseEvent();
                onOpenPayment(id);
              }}
            >
              {t('Open payment', 'পেমেন্ট দেখুন')}
            </AppButton>
          ) : undefined}
        >
          <section className="space-y-4 text-sm" data-testid="tax-event-details">
            <div className="flex items-center gap-2 text-citizen-muted"><Clock3 size={15} />{formatLedgerDateTime(selectedEvent.occurredAt, language)}</div>
            {selectedEvent.simulationOnly && simulationPresentation && (
              <p role="note" className="rounded-lg border border-citizen-status-warning/30 bg-citizen-status-warning-bg p-3 font-normal text-citizen-status-warning">
                {t('Simulation only — no official financial effect.', 'শুধু সিমুলেশন — এর কোনো সরকারি আর্থিক প্রভাব নেই।')}
              </p>
            )}
            <p className="rounded-lg border border-citizen-border bg-citizen-surface-subtle p-3 text-citizen-text">
              {t('Ledger events retain their recorded source; corrections must be added as linked events.', 'লেজারের মূল ঘটনাটি অপরিবর্তিত থাকে; সংশোধন নতুন সংযুক্ত ঘটনা হিসেবে যোগ হয়।')}
            </p>
            <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <FactItem title={t('Ledger entry ID', 'লেজার এন্ট্রি আইডি')} value={selectedEvent.id} />
              <FactItem title={t('Tax event ID', 'কর ঘটনার আইডি')} value={selectedEvent.taxEventId || unavailable} />
              <FactItem title={t('Timestamp', 'সময়')} value={formatLedgerDateTime(selectedEvent.occurredAt, language)} />
              <FactItem title={t('Tax type', 'করের ধরন')} value={selectedEvent.taxType || unavailable} />
              <FactItem title={t('Effect on balance', 'ব্যালেন্সের প্রভাব')} value={selectedEvent.effectMinor === null ? t('None confirmed', 'নিশ্চিত নয়') : formatMinorBdt(selectedEvent.effectMinor, language)} />
              <FactItem title={t('Debit (৳)', 'ডেবিট (৳)')} value={selectedEvent.effectMinor !== null && selectedEvent.effectMinor > 0 ? formatMinorBdt(selectedEvent.effectMinor, language) : '—'} />
              <FactItem title={t('Credit (৳)', 'ক্রেডিট (৳)')} value={selectedEvent.effectMinor !== null && selectedEvent.effectMinor < 0 ? formatMinorBdt(-selectedEvent.effectMinor, language) : '—'} />
              <FactItem title={t('Running balance (৳)', 'চলমান ব্যালেন্স (৳)')} value={canShowBalance && selectedEvent.balanceAfterMinor !== null ? formatMinorBdt(selectedEvent.balanceAfterMinor, language) : unavailable} />
              <FactItem title={t('Recorded payer', 'নথিভুক্ত পরিশোধকারী')} value={[selectedEvent.payerName, maskTransactionTin(selectedEvent.payerTin)].filter(Boolean).join(' · ') || unavailable} />
              <FactItem title={t('Recorded taxpayer', 'নথিভুক্ত করদাতা')} value={[selectedEvent.taxpayerName, maskTransactionTin(selectedEvent.taxpayerTin)].filter(Boolean).join(' · ') || unavailable} />
              <FactItem title={t('Actor', 'কার্যকারী')} value={selectedEvent.actor} />
              <FactItem title={t('Source system', 'উৎস সিস্টেম')} value={selectedEvent.source} />
              {(selectedEvent.sourceCode || selectedEvent.dhara) && (
                <FactItem
                  title={t('Dhara / section', 'ধারা')}
                  value={selectedEvent.dhara
                    ? <span className="inline-flex items-start gap-1">{selectedEvent.dhara}{verifiedLawRef && <TaxHeadLawInfo ledgerSection={selectedEvent.dhara} language={language} />}</span>
                    : t('Not supplied', 'উৎসে নেই')}
                />
              )}
              {selectedEvent.creditEvidenceStatus && (
                <FactItem
                  title={t('Tax credit evidence', 'কর ক্রেডিটের প্রমাণ')}
                  value={selectedEvent.creditEvidenceStatus === 'OFFICIAL_POSTING' ? t('Separate official posting', 'স্বতন্ত্র সরকারি পোস্টিং') : t('Not verified by this record', 'এই রেকর্ডে যাচাই হয়নি')}
                />
              )}
              <FactItem title={t('Year · component', 'বর্ষ · খাত')} value={`${selectedEvent.assessmentYear} · ${selectedEvent.component}`} />
              <FactItem title={t('Amount', 'পরিমাণ')} value={selectedEvent.amountMinor === null ? '—' : formatMinorBdt(selectedEvent.amountMinor, language)} />
              <FactItem title={t('Payment transaction', 'পেমেন্ট লেনদেন')} value={selectedEvent.paymentId || unavailable} />
              <FactItem title={t('Challan', 'চালান')} value={selectedEvent.challanNo || unavailable} />
              <FactItem title={t('Reference', 'রেফারেন্স')} value={selectedEvent.reference || '—'} />
              <FactItem title={t('Status', 'অবস্থা')} value={eventStatusText} />
            </dl>
            {selectedEvent.reason && <p className="whitespace-pre-wrap break-words text-citizen-muted">{selectedEvent.reason}</p>}
            {selectedEvent.linkedReferences?.length ? (
              <div>
                <h3 className="mb-1 font-semibold text-citizen-text">{t('Related references', 'সংযুক্ত রেফারেন্স')}</h3>
                <p className="break-all text-citizen-muted">{selectedEvent.linkedReferences.join(' · ')}</p>
              </div>
            ) : null}
          </section>
        </AppDialog>
      )}

      {selectedPayment && (
        <AppDialog
          open
          disablePortal={disablePortal}
          onClose={onClosePayment}
          maxWidth="md"
          headerVariant="v1"
          responsiveBottomSheet
          title={t('Payment details', 'পেমেন্টের বিবরণ')}
        >
          <div className="space-y-4 text-sm" data-testid="payment-lifecycle-details">
            <div className="rounded-xl border border-citizen-border bg-citizen-surface p-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-citizen-muted">{t('Payment record', 'পেমেন্ট রেকর্ড')}</p>
                <h3 className="mt-0.5 break-all text-sm font-semibold tabular-nums text-citizen-text">{selectedPayment.reference}</h3>
              </div>
              <span className="text-lg font-normal tabular-nums text-citizen-text">{formatMinorBdt(selectedPayment.amountMinor, language)}</span>
            </div>
            <section className="rounded-xl border border-citizen-border p-4 space-y-2.5">
              <h3 className="font-semibold text-citizen-text">{t('Activity history', 'কার্যক্রমের ইতিহাস')}</h3>
              {selectedPayment.events.map((m) => (
                <div key={m.id} className="space-y-0.5">
                  <p className="font-normal text-citizen-text">{m.title}</p>
                  <p className="text-citizen-muted">{m.actor || unavailable} · {m.source || unavailable} · {formatLedgerDateTime(m.occurredAt, language)}</p>
                  {m.note && <p className="whitespace-pre-wrap break-words text-citizen-muted">{m.note}</p>}
                </div>
              ))}
            </section>
            <section className="rounded-xl border border-citizen-border p-4 space-y-3">
              <h3 className="font-semibold text-citizen-text">{t('Tax treatment', 'কর সমন্বয়')}</h3>
              <dl className="grid gap-3 sm:grid-cols-3">
                <FactItem title={t('Liability settled', 'নিষ্পত্তিকৃত করদায়')} value={stateText(selectedPayment.liabilitySettled)} />
                <FactItem title={t('Tax credit', 'কর ক্রেডিট')} value={stateText(selectedPayment.taxCreditStatus)} />
                <FactItem title={t('Remaining balance', 'অবশিষ্ট ব্যালেন্স')} value={stateText(selectedPayment.remainingBalance)} />
              </dl>
              <p className="text-citizen-muted">
                {t('A saved payment record is separate from Treasury settlement and tax-ledger credit. Credit is shown only when verified source events establish it.', 'সংরক্ষিত পেমেন্ট, ট্রেজারি নিষ্পত্তি ও কর লেজারের ক্রেডিট পৃথক। যাচাইকৃত উৎসে নিশ্চিত হলেই ক্রেডিট দেখানো হয়।')}
              </p>
            </section>
          </div>
        </AppDialog>
      )}
    </>
  );
};
