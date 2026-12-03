import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight, BookMarked, HelpCircle, RotateCcw } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppStateView } from '../../design-system/feedback';
import { AppSearchField, AppSelectField } from '../../design-system/forms';
import {
  FAQ_CATEGORY_LABELS,
  filterFaqItems,
  filterGlossaryTerms,
  pickText,
  type FaqCategoryId,
} from '../../shared/publicContent';
import { PublicGuidanceNav } from './components/PublicGuidanceNav';
import { SupportFaqList } from './components/SupportFaqList';

export const PublicFaqGlossaryView: React.FC = () => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<FaqCategoryId>('all');
  const [viewMode, setViewMode] = useState<'all' | 'faq' | 'glossary'>('all');

  const filteredFaqs = useMemo(() => filterFaqItems(query, category), [category, query]);
  const filteredGlossary = useMemo(() => filterGlossaryTerms(query, category), [category, query]);

  const handleReset = () => {
    setQuery('');
    setCategory('all');
    setViewMode('all');
  };

  const showFaq = viewMode === 'all' || viewMode === 'faq';
  const showGlossary = viewMode === 'all' || viewMode === 'glossary';
  const nothingVisible =
    (showFaq ? filteredFaqs.length : 0) + (showGlossary ? filteredGlossary.length : 0) === 0;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 py-8 px-4 sm:px-6 lg:px-10">
      <div className="max-w-6xl mx-auto space-y-6">
        <PublicGuidanceNav activeSection="faq" />

        <header className="space-y-1.5 border-b border-slate-200 dark:border-slate-800 pb-4">
          <h1 className="taxpay-type-h1 font-bold flex items-center gap-2">
            <HelpCircle className="text-[#2c5ead] dark:text-blue-400 shrink-0" size={26} />
            <span>{isBn ? 'সচরাচর প্রশ্নোত্তর ও কর পরিভাষা শব্দকোষ' : 'FAQ & Plain-Language Payment Glossary'}</span>
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {isBn
              ? 'টিআইএন, কর বর্ষ, কর খাত, চালান, ওটিসি, দাতা, প্রাপক ও সমন্বয় সংক্রান্ত সহজ ব্যাখ্যা ও প্রশ্নোত্তর খুঁজুন।'
              : 'Search categorized answers and plain-language definitions for TIN, AY, payment heads, challan, OTC, Pay Now, payer, recipient, and reconciliation.'}
          </p>
        </header>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_240px] gap-4 items-end">
            <AppSearchField
              publicCapability="public_help_question"
              label={isBn ? 'প্রশ্ন বা পরিভাষা খুঁজুন' : 'Search FAQ & Glossary'}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onClear={() => setQuery('')}
              placeholder={isBn ? 'যেমন: TIN, AY, OTC, Challan, Pay Now...' : 'e.g., TIN, AY, Challan, OTC, Pay Now, Reconciliation...'}
              clearAriaLabel={isBn ? 'অনুসন্ধান মুছুন' : 'Clear search'}
            />
            <AppSelectField
              publicCapability="public_help_question"
              label={isBn ? 'বিষয় শ্রেণি' : 'Topic Category'}
              value={category}
              onChange={(e) => setCategory(e.target.value as FaqCategoryId)}
              options={FAQ_CATEGORY_LABELS.map((c) => ({ value: c.id, label: pickText(c.label, isBn) }))}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {([
              ['all', isBn ? 'সব দেখুন' : 'All (FAQ & Glossary)'],
              ['faq', isBn ? `প্রশ্নোত্তর (${filteredFaqs.length})` : `FAQs (${filteredFaqs.length})`],
              ['glossary', isBn ? `শব্দকোষ (${filteredGlossary.length})` : `Glossary (${filteredGlossary.length})`],
            ] as const).map(([key, label]) =>
              viewMode === key ? (
                <AppButton key={key} actionType="primary" size="small" onClick={() => setViewMode(key)}>
                  {label}
                </AppButton>
              ) : (
                <AppButton key={key} actionType="secondary" surface="soft" size="small" onClick={() => setViewMode(key)}>
                  {label}
                </AppButton>
              )
            )}
          </div>
        </div>

        {nothingVisible ? (
          <AppStateView
            variant="empty"
            title={isBn ? 'কোনো প্রশ্ন বা পরিভাষা পাওয়া যায়নি' : 'No matching FAQ or glossary terms'}
            description={
              isBn
                ? 'অনুসন্ধান শব্দ পরিবর্তন করুন বা সম্পূর্ণ তালিকা দেখতে রিসেট করুন।'
                : 'No entries matched your filter. Reset to restore all FAQ answers and glossary definitions.'
            }
            action={
              <AppButton actionType="primary" size="small" startIcon={<RotateCcw size={14} />} onClick={handleReset} data-testid="faq-reset-btn">
                {isBn ? 'সব রিসেট করুন' : 'Reset Filters'}
              </AppButton>
            }
          />
        ) : (
          <div className="space-y-6">
            {showFaq && filteredFaqs.length > 0 && (
              <SupportFaqList items={filteredFaqs} hideControls onResetExternal={handleReset} />
            )}

            {showGlossary && filteredGlossary.length > 0 && (
              <section
                data-testid="public-glossary-section"
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-center gap-2">
                  <BookMarked size={18} className="text-[#2c5ead] dark:text-blue-400" />
                  <h2 className="taxpay-type-h2 font-bold">
                    {isBn ? 'সহজ ভাষায় পরিভাষা শব্দকোষ' : 'Plain-Language Terminology Glossary'}
                  </h2>
                </div>
                <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredGlossary.map((entry) => (
                    <div
                      key={entry.id}
                      data-testid={`glossary-term-${entry.id}`}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 space-y-2"
                    >
                      <dt className="text-sm font-bold text-slate-900 dark:text-white flex items-baseline justify-between gap-2">
                        <span className="break-words">{pickText(entry.term, isBn)}</span>
                        {entry.abbr && (
                          <span className="font-mono text-sm text-[#2c5ead] dark:text-blue-300 shrink-0">{entry.abbr}</span>
                        )}
                      </dt>
                      <dd className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed break-words">
                        {pickText(entry.definition, isBn)}
                      </dd>
                      {entry.exampleNote && (
                        <p className="text-sm text-slate-500 dark:text-slate-400 break-words">
                          {pickText(entry.exampleNote, isBn)}
                        </p>
                      )}
                      {entry.relatedPath && (
                        <AppButton to={entry.relatedPath} actionType="secondary" surface="ghost" size="small" endIcon={<ArrowUpRight size={13} />}>
                          {isBn ? 'সংশ্লিষ্ট সেবা খুলুন' : 'Open related page'}
                        </AppButton>
                      )}
                    </div>
                  ))}
                </dl>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
