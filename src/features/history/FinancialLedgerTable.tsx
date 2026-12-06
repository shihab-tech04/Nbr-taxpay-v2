import React from 'react';
import { ArrowRight } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppLedgerTableShell } from '../../design-system/tables';
import { getRecordedLedgerLawReference } from '../../shared/ledgerLawReferences';
import {
  ledgerDisplayParties,
  maskTransactionName,
  maskTransactionTin,
  transactionMoreLabel,
  type LedgerPartyDescriptor,
} from '../../shared/transactionTableSummary';
import { TaxHeadLawInfo } from '../../components/payments/TaxHeadLawInfo';
import type { Language } from '../../types/tax';
import { formatMinorBdt, type TaxAccountEvent } from './historyLedgerTypes';

interface FinancialLedgerTableProps {
  visible: readonly TaxAccountEvent[];
  language: Language;
  simulationPresentation?: boolean;
  toolbar?: React.ReactNode;
  pagination?: React.ReactNode;
  onSelectEvent: (event: TaxAccountEvent) => void;
}

function formatTwoLineDate(value: string, language: Language): { date: string; time: string } {
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime())) return { date: '—', time: '' };
  const locale = language === 'bn' ? 'bn-BD' : 'en-GB';
  return {
    date: new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(parsed),
    time: new Intl.DateTimeFormat(locale, { timeStyle: 'short' }).format(parsed),
  };
}

const VerifiedSectionNote: React.FC<{ taxType?: string; dhara?: string; language: Language }> = ({ taxType, dhara, language }) => {
  const parts = [taxType, dhara].filter(Boolean).join(' · ');
  if (!parts) return null;
  const verified = dhara ? getRecordedLedgerLawReference(dhara, language) : null;
  return (
    <span className="mt-0.5 inline-flex max-w-full items-center gap-1 text-sm text-citizen-muted">
      <span className="break-words">{parts}</span>
      {verified && dhara && <TaxHeadLawInfo ledgerSection={dhara} language={language} />}
    </span>
  );
};

const PartyCell: React.FC<{ parties: readonly LedgerPartyDescriptor[]; language: Language }> = ({ parties, language }) => {
  const first = parties[0];
  if (!first) return <span className="text-sm text-citizen-muted">{language === 'bn' ? 'তথ্য নেই' : 'Not recorded'}</span>;
  const identifier = maskTransactionTin(first.tin);
  return (
    <div className="min-w-0 space-y-0.5 break-words text-sm font-normal">
      <p className="text-citizen-text">{maskTransactionName(first.name)}</p>
      {identifier && <p className="text-sm tabular-nums text-citizen-muted">{identifier}</p>}
      {first.secondary && first.secondary !== identifier && (
        <p className="text-sm text-citizen-muted">{first.secondary}</p>
      )}
      {parties.length > 1 && (
        <p className="text-sm text-citizen-primary">{transactionMoreLabel(parties.length - 1, language)}</p>
      )}
    </div>
  );
};

