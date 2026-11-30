import React from 'react';
import { TaxHeadLawInfo } from '../../../components/payments/TaxHeadLawInfo';
import type { TaxHeadItem } from '../../../types/tax';

interface TaxHeadLawTooltipProps {
  head: TaxHeadItem;
  isBn: boolean;
}

export const TaxHeadLawTooltip: React.FC<TaxHeadLawTooltipProps> = ({ head, isBn }) => {
  const numericHeadId = Number(head.id);
  const headName = isBn ? head.nameBn : head.nameEn;

  return (
    <span className="inline-flex items-center" data-testid={`head-law-tooltip-${head.id}`}>
      <TaxHeadLawInfo
        language={isBn ? 'bn' : 'en'}
        headId={Number.isFinite(numericHeadId) ? numericHeadId : -1}
        sourceCode={head.code}
        headName={headName}
      />
    </span>
  );
};
