import React from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronRight } from 'lucide-react';
import { AppCardButton } from '../../../design-system/buttons';
import type { TaxHeadItem } from '../../../types/tax';
import { formatSourceHeadSection } from '../../../shared/v11SourceHeads';

interface AllTaxFrequentShortcutsProps {
  heads: readonly TaxHeadItem[];
  onSelect: (head: TaxHeadItem) => void;
}

export const AllTaxFrequentShortcuts: React.FC<AllTaxFrequentShortcutsProps> = ({ heads, onSelect }) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';

  if (heads.length === 0) return null;

  return (
    <div data-testid="frequent-tax-heads" className="space-y-2 pb-1">
      <div className="text-sm font-semibold text-[#17345a] dark:text-slate-200">
        {isBn ? 'বেশি ব্যবহৃত করের খাত' : 'Frequently used tax payment heads'}
      </div>
      <div
        role="group"
        aria-label={isBn ? 'বেশি ব্যবহৃত করের খাত' : 'Frequently used tax payment heads'}
        className="flex flex-nowrap items-stretch gap-2 overflow-x-auto overflow-y-hidden overscroll-x-contain pb-1"
      >
        {heads.slice(0, 5).map((head) => (
          <AppCardButton
            key={head.id}
            data-testid={`frequent-head-btn-${head.id}`}
            onClick={() => onSelect(head)}
            className="shrink-0 inline-flex items-center justify-between gap-2 min-h-[44px] max-w-[235px] px-3 py-1.5 rounded-lg border border-[#cedded] dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-[#9ebbe0] hover:bg-[#f2f6fc] dark:hover:bg-slate-800 text-left text-sm font-semibold text-[#2c5ead] dark:text-blue-300 transition-colors"
            sx={{ minHeight: 44, px: 1.5, py: 0.75, borderRadius: '8px', border: '1px solid #cedded', alignItems: 'center', gap: 1, flexShrink: 0 }}
          >
            <span className="min-w-0 truncate">
              <span className="font-mono text-[#466487] dark:text-slate-400 mr-1">{formatSourceHeadSection(head.code)}</span>
              {isBn ? head.nameBn : head.nameEn}
            </span>
            <ChevronRight size={15} className="shrink-0" aria-hidden="true" />
          </AppCardButton>
        ))}
      </div>
    </div>
  );
};