export const FinancialLedgerTable: React.FC<FinancialLedgerTableProps> = ({
  visible,
  language,
  simulationPresentation = false,
  toolbar,
  pagination,
  onSelectEvent,
}) => {
  const bn = language === 'bn';
  const t = (en: string, b: string) => (bn ? b : en);
  const unavailable = t('Not available', 'পাওয়া যায়নি');
  const formatAmount = (e: TaxAccountEvent) =>
    e.effectMinor !== null ? formatMinorBdt(Math.abs(e.effectMinor), language) : e.amountMinor !== null ? formatMinorBdt(e.amountMinor, language) : '—';
  const statusLabel = (e: TaxAccountEvent) =>
    simulationPresentation && e.status === 'SCENARIO_POSTED' ? t('Simulated posting', 'সিমুলেশন পোস্টিং') : e.status || unavailable;

  return (
    <AppLedgerTableShell
      isEmpty={visible.length === 0}
      emptyMessage={t(
        'No confirmed financial postings match the selected filters. Recorded payment activity remains available in Payment lifecycle.',
        'নির্বাচিত ফিল্টারে নিশ্চিত আর্থিক পোস্টিং নেই। পেমেন্টের ধাপসমূহে নথিভুক্ত কার্যক্রম দেখা যাবে।'
      )}
      tableTestId="financial-ledger-table"
      tableAriaLabel={t('Financial tax ledger', 'আর্থিক কর লেজার')}
      mobileCardsTestId="financial-ledger-mobile-cards"
      toolbar={toolbar}
      pagination={pagination}
      desktopHead={
        <thead>
          <tr>
            <th scope="col" data-column-key="payment">{t('Payment head', 'পেমেন্ট খাত')}</th>
            <th scope="col" data-column-key="date" className="whitespace-nowrap">{t('Date & time / AY', 'তারিখ ও সময় / করবর্ষ')}</th>
            <th scope="col" data-column-key="paid-by">{t('Facilitated by', 'সহায়তাকারী')}</th>
            <th scope="col" data-column-key="paid-for">{t('Facilitated for', 'যার জন্য পরিশোধ')}</th>
            <th scope="col" data-column-key="status" className="whitespace-nowrap">{t('Status', 'অবস্থা')}</th>
            <th scope="col" data-column-key="amount" className="text-right whitespace-nowrap">{t('Amount (৳)', 'পরিমাণ (৳)')}</th>
          </tr>
        </thead>
      }
      desktopBody={visible.map((e) => {
        const dt = formatTwoLineDate(e.occurredAt, language);
        const parties = ledgerDisplayParties(e, language);
        return (
          <tr key={e.id}>
            <td data-column-key="payment" className="max-w-[280px]">
              <AppButton
                actionType="secondary"
                surface="ghost"
                size="small"
                aria-label={t(`Details for ${e.title}`, `বিস্তারিত: ${e.title}`)}
                onClick={() => onSelectEvent(e)}
                className="!justify-start !text-left !px-0 !py-0 !normal-case !whitespace-normal !h-auto !min-w-0 !max-w-full"
              >
                <span className="text-base font-normal text-citizen-primary underline-offset-2 hover:underline text-left break-words">
                  {e.component || e.title}
                </span>
              </AppButton>
              <VerifiedSectionNote taxType={e.taxType} dhara={e.dhara} language={language} />
              <p className="text-sm text-citizen-muted break-words">{e.title}</p>
              {e.reference && <p className="text-sm text-citizen-muted break-all">{e.reference}</p>}
            </td>
            <td data-column-key="date" className="whitespace-nowrap">
              <span className="block text-base font-normal text-citizen-text">{dt.date}</span>
              {dt.time && <span className="block text-sm text-citizen-muted">{dt.time}</span>}
              <span className="block font-mono text-sm text-citizen-muted">{e.assessmentYear || unavailable}</span>
            </td>
            <td data-column-key="paid-by"><PartyCell parties={parties.by} language={language} /></td>
            <td data-column-key="paid-for"><PartyCell parties={parties.for} language={language} /></td>
            <td data-column-key="status" className="text-sm">
              <p className="text-base font-normal text-citizen-text">{statusLabel(e)}</p>
              {e.creditEvidenceStatus && (
                <p className="text-sm text-citizen-muted">
                  {e.creditEvidenceStatus === 'OFFICIAL_POSTING' ? t('Separate official posting', 'স্বতন্ত্র সরকারি পোস্টিং') : t('Credit not verified', 'ক্রেডিট যাচাই হয়নি')}
                </p>
              )}
            </td>
            <td data-column-key="amount" className="whitespace-nowrap text-right tabular-nums">
              <p className="font-mono font-normal text-citizen-text">{formatAmount(e)}</p>
              {e.effectMinor !== null && e.effectMinor !== 0 && (
                <p className="text-sm text-citizen-muted">{e.effectMinor > 0 ? t('Debit', 'ডেবিট') : t('Credit', 'ক্রেডিট')}</p>
              )}
            </td>
          </tr>
        );
      })}
      mobileCards={visible.map((e) => {
        const dt = formatTwoLineDate(e.occurredAt, language);
        const parties = ledgerDisplayParties(e, language);
        return (
          <li key={e.id} className="taxpay-mobile-table-card rounded-xl border border-citizen-border bg-citizen-surface p-3.5 text-sm space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="block text-base font-normal text-citizen-text break-words">{e.component || e.title}</span>
                <span className="block text-sm text-citizen-muted">{dt.date} {dt.time} · {e.assessmentYear || unavailable}</span>
                <VerifiedSectionNote taxType={e.taxType} dhara={e.dhara} language={language} />
              </div>
              <AppButton actionType="secondary" surface="outlined" size="small" endIcon={<ArrowRight size={14} />} onClick={() => onSelectEvent(e)}>
                {t('Details', 'বিস্তারিত')}
              </AppButton>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 border-t border-citizen-border pt-2 text-sm">
              <div className="min-w-0"><span className="block text-citizen-muted">{t('Facilitated by', 'সহায়তাকারী')}</span><PartyCell parties={parties.by} language={language} /></div>
              <div className="min-w-0"><span className="block text-citizen-muted">{t('Facilitated for', 'যার জন্য পরিশোধ')}</span><PartyCell parties={parties.for} language={language} /></div>
              <div className="min-w-0"><span className="block text-citizen-muted">{t('Status', 'অবস্থা')}</span><span className="font-normal text-citizen-text">{statusLabel(e)}</span></div>
              <div className="min-w-0"><span className="block text-citizen-muted">{t('Amount (৳)', 'পরিমাণ (৳)')}</span><span className="font-normal tabular-nums text-citizen-text">{formatAmount(e)}</span></div>
            </div>
          </li>
        );
      })}
    />
  );
};
