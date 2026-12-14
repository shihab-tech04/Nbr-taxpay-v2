import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowUpRight, RotateCcw } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppStateView } from '../../design-system/feedback';
import { AppSearchField, AppSelectField } from '../../design-system/forms';
import { AppPageContainer, AppPageHeader } from '../../design-system/layout';
import {
  FAQ_CATEGORY_LABELS,
  filterGlossaryTerms,
  pickText,
  type FaqCategoryId,
} from '../../shared/publicContent';

export const PublicGlossaryView: React.FC = () => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const tr = (en: string, bn: string) => (isBn ? bn : en);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<FaqCategoryId>('all');

  const terms = useMemo(() => filterGlossaryTerms(query, category), [category, query]);

  return (
    <AppPageContainer data-testid="public-glossary-view">
      <AppPageHeader
        title={tr('Glossary', 'কর পরিভাষা শব্দকোষ')}
        subtitle={tr(
          'Plain-language definitions for TIN, assessment year, payment heads, challan, OTC, payer, recipient and reconciliation.',
          'টিআইএন, করবর্ষ, কর খাত, চালান, ওটিসি, পরিশোধকারী ও প্রাপক সংক্রান্ত সহজ ব্যাখ্যা।',
        )}
        actions={
          <AppButton to="/guides" actionType="secondary" surface="outlined" size="small" startIcon={<ArrowLeft size={16} />}>
            {tr('User guide', 'ব্যবহার নির্দেশিকা')}
          </AppButton>
        }
      />

      <div className="rounded-xl border border-citizen-border bg-citizen-surface p-4 grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_240px] gap-4 items-end">
        <AppSearchField
          publicCapability="public_help_question"
          label={tr('Search glossary', 'শব্দকোষে খুঁজুন')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onClear={() => setQuery('')}
          placeholder={tr('e.g., TIN, AY, Challan, OTC, Pay Now', 'যেমন: TIN, AY, Challan, OTC')}
          clearAriaLabel={tr('Clear search', 'অনুসন্ধান মুছুন')}
        />
        <AppSelectField
          publicCapability="public_help_question"
          label={tr('Category', 'শ্রেণি')}
          value={category}
          onChange={(e) => setCategory(e.target.value as FaqCategoryId)}
          options={FAQ_CATEGORY_LABELS.map((c) => ({ value: c.id, label: pickText(c.label, isBn) }))}
        />
      </div>

      {terms.length === 0 ? (
        <AppStateView
          variant="empty"
          title={tr('No matching glossary terms', 'কোনো পরিভাষা পাওয়া যায়নি')}
          description={tr('Try another keyword or reset filters.', 'অন্য শব্দ দিয়ে খুঁজুন অথবা ফিল্টার রিসেট করুন।')}
          action={
            <AppButton actionType="primary" size="small" startIcon={<RotateCcw size={14} />} onClick={() => { setQuery(''); setCategory('all'); }}>
              {tr('Reset filters', 'ফিল্টার রিসেট')}
            </AppButton>
          }
        />
      ) : (
        <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {terms.map((entry) => (
            <div key={entry.id} className="rounded-xl border border-citizen-border bg-citizen-surface p-4 space-y-2">
              <dt className="text-sm font-semibold text-citizen-text flex items-baseline justify-between gap-2">
                <span>{pickText(entry.term, isBn)}</span>
                {entry.abbr && <span className="font-mono text-sm text-citizen-primary shrink-0">{entry.abbr}</span>}
              </dt>
              <dd className="text-sm text-citizen-muted leading-relaxed">{pickText(entry.definition, isBn)}</dd>
              {entry.relatedPath && (
                <AppButton to={entry.relatedPath} actionType="secondary" surface="ghost" size="small" endIcon={<ArrowUpRight size={13} />}>
                  {tr('Open related page', 'সংশ্লিষ্ট পাতা খুলুন')}
                </AppButton>
              )}
            </div>
          ))}
        </dl>
      )}
    </AppPageContainer>
  );
};
