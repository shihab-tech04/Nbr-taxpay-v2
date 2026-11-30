import React from 'react';
import { ArrowRight } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { getRecordedLedgerLawReference } from '../../shared/ledgerLawReferences';
import { TaxHeadLawInfo } from '../../components/payments/TaxHeadLawInfo';
import type { Language } from '../../types/tax';
import { formatMinorBdt, type TaxAccountEvent } from './historyLedgerTypes';

interface FinancialLedgerTableProps {
  visible: readonly TaxAccountEvent[];
  language: Language;
  canShowBalance: boolean;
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

const VerifiedSectionNote: React.FC<{ dhara?: string; language: Language }> = ({ dhara, language }) => {
  const bn = language === 'bn';
  if (!dhara) return <span className="block text-sm text-slate-500">{bn ? 'উৎসে নেই' : 'Not supplied'}</span>;
  const verified = getRecordedLedgerLawReference(dhara, language);
  return (
    <span className="mt-0.5 inline-flex max-w-full items-center gap-1 text-sm text-slate-600 dark:text-slate-300">
      <span className="break-words">{dhara}</span>
      {verified && <TaxHeadLawInfo ledgerSection={dhara} language={language} />}
    </span>
  );
};

export const FinancialLedgerTable: React.FC<FinancialLedgerTableProps> = ({
  visible,
  language,
  canShowBalance,
  onSelectEvent,
}) => {
  const bn = language === 'bn';
  const t = (en: string, b: string) => (bn ? b : en);
  const unavailable = t('Not available', 'পাওয়া যায়নি');

  if (visible.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <p role="status" className="taxpay-table-state p-6 text-sm text-slate-500 dark:text-slate-400">
          {t(
            'No confirmed financial postings match the selected filters. Recorded payment activity remains available in Payment lifecycle.',
            'নির্বাচিত ফিল্টারে কোনো নিশ্চিত আর্থিক পোস্টিং পাওয়া যায়নি। নথিভুক্ত পেমেন্ট কার্যক্রম পেমেন্টের ধাপ ফিল্টারে পাওয়া যাবে।'
          )}
        </p>
      </div>
    );
  }

