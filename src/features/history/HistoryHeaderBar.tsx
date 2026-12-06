import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, BookOpen, FileText } from 'lucide-react';
import { ContextualGuideLink } from '../../components/ContextualGuideLink';
import { AppButton } from '../../design-system/buttons';
import { AppPageHeader } from '../../design-system/layout';

interface HistoryHeaderBarProps {
  isStandaloneLedger: boolean;
  isBn: boolean;
  guideName?: 'receipts' | 'unsolicited-reports';
  onViewActivity: () => void;
}

export const HistoryHeaderBar: React.FC<HistoryHeaderBarProps> = ({
  isStandaloneLedger,
  isBn,
  guideName = 'receipts',
  onViewActivity,
}) => {
  const { t } = useTranslation();

  return (
    <AppPageHeader
      icon={isStandaloneLedger ? <BookOpen size={28} /> : <FileText size={28} />}
      title={isStandaloneLedger ? (isBn ? 'কর লেজার' : 'Tax Ledger') : t('history')}
      subtitle={
        isStandaloneLedger
          ? isBn
            ? 'করবর্ষভিত্তিক কর হিসাব লেজার, নথিভুক্ত পেমেন্ট ও আর্থিক পোস্টিং।'
            : 'Assessment-year tax account ledger, recorded payments, and financial postings.'
          : isBn
            ? 'ইউআই পর্যালোচনার জন্য নমুনা পেমেন্ট ও সমন্বিত কার্যকলাপ রেকর্ড।'
            : 'Sample payment, recipient, and unified chronological activity register.'
      }
      actions={
        isStandaloneLedger ? (
          <>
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
          </>
        ) : (
          <ContextualGuideLink guide={guideName} />
        )
      }
    />
  );
};
