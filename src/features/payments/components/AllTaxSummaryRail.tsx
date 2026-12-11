import React from 'react';
import { useTranslation } from 'react-i18next';
import { Trash2, Users } from 'lucide-react';
import { AppIconButton } from '../../../design-system/buttons';
import { AppIdentityCard, maskTinForDisplay } from '../../../design-system/forms';
import type { AllTaxHeadRow, SelectedTaxpayerEntry } from '../allTaxRowLogic';
import { parseRowValidatedAmount } from '../allTaxRowLogic';

interface AllTaxSummaryRailProps {
  selectedTaxpayers: readonly SelectedTaxpayerEntry[];
  headRows: readonly AllTaxHeadRow[];
  automaticScope: 'own' | 'facilitation';
  canRemoveTaxpayer: boolean;
  showFinancialSubtotals?: boolean;
  onRequestRemoveTaxpayer: (tin: string) => void;
}

export const AllTaxSummaryRail: React.FC<AllTaxSummaryRailProps> = ({
  selectedTaxpayers,
  headRows,
  automaticScope,
  canRemoveTaxpayer,
  showFinancialSubtotals = true,
  onRequestRemoveTaxpayer,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';

  if (selectedTaxpayers.length === 0) {
    return (
      <div
        data-testid="alltax-rail-taxpayers"
        className="min-h-[104px] p-4 rounded-xl bg-citizen-surface-subtle border border-dashed border-citizen-border flex flex-col items-center justify-center gap-1.5 text-center text-sm text-citizen-muted"
      >
        <Users size={18} className="text-citizen-primary" aria-hidden="true" />
        <span>{isBn ? 'এখনও কোনো করদাতা নির্বাচিত হয়নি।' : 'No taxpayers selected yet.'}</span>
      </div>
    );
  }

  return (
    <div data-testid="alltax-rail-taxpayers" className="space-y-2.5 pt-2 border-t border-citizen-border">
      <div className="flex flex-wrap items-center justify-between gap-1.5 text-sm font-normal text-citizen-text">
        <span className="inline-flex items-center gap-1.5">
          <Users size={15} className="text-citizen-primary" />
          {isBn ? `নির্বাচিত করদাতা (${selectedTaxpayers.length})` : `Selected Taxpayers (${selectedTaxpayers.length})`}
        </span>
        <span className="font-mono text-sm px-2.5 py-0.5 rounded-full bg-citizen-surface-subtle border border-citizen-border text-citizen-muted">
          {automaticScope === 'facilitation' ? (isBn ? 'একাধিক/সহায়তা' : 'Multi / Facilitation') : (isBn ? 'একক করদাতা' : 'Single')}
        </span>
      </div>

      <div data-testid="selected-taxpayers-list" className="space-y-2">
        {selectedTaxpayers.map((tp) => {
          const rows = headRows.filter((r) => r.taxpayerTin === tp.tin);
          const subtotal = rows.reduce((sum, r) => sum + (parseRowValidatedAmount(r) ?? 0), 0);
          const subtotalLine = showFinancialSubtotals && rows.length > 0 ? (
            <span className="tabular-nums text-citizen-text">
              {rows.length} {isBn ? 'টি খাত' : 'head(s)'} · ৳ {subtotal.toLocaleString()}
            </span>
          ) : null;
          return (
            <AppIdentityCard
              key={tp.tin}
              testId={`alltax-rail-tp-${tp.tin}`}
              identityDomain="all-tax"
              title={tp.name}
              identifierTag={maskTinForDisplay(tp.tin)}
              metaLines={subtotalLine ? [subtotalLine] : undefined}
              actions={canRemoveTaxpayer ? (
                <AppIconButton
                  size="small"
                  intent="destructive"
                  aria-label={isBn ? `${tp.name} সরান` : `Remove ${tp.name}`}
                  data-testid={`alltax-rail-remove-${tp.tin}`}
                  onClick={() => onRequestRemoveTaxpayer(tp.tin)}
                  sx={{ borderRadius: '8px', border: '1px solid var(--citizen-border)' }}
                >
                  <Trash2 size={16} />
                </AppIconButton>
              ) : undefined}
            />
          );
        })}
      </div>
    </div>
  );
};