  return (
    <div className="taxpay-ledger-records rounded-t-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      <div className="overflow-x-auto">
        <table
          data-testid="financial-ledger-table"
          aria-label={t('Tax financial ledger', 'কর আর্থিক লেজার')}
          className="hidden w-full text-left text-sm md:table"
        >
          <thead className="bg-slate-50 dark:bg-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700">
            <tr>
              <th scope="col" data-column-key="date" className="p-3 whitespace-nowrap">{t('Date / time', 'তারিখ / সময়')}</th>
              <th scope="col" data-column-key="year" className="p-3 whitespace-nowrap">{t('Assessment year', 'করবর্ষ')}</th>
              <th scope="col" data-column-key="taxType" className="p-3 whitespace-nowrap">{t('Tax type', 'করের ধরন')}</th>
              <th scope="col" data-column-key="head" className="p-3">{t('Tax head / section', 'কর খাত / ধারা')}</th>
              <th scope="col" data-column-key="debit" className="p-3 text-right whitespace-nowrap">{t('Debit (৳)', 'ডেবিট (৳)')}</th>
              <th scope="col" data-column-key="credit" className="p-3 text-right whitespace-nowrap">{t('Credit (৳)', 'ক্রেডিট (৳)')}</th>
              <th scope="col" data-column-key="balance" className="p-3 text-right whitespace-nowrap">{t('Running balance (৳)', 'চলমান ব্যালেন্স (৳)')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {visible.map((e) => {
              const dt = formatTwoLineDate(e.occurredAt, language);
              return (
                <tr key={e.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                  <td data-column-key="date" className="p-3 whitespace-nowrap align-top">
                    <span className="block font-medium text-slate-900 dark:text-white">{dt.date}</span>
                    {dt.time && <span className="block text-sm text-slate-500">{dt.time}</span>}
                  </td>
                  <td data-column-key="year" className="p-3 whitespace-nowrap align-top font-mono text-sm">{e.assessmentYear}</td>
                  <td data-column-key="taxType" className="p-3 whitespace-nowrap align-top text-slate-700 dark:text-slate-200">
                    {e.taxType || unavailable}
                  </td>
                  <td data-column-key="head" className="p-3 align-top min-w-[200px] max-w-[360px]">
                    <AppButton
                      actionType="secondary"
                      surface="ghost"
                      size="small"
                      aria-label={t(`Details for ${e.title}`, `বিস্তারিত: ${e.title}`)}
                      onClick={() => onSelectEvent(e)}
                      className="!justify-start !text-left !px-0 !py-0 !normal-case !whitespace-normal !h-auto !min-w-0 !max-w-full"
                    >
                      <span className="text-sm font-semibold text-teal-800 dark:text-teal-300 underline-offset-2 hover:underline text-left break-words">
                        {e.component}
                      </span>
                    </AppButton>
                    <VerifiedSectionNote dhara={e.dhara} language={language} />
                  </td>
                  <td data-column-key="debit" className="p-3 whitespace-nowrap text-right tabular-nums">
                    {e.effectMinor !== null && e.effectMinor > 0 ? formatMinorBdt(e.effectMinor, language) : '—'}
                  </td>
                  <td data-column-key="credit" className="p-3 whitespace-nowrap text-right tabular-nums">
                    {e.effectMinor !== null && e.effectMinor < 0 ? formatMinorBdt(-e.effectMinor, language) : '—'}
                  </td>
                  <td data-column-key="balance" className="p-3 whitespace-nowrap text-right font-semibold tabular-nums">
                    {canShowBalance && e.balanceAfterMinor !== null ? formatMinorBdt(e.balanceAfterMinor, language) : unavailable}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ul data-testid="financial-ledger-mobile-cards" className="taxpay-mobile-table-cards grid gap-2.5 p-3 md:hidden" aria-label={t('Tax financial ledger', 'কর আর্থিক লেজার')}>
        {visible.map((e) => {
          const dt = formatTwoLineDate(e.occurredAt, language);
          return (
            <li key={e.id} className="taxpay-mobile-table-card rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 text-sm space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <strong className="block text-slate-900 dark:text-white break-words">{e.component}</strong>
                  <span className="block text-sm text-slate-500">{dt.date} {dt.time} · {e.assessmentYear} · {e.taxType || unavailable}</span>
                  <VerifiedSectionNote dhara={e.dhara} language={language} />
                </div>
                <AppButton actionType="secondary" surface="outlined" size="small" endIcon={<ArrowRight size={14} />} onClick={() => onSelectEvent(e)}>
                  {t('Details', 'বিস্তারিত')}
                </AppButton>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 border-t border-slate-200 dark:border-slate-800 pt-2 text-sm">
                <div className="min-w-0"><span className="block text-slate-500">{t('Debit (৳)', 'ডেবিট (৳)')}</span><strong className="tabular-nums break-words">{e.effectMinor !== null && e.effectMinor > 0 ? formatMinorBdt(e.effectMinor, language) : '—'}</strong></div>
                <div className="min-w-0"><span className="block text-slate-500">{t('Credit (৳)', 'ক্রেডিট (৳)')}</span><strong className="tabular-nums break-words">{e.effectMinor !== null && e.effectMinor < 0 ? formatMinorBdt(-e.effectMinor, language) : '—'}</strong></div>
                <div className="min-w-0"><span className="block text-slate-500">{t('Running balance (৳)', 'চলমান ব্যালেন্স (৳)')}</span><strong className="tabular-nums break-words">{canShowBalance && e.balanceAfterMinor !== null ? formatMinorBdt(e.balanceAfterMinor, language) : unavailable}</strong></div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
