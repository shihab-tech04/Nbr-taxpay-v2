import React from 'react';
import { ArrowRight } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppLedgerTableShell } from '../../design-system/tables';
import { TaxHeadLawInfo } from '../../components/payments/TaxHeadLawInfo';
import type { Language } from '../../types/tax';
import { formatLedgerDateTime, formatMinorBdt, type TaxAccountEvent } from './historyLedgerTypes';

interface HistoryLedgerTableProps {
  visible: readonly TaxAccountEvent[];
  totalCount: number;
  language: Language;
  canShowBalance: boolean;
  showRecordedScenarioBalance: boolean;
  showExternalSources: boolean;
  toolbar?: React.ReactNode;
  pagination?: React.ReactNode;
  onSelectEvent: (event: TaxAccountEvent) => void;
}

const LedgerSectionCell: React.FC<{ section: string; language: Language }> = ({ section, language }) => (
  <span className="inline-flex max-w-full items-start gap-1">
    <span className="min-w-0 break-words">{section}</span>
    <TaxHeadLawInfo ledgerSection={section} language={language} />
  </span>
);

export const HistoryLedgerTable: React.FC<HistoryLedgerTableProps> = ({
  visible, totalCount, language, canShowBalance, showRecordedScenarioBalance, showExternalSources, toolbar, pagination, onSelectEvent,
}) => {
  const bn = language === 'bn';
  const t = (en: string, b: string) => (bn ? b : en);

  return (
    <AppLedgerTableShell
      isEmpty={visible.length === 0}
      emptyMessage={
        totalCount === 0
          ? t('No recorded tax events found for this account.', 'এই অ্যাকাউন্টে কোনো নথিভুক্ত কর ঘটনা পাওয়া যায়নি।')
          : t('No recorded events match the selected filters.', 'নির্বাচিত ফিল্টারে কোনো ঘটনা পাওয়া যায়নি।')
      }
      tableTestId="event-ledger-table"
      tableAriaLabel={t('Tax event ledger', 'কর ঘটনার লেজার')}
      tableClassName={`taxpay-ledger-table hidden w-full text-left md:table ${showExternalSources ? 'min-w-[960px]' : ''}`}
      scrollNote={t(
        'Scroll the ledger for additional source columns; event, credit and balance stay visible.',
        'উৎসের অতিরিক্ত কলাম দেখতে লেজারটি পাশে স্ক্রল করুন; ঘটনা, ক্রেডিট ও ব্যালেন্স দেখা যাবে।'
      )}
      scrollRegionAriaLabel={t('Scrollable tax event ledger', 'স্ক্রলযোগ্য কর ঘটনার লেজার')}
      toolbar={toolbar}
      pagination={pagination}
      desktopHead={
        <thead>
          <tr>
            <th scope="col" data-column-key="date" className="whitespace-nowrap">{t('Date / time', 'তারিখ / সময়')}</th>
            <th scope="col" data-column-key="event">{t('Event', 'ঘটনা')}</th>
            <th scope="col" data-column-key="year">{t('Year · component', 'বর্ষ · খাত')}</th>
            {showExternalSources && <th scope="col" data-column-key="dhara">{t('Dhara / section', 'ধারা')}</th>}
            <th scope="col" data-column-key="particulars">{t('Description / tax head', 'বিবরণ / কর খাত')}</th>
            {showExternalSources && <th scope="col" data-column-key="recorded" className="text-right whitespace-nowrap">{t('Recorded amount', 'নথিভুক্ত পরিমাণ')}</th>}
            <th scope="col" data-column-key="debit" className="text-right whitespace-nowrap">{t('Debit (liability)', 'ডেবিট (দায়)')}</th>
            <th scope="col" data-column-key="credit" className="text-right whitespace-nowrap">{showExternalSources ? t('Verified credit', 'যাচাইকৃত ক্রেডিট') : t('Credit (payment)', 'ক্রেডিট (পরিশোধ)')}</th>
            <th scope="col" data-column-key="effect" className="text-right whitespace-nowrap">{t('Effect', 'প্রভাব')}</th>
            <th scope="col" data-column-key="balance" className="text-right whitespace-nowrap">{t('Balance after', 'পরবর্তী ব্যালেন্স')}</th>
            <th scope="col" data-column-key="actor">{t('Actor · source', 'কার্যকারী · উৎস')}</th>
            <th scope="col" data-column-key="taxEvent">{t('Tax event', 'কর ঘটনা')}</th>
          </tr>
        </thead>
      }
      desktopBody={visible.map((e) => (
        <tr key={e.id}>
          <td data-column-key="date" className="whitespace-nowrap text-sm">{formatLedgerDateTime(e.occurredAt, language)}</td>
          <td data-column-key="event">
            <AppButton actionType="secondary" surface="ghost" size="small" aria-label={t(`Details for ${e.title}`, `বিস্তারিত: ${e.title}`)} onClick={() => onSelectEvent(e)} className="!justify-start !text-left !px-0 !py-0 !normal-case">
              <span className="block text-left">
                <span className="font-normal text-citizen-primary underline-offset-2 hover:underline block">{e.title}</span>
                <span className="mt-0.5 block break-all text-sm font-normal text-citizen-muted">{e.code.replaceAll('_', ' ')}</span>
                <span className="mt-0.5 block break-all text-sm font-normal font-mono text-citizen-muted">{e.reference || '—'}</span>
              </span>
            </AppButton>
          </td>
          <td data-column-key="year">
            <span>{e.assessmentYear}</span>
            <span className="block text-sm text-citizen-muted">{e.component}</span>
            {!showExternalSources && e.dhara && <LedgerSectionCell section={e.dhara} language={language} />}
          </td>
          {showExternalSources && (
            <td data-column-key="dhara">
              {e.dhara ? <LedgerSectionCell section={e.dhara} language={language} /> : <span className="text-sm text-citizen-muted">{t('Not supplied', 'উৎসে নেই')}</span>}
            </td>
          )}
          <td data-column-key="particulars">
            <span>{e.title}</span>
            <span className="block text-sm text-citizen-muted">{e.component}</span>
          </td>
          {showExternalSources && (
            <td data-column-key="recorded" className="whitespace-nowrap text-right font-mono tabular-nums">
              {e.creditEvidenceStatus === 'OFFICIAL_POSTING' || e.amountMinor === null ? '—' : formatMinorBdt(e.amountMinor, language)}
            </td>
          )}
          <td data-column-key="debit" className="whitespace-nowrap text-right font-mono tabular-nums">
            {e.effectMinor !== null && e.effectMinor > 0 ? formatMinorBdt(e.effectMinor, language) : '—'}
          </td>
          <td data-column-key="credit" className="whitespace-nowrap text-right font-mono tabular-nums">
            {e.effectMinor !== null && e.effectMinor < 0 ? formatMinorBdt(-e.effectMinor, language) : '—'}
          </td>
          <td data-column-key="effect" className="whitespace-nowrap text-right font-mono tabular-nums">
            {e.effectMinor === null ? '—' : `${e.effectMinor > 0 ? '+' : '−'}${formatMinorBdt(Math.abs(e.effectMinor), language)}`}
          </td>
          <td data-column-key="balance" className="whitespace-nowrap text-right font-mono font-normal tabular-nums">
            {canShowBalance && e.balanceAfterMinor !== null ? formatMinorBdt(e.balanceAfterMinor, language) : '—'}
          </td>
          <td data-column-key="actor">
            <span>{e.actor}</span>
            <span className="block text-sm text-citizen-muted">{e.source}</span>
          </td>
          <td data-column-key="taxEvent" className="break-all font-mono text-sm">{e.taxEventId || e.id}</td>
        </tr>
      ))}
      mobileCards={visible.map((e) => (
        <li key={e.id} className="taxpay-mobile-table-card rounded-xl border border-citizen-border bg-citizen-surface p-3.5 text-sm space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <span className="block text-base font-normal text-citizen-text break-words">{e.title}</span>
              <span className="block text-citizen-muted">{formatLedgerDateTime(e.occurredAt, language)} · {e.assessmentYear} · {e.component}</span>
              <span className="block break-all font-mono text-sm text-citizen-muted">{e.reference || e.taxEventId || e.id}</span>
            </div>
            <AppButton actionType="secondary" surface="outlined" size="small" endIcon={<ArrowRight size={14} />} aria-label={t(`Details for ${e.title}`, `বিস্তারিত: ${e.title}`)} onClick={() => onSelectEvent(e)}>
              {t('Details', 'বিস্তারিত')}
            </AppButton>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-citizen-border pt-2">
            <div className="min-w-0"><span className="block text-citizen-muted">{e.creditEvidenceStatus === 'OFFICIAL_POSTING' ? t('Verified credit', 'যাচাইকৃত ক্রেডিট') : t('Recorded amount', 'নথিভুক্ত পরিমাণ')}</span><span className="tabular-nums font-normal text-citizen-text">{e.amountMinor === null ? t('Not recorded', 'নথিভুক্ত নয়') : formatMinorBdt(e.amountMinor, language)}</span></div>
            <div className="min-w-0"><span className="block text-citizen-muted">{t('Effect on balance', 'ব্যালেন্সের প্রভাব')}</span><span className="tabular-nums font-normal text-citizen-text">{e.effectMinor === null ? t('Not verified', 'যাচাই হয়নি') : `${e.effectMinor > 0 ? '+' : '−'}${formatMinorBdt(Math.abs(e.effectMinor), language)}`}</span></div>
            <div className="min-w-0"><span className="block text-citizen-muted">{showRecordedScenarioBalance ? t('Calculated balance after', 'হিসাবকৃত পরবর্তী ব্যালেন্স') : t('Balance after', 'পরবর্তী ব্যালেন্স')}</span><span className="tabular-nums font-normal text-citizen-text">{canShowBalance && e.balanceAfterMinor !== null ? formatMinorBdt(e.balanceAfterMinor, language) : t('Not verified', 'যাচাই হয়নি')}</span></div>
            <div className="min-w-0"><span className="block text-citizen-muted">{t('Recorded status', 'নথিভুক্ত অবস্থা')}</span><span className="font-normal text-citizen-text">{e.status || t('Not recorded', 'নথিভুক্ত নয়')}</span></div>
          </div>
          <p className="text-citizen-muted break-words">{t('Source', 'উৎস')}: {e.source}{showExternalSources && !e.dhara ? ` · ${t('Dhara', 'ধারা')}: ${t('Not supplied', 'উৎসে নেই')}` : ''}</p>
          {e.dhara && <div className="flex items-start gap-1 border-t border-citizen-border pt-2 text-citizen-muted"><span>{t('Dhara', 'ধারা')}:</span><LedgerSectionCell section={e.dhara} language={language} /></div>}
        </li>
      ))}
    />
  );
};
