import React from 'react';
import { useTranslation } from 'react-i18next';
import { AppButton } from '../../design-system/buttons';
import { AppPageHeader } from '../../design-system/layout';

interface HistoryHeaderBarProps {
  isStandaloneLedger: boolean;
  isBn: boolean;
  onExportLedger?: () => void;
  canExportLedger?: boolean;
}

/**
 * Exact V1 heading composition for Payments & activity and Tax ledger (A08-A11, A20-A22):
 * Plain V1 headings with no decorative heading icon and no unmatched guide/activity links.
 */
export const HistoryHeaderBar: React.FC<HistoryHeaderBarProps> = ({
  isStandaloneLedger,
  isBn,
  onExportLedger,
  canExportLedger = false,
}) => {
  const { t } = useTranslation();

  return (
    <AppPageHeader
      title={isStandaloneLedger ? (isBn ? 'কর লেজার' : 'Tax ledger') : t('history')}
      subtitle={
        isStandaloneLedger
          ? isBn
            ? 'নিশ্চিত আর্থিক পোস্টিং ও নথিভুক্ত পেমেন্টের কার্যক্রম দেখুন।'
            : 'Track confirmed financial postings and recorded payment activity.'
          : isBn
            ? 'লেনদেন ও কার্যক্রমের সংক্ষিপ্তসার'
            : 'Activity overview'
      }
      actions={
        isStandaloneLedger && onExportLedger ? (
          <AppButton
            actionType="secondary"
            surface="outlined"
            size="small"
            data-testid="ledger-heading-export-btn"
            disabled={!canExportLedger}
            onClick={onExportLedger}
          >
            {isBn ? 'লেজারের তথ্য রপ্তানি' : 'Export ledger data'}
          </AppButton>
        ) : undefined
      }
    />
  );
};
