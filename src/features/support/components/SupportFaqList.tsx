import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { AppStateView } from '../../../design-system/feedback';
import { AppSearchField, AppSelectField } from '../../../design-system/forms';
import {
  FAQ_CATEGORY_LABELS,
  filterFaqItems,
  pickText,
  type FaqCategoryId,
  type FaqRecord,
} from '../../../shared/publicContent';

interface SupportFaqListProps {
  items?: readonly FaqRecord[];
  hideControls?: boolean;
  onResetExternal?: () => void;
}

export const SupportFaqList: React.FC<SupportFaqListProps> = ({
  items,
  hideControls = false,
  onResetExternal,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<FaqCategoryId>('all');
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});

  const visibleItems = useMemo(
    () => items ?? filterFaqItems(query, category),
    [category, items, query]
  );

  const toggleItem = (id: string) => {
    setOpenIds((prev) => ({ ...prev, [id]: !(prev[id] ?? true) }));
  };

  const handleReset = () => {
    if (onResetExternal) {
      onResetExternal();
    } else {
      setQuery('');
      setCategory('all');
    }
  };

  return (
    <div
      data-testid="support-faq-list"
      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">{t('faqTitle')}</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isBn
              ? 'সহজ বাংলা ও ইংরেজিতে সাধারণ প্রশ্নোত্তর এবং সংশ্লিষ্ট সেবার লিংক।'
              : 'Plain-language bilingual answers linked directly to active citizen workflows.'}
          </p>
        </div>
        {!hideControls && (
          <AppButton to="/faq" actionType="secondary" surface="outlined" size="small" endIcon={<ArrowUpRight size={14} />}>
            {isBn ? 'শব্দকোষ ও পূর্ণ প্রশ্নোত্তর' : 'Full FAQ & Glossary'}
          </AppButton>
        )}
      </div>

      {!hideControls && (
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_220px] gap-3">
          <AppSearchField
            publicCapability="public_help_question"
            label={isBn ? 'প্রশ্ন খুঁজুন' : 'Search FAQs'}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onClear={() => setQuery('')}
            placeholder={isBn ? 'যেমন: চালান, ওটিসি, সনদ...' : 'e.g., 0111, OTC, certificate...'}
            clearAriaLabel={isBn ? 'মুছুন' : 'Clear search'}
          />
          <AppSelectField
            publicCapability="public_help_question"
            label={isBn ? 'বিষয়' : 'Topic'}
            value={category}
            onChange={(e) => setCategory(e.target.value as FaqCategoryId)}
            options={FAQ_CATEGORY_LABELS.map((c) => ({ value: c.id, label: pickText(c.label, isBn) }))}
          />
        </div>
      )}

      {visibleItems.length === 0 ? (
        <AppStateView
          variant="empty"
          title={isBn ? 'কোনো প্রশ্ন পাওয়া যায়নি' : 'No matching FAQ entries'}
          description={
            isBn
              ? 'অন্য কোনো শব্দ লিখে খুঁজুন অথবা ফিল্টার রিসেট করুন।'
              : 'Try another term or reset filters to see all frequently asked questions.'
          }
          action={
            <AppButton actionType="primary" size="small" startIcon={<RotateCcw size={14} />} onClick={handleReset}>
              {isBn ? 'রিসেট করুন' : 'Reset'}
            </AppButton>
          }
        />
      ) : (
        <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
          {visibleItems.map((faq) => {
            const expanded = openIds[faq.id] ?? true;
            const panelId = `faq-panel-${faq.id}`;
            return (
              <div key={faq.id} data-testid={`faq-item-${faq.id}`} className="p-4 space-y-2">
                <AppButton
                  actionType="secondary"
                  surface="ghost"
                  size="small"
                  fullWidth
                  aria-expanded={expanded}
                  aria-controls={panelId}
                  onClick={() => toggleItem(faq.id)}
                  endIcon={expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  sx={{ justifyContent: 'space-between', textAlign: 'left', px: 0.5, fontWeight: 700 }}
                >
                  <span className="break-words text-slate-900 dark:text-white">{pickText(faq.question, isBn)}</span>
                </AppButton>
                {expanded && (
                  <div id={panelId} className="space-y-2 pl-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    <p className="break-words">{pickText(faq.answer, isBn)}</p>
                    {faq.relatedPath && faq.relatedLabel && (
                      <AppButton
                        to={faq.relatedPath}
                        actionType="secondary"
                        surface="soft"
                        size="small"
                        endIcon={<ArrowUpRight size={13} />}
                      >
                        {pickText(faq.relatedLabel, isBn)}
                      </AppButton>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
