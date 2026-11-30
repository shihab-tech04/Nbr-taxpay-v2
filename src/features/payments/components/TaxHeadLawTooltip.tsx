import React, { useState } from 'react';
import { Info } from 'lucide-react';
import { AppIconButton } from '../../../design-system/buttons';
import type { TaxHeadItem } from '../../../types/tax';
import type { AllTaxCatalogueHead } from '../allTaxCatalogue';
import { V11_HEAD_SOURCE } from '../v11SourceHeads';

interface TaxHeadLawTooltipProps {
  head: TaxHeadItem;
  isBn: boolean;
}

export const TaxHeadLawTooltip: React.FC<TaxHeadLawTooltipProps> = ({ head, isBn }) => {
  const [open, setOpen] = useState(false);
  const catalogueHead = head as Partial<AllTaxCatalogueHead>;
  const codeBn = catalogueHead.codeBn ?? head.code;
  const noteId = `head-law-tooltip-note-${head.id}`;

  return (
    <span className="relative inline-flex items-center" data-testid={`head-law-tooltip-${head.id}`}>
      <AppIconButton
        size="small"
        aria-label={isBn ? `[${codeBn}] কর খাতের উৎস ও আইন তথ্য` : `[${head.code}] Tax head reference & provenance`}
        aria-expanded={open}
        aria-controls={noteId}
        title={isBn ? 'আইন ও খাতের উৎস তথ্য' : 'Law reference & source provenance'}
        onClick={() => setOpen((cur) => !cur)}
        sx={{ minWidth: 28, minHeight: 28, p: 0.25, color: '#2c5ead' }}
      >
        <Info aria-hidden="true" size={15} />
      </AppIconButton>
      {open && (
        <span
          id={noteId}
          role="note"
          data-testid={`head-law-popover-${head.id}`}
          className="absolute left-0 top-full z-30 mt-1 block w-72 max-w-[min(82vw,20rem)] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-left text-xs font-normal leading-relaxed text-slate-700 dark:text-slate-200 shadow-lg space-y-1"
        >
          <span className="block font-semibold text-[#17243c] dark:text-white">
            {isBn
              ? `উৎস কোড: [${codeBn}] (ইংরেজি: ${head.code})`
              : `Source Code: [${head.code}] (BN: ${codeBn})`}
          </span>
          <span className="block text-slate-600 dark:text-slate-300">
            {isBn
              ? `উৎস তালিকা: ${V11_HEAD_SOURCE.controlledSource} · আইনি যাচাই অবস্থা: ${V11_HEAD_SOURCE.legalStatus} (আনুষ্ঠানিক ধারা যাচাইকৃত নয়)।`
              : `Catalogue source: ${V11_HEAD_SOURCE.controlledSource} · Legal verification: ${V11_HEAD_SOURCE.legalStatus} (statutory section citation unverified).`}
          </span>
        </span>
      )}
    </span>
  );
};
