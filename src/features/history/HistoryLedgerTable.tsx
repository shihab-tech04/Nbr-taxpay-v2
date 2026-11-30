import React from 'react';
import { ArrowRight } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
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
  onSelectEvent: (event: TaxAccountEvent) => void;
}

const LedgerSectionCell: React.FC<{ section: string; language: Language }> = ({ section, language }) => (
  <span className="inline-flex max-w-full items-start gap-1">
    <span className="min-w-0 break-words">{section}</span>
    <TaxHeadLawInfo ledgerSection={section} language={language} />
  </span>
);

export const HistoryLedgerTable: React.FC<HistoryLedgerTableProps> = ({
  visible, totalCount, language, canShowBalance, showRecordedScenarioBalance, showExternalSources, onSelectEvent,
}) => {
  const bn = language === 'bn';
  const t = (en: string, b: string) => (bn ? b : en);

  if (visible.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <p role="status" className="taxpay-table-state p-6 text-sm text-slate-500 dark:text-slate-400">
          {totalCount === 0
            ? t('No recorded tax events found for this account.', 'এই অ্যাকাউন্টে কোনো নথিভুক্ত কর ঘটনা পাওয়া যায়নি।')
            : t('No recorded events match the selected filters.', 'নির্বাচিত ফিল্টারে কোনো ঘটনা পাওয়া যায়নি।')}
        </p>
      </div>
    );
  }

  return (
    <div className="taxpay-ledger-records rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      <p className="taxpay-register-scroll-note hidden md:block px-4 py-2 text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40" role="note">
        {t('Scroll the ledger for additional source columns; event, credit and balance stay visible.', 'উৎসের অতিরিক্ত কলাম দেখতে লেজারটি পাশে স্ক্রল করুন; ঘটনা, ক্রেডিট ও ব্যালেন্স দেখা যাবে।')}
      </p>
      <div role="region" aria-label={t('Scrollable tax event ledger', 'স্ক্রলযোগ্য কর ঘটনার লেজার')} tabIndex={0} className="overflow-x-auto focus:outline-none">
        <table data-testid="event-ledger-table" aria-label={t('Tax event ledger', 'কর ঘটনার লেজার')} className="taxpay-ledger-table hidden w-full min-w-[1040px] text-left text-xs md:table">
          <thead className="bg-slate-50 dark:bg-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
            <tr>
              <th scope="col" data-column-key="date" className="p-3 whitespace-nowrap">{t('Date / time', 'তারিখ / সময়')}</th>
              <th scope="col" data-column-key="event" className="p-3">{t('Event', 'ঘটনা')}</th>
              <th scope="col" data-column-key="year" className="p-3">{t('Year · component', 'বর্ষ · খাত')}</th>
              {showExternalSources && <th scope="col" data-column-key="dhara" className="p-3">{t('Dhara / section', 'ধারা')}</th>}
              <th scope="col" data-column-key="particulars" className="p-3">{t('Description / tax head', 'বিবরণ / কর খাত')}</th>
              {showExternalSources && <th scope="col" data-column-key="recorded" className="p-3 text-right whitespace-nowrap">{t('Recorded amount', 'নথিভুক্ত পরিমাণ')}</th>}
              <th scope="col" data-column-key="debit" className="p-3 text-right whitespace-nowrap">{t('Debit (liability)', 'ডেবিট (দায়)')}</th>
              <th scope="col" data-column-key="credit" className="p-3 text-right whitespace-nowrap">{showExternalSources ? t('Verified credit', 'যাচাইকৃত ক্রেডিট') : t('Credit (payment)', 'ক্রেডিট (পরিশোধ)')}</th>
              <th scope="col" data-column-key="effect" className="p-3 text-right whitespace-nowrap">{t('Effect', 'প্রভাব')}</th>
              <th scope="col" data-column-key="balance" className="p-3 text-right whitespace-nowrap">{t('Balance after', 'পরবর্তী ব্যালেন্স')}</th>
              <th scope="col" data-column-key="actor" className="p-3">{t('Actor · source', 'কার্যকারী · উৎস')}</th>
              <th scope="col" data-column-key="taxEvent" className="p-3">{t('Tax event', 'কর ঘটনা')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {visible.map((e) => (
              <tr key={e.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                <td data-column-key="date" className="p-3 whitespace-nowrap">{formatLedgerDateTime(e.occurredAt, language)}</td>
                <td data-column-key="event" className="p-3">
                  <AppButton actionType="secondary" surface="ghost" size="small" aria-label={t(`Details for ${e.title}`, `বিস্তারিত: ${e.title}`)} onClick={() => onSelectEvent(e)} className="!justify-start !text-left !px-0 !py-0 !normal-case">
                    <span className="block text-left">
                      <span className="font-semibold text-teal-800 dark:text-teal-300 underline-offset-2 hover:underline block">{e.title}</span>
                      <span className="mt-0.5 block break-all text-[11px] font-normal text-slate-500">{e.code.replaceAll('_', ' ')}</span>
                      <span className="mt-0.5 block break-all text-[11px] font-normal font-mono text-slate-500">{e.reference || '—'}</span>
                    </span>
                  </AppButton>
                </td>
                <td data-column-key="year" className="p-3">
                  <span>{e.assessmentYear}</span>
                  <span className="block text-slate-500">{e.component}</span>
                  {!showExternalSources && e.dhara && <LedgerSectionCell section={e.dhara} language={language} />}
                </td>
                {showExternalSources && (
                  <td data-column-key="dhara" className="p-3">
                    {e.dhara ? <LedgerSectionCell section={e.dhara} language={language} /> : <span className="text-slate-500">{t('Not supplied', 'উৎসে নেই')}</span>}
                  </td>
                )}
                <td data-column-key="particulars" className="p-3">
                  <span>{e.title}</span>
                  <span className="block text-slate-500">{e.component}</span>
                </td>
                {showExternalSources && (
                  <td data-column-key="recorded" className="p-3 whitespace-nowrap text-right tabular-nums">
                    {e.creditEvidenceStatus === 'OFFICIAL_POSTING' || e.amountMinor === null ? '—' : formatMinorBdt(e.amountMinor, language)}
                  </td>
                )}
                <td data-column-key="debit" className="p-3 whitespace-nowrap text-right tabular-nums">
                  {e.effectMinor !== null && e.effectMinor > 0 ? formatMinorBdt(e.effectMinor, language) : '—'}
                </td>
                <td data-column-key="credit" className="p-3 whitespace-nowrap text-right tabular-nums">
                  {e.effectMinor !== null && e.effectMinor < 0 ? formatMinorBdt(-e.effectMinor, language) : '—'}
                </td>
                <td data-column-key="effect" className="p-3 whitespace-nowrap text-right tabular-nums">
                  {e.effectMinor === null ? '—' : `${e.effectMinor > 0 ? '+' : '−'}${formatMinorBdt(Math.abs(e.effectMinor), language)}`}
                </td>
                <td data-column-key="balance" className="p-3 whitespace-nowrap text-right font-semibold tabular-nums">
                  {canShowBalance && e.balanceAfterMinor !== null ? formatMinorBdt(e.balanceAfterMinor, language) : '—'}
                </td>
                <td data-column-key="actor" className="p-3">
                  <span>{e.actor}</span>
                  <span className="block text-slate-500">{e.source}</span>
                </td>
                <td data-column-key="taxEvent" className="p-3 break-all font-mono">{e.taxEventId || e.id}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="taxpay-mobile-table-cards grid gap-2.5 p-3 md:hidden" aria-label={t('Tax event ledger', 'কর ঘটনার লেজার')}>
        {visible.map((e) => (
          <li key={e.id} className="taxpay-mobile-table-card rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 text-xs space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <strong className="block text-sm text-slate-900 dark:text-white break-words">{e.title}</strong>
                <span className="block text-slate-500">{formatLedgerDateTime(e.occurredAt, language)} · {e.assessmentYear} · {e.component}</span>
                <span className="block break-all font-mono text-[11px] text-slate-500">{e.reference || e.taxEventId || e.id}</span>
              </div>
              <AppButton actionType="secondary" surface="outlined" size="small" endIcon={<ArrowRight size={14} />} aria-label={t(`Details for ${e.title}`, `বিস্তারিত: ${e.title}`)} onClick={() => onSelectEvent(e)}>
                {t('Details', 'বিস্তারিত')}
              </AppButton>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-slate-200 dark:border-slate-800 pt-2">
              <div className="min-w-0"><span className="block text-slate-500">{e.creditEvidenceStatus === 'OFFICIAL_POSTING' ? t('Verified credit', 'যাচাইকৃত ক্রেডিট') : t('Recorded amount', 'নথিভুক্ত পরিমাণ')}</span><strong className="tabular-nums">{e.amountMinor === null ? t('Not recorded', 'নথিভুক্ত নয়') : formatMinorBdt(e.amountMinor, language)}</strong></div>
              <div className="min-w-0"><span className="block text-slate-500">{t('Effect on balance', 'ব্যালেন্সের প্রভাব')}</span><strong className="tabular-nums">{e.effectMinor === null ? t('Not verified', 'যাচাই হয়নি') : `${e.effectMinor > 0 ? '+' : '−'}${formatMinorBdt(Math.abs(e.effectMinor), language)}`}</strong></div>
              <div className="min-w-0"><span className="block text-slate-500">{showRecordedScenarioBalance ? t('Calculated balance after', 'হিসাবকৃত পরবর্তী ব্যালেন্স') : t('Balance after', 'পরবর্তী ব্যালেন্স')}</span><strong className="tabular-nums">{canShowBalance && e.balanceAfterMinor !== null ? formatMinorBdt(e.balanceAfterMinor, language) : t('Not verified', 'যাচাই হয়নি')}</strong></div>
              <div className="min-w-0"><span className="block text-slate-500">{t('Recorded status', 'নথিভুক্ত অবস্থা')}</span><strong>{e.status || t('Not recorded', 'নথিভুক্ত নয়')}</strong></div>
            </div>
            <p className="text-slate-500 break-words">{t('Source', 'উৎস')}: {e.source}{showExternalSources && !e.dhara ? ` · ${t('Dhara', 'ধারা')}: ${t('Not supplied', 'উৎসে নেই')}` : ''}</p>
            {e.dhara && <div className="flex items-start gap-1 border-t border-slate-200 dark:border-slate-800 pt-2 text-slate-600 dark:text-slate-300"><span>{t('Dhara', 'ধারা')}:</span><LedgerSectionCell section={e.dhara} language={language} /></div>}
          </li>
        ))}
      </ul>
    </div>
  );
};
