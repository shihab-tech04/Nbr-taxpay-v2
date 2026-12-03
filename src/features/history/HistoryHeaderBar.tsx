import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, BookOpen, FileText } from 'lucide-react';
import { ContextualGuideLink } from '../../components/ContextualGuideLink';
import { AppButton } from '../../design-system/buttons';
import { AppSearchField } from '../../design-system/forms';

interface HistoryHeaderBarProps {
  isStandaloneLedger: boolean;
  isBn: boolean;
  search: string;
  onSearchChange: (value: string) => void;
  onViewActivity: () => void;
}

export const HistoryHeaderBar: React.FC<HistoryHeaderBarProps> = ({
  isStandaloneLedger,
  isBn,
  search,
  onSearchChange,
  onViewActivity,
}) => {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
      <div>
        <h1 className="taxpay-type-h1 font-bold flex items-center gap-2">
          {isStandaloneLedger ? (
            <BookOpen className="text-taxpay-primary" size={28} />
          ) : (
            <FileText className="text-taxpay-primary" size={28} />
          )}
          {isStandaloneLedger ? (isBn ? 'কর লেজার' : 'Tax Ledger') : t('history')}
        </h1>
        <p className="text-sm text-slate-500">
          {isStandaloneLedger
            ? isBn
              ? 'করবর্ষভিত্তিক কর হিসাব লেজার, নথিভুক্ত পেমেন্ট ও আর্থিক পোস্টিং।'
              : 'Assessment-year tax account ledger, recorded payments, and financial postings.'
            : isBn
              ? 'ইউআই পর্যালোচনার জন্য নমুনা পেমেন্ট ও সমন্বিত কার্যকলাপ রেকর্ড।'
              : 'Sample payment, recipient, and unified chronological activity register.'}
        </p>
      </div>
      {isStandaloneLedger ? (
        <div className="flex flex-wrap items-center gap-2">
          <ContextualGuideLink guide="receipts" />
          <AppButton
            actionType="secondary"
            surface="outlined"
            size="small"
            endIcon={<ArrowRight size={14} />}
            onClick={onViewActivity}
          >
            {isBn ? 'লেনদেন দেখুন' : 'View Activity'}
          </AppButton>
        </div>
      ) : (
        <div className="w-full md:w-80">
          <AppSearchField
            label={t('searchHistoryLabel')}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            onClear={() => onSearchChange('')}
            placeholder={t('searchHistoryPlaceholder')}
            helperText={t('searchHistoryHelper')}
            clearAriaLabel={t('clearSearch')}
          />
        </div>
      )}
    </div>
  );
};
