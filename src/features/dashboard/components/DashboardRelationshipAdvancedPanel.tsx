import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { AppButton, AppCardButton } from '../../../design-system/buttons';
import { AppSelectField } from '../../../design-system/forms';
import { formatTakaAmount } from '../../../components/payments/transactionDisplayUtils';
import {
  BENTO_TAG_LABELS,
  type BentoAnalyticsProjection,
  type BentoRelationshipTag,
  type BentoServiceKey,
} from '../dashboardBentoProjection';

interface DashboardRelationshipAdvancedPanelProps {
  projection: BentoAnalyticsProjection;
  selectedYear: string;
  activeService: BentoServiceKey | 'all';
  activeTag: BentoRelationshipTag | null;
  onSelectTag: (tag: BentoRelationshipTag | null) => void;
  onResetFilters: () => void;
  onOpenBeneficiary: (tin: string, savedId: string | null) => void;
}

type DetailViewMode = 'relationships' | 'tags' | 'top5';

export const DashboardRelationshipAdvancedPanel: React.FC<DashboardRelationshipAdvancedPanelProps> = ({
  projection, selectedYear, activeService, activeTag, onSelectTag, onResetFilters, onOpenBeneficiary,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<DetailViewMode>('relationships');

  const hasFilters = activeService !== 'all' || activeTag !== null;
  const filteredTop5 = (activeTag ? projection.byBeneficiary.filter((b) => b.tag === activeTag) : projection.byBeneficiary).slice(0, 5);
  const money = (minor: number) => `৳ ${formatTakaAmount(minor / 100)}`;

  const buildHistoryUrl = () => {
    const params = new URLSearchParams({ ay: selectedYear, status: 'Completed' });
    if (activeService !== 'all') params.set('service', activeService);
    if (activeTag) params.set('tag', activeTag);
    return `/history?${params.toString()}`;
  };

  return (
    <details data-testid="dashboard-recipient-advanced" className="rounded-xl border border-citizen-border bg-citizen-surface-subtle/60">
      <summary className="cursor-pointer select-none px-3.5 py-2.5 text-sm font-semibold text-citizen-text">
        {isBn ? 'সম্পর্ক ফিল্টার ও বিস্তারিত' : 'Relationship filters and details'}
      </summary>
      <div className="px-3.5 pb-3.5 pt-2.5 space-y-3 border-t border-citizen-border text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex flex-wrap gap-1.5" role="group" aria-label={isBn ? 'বিস্তারিত দেখার ধরন' : 'Relationship detail view'}>
            {([
              ['relationships', isBn ? 'সম্পর্ক' : 'Relationships'],
              ['tags', isBn ? 'ট্যাগ' : 'Tags'],
              ['top5', isBn ? 'শীর্ষ ৫' : 'Top 5'],
            ] as const).map(([key, label]) => (
              viewMode === key ? (
                <AppButton key={key} actionType="primary" size="small" aria-pressed onClick={() => setViewMode(key)}>{label}</AppButton>
              ) : (
                <AppButton key={key} actionType="secondary" surface="outlined" size="small" aria-pressed={false} onClick={() => setViewMode(key)}>{label}</AppButton>
              )
            ))}
          </div>
          {hasFilters && (
            <AppButton actionType="secondary" surface="ghost" size="small" data-testid="dashboard-reset-chart-filters" startIcon={<RotateCcw size={14} />} onClick={onResetFilters}>
              {isBn ? 'চার্ট ফিল্টার রিসেট' : 'Reset chart filters'}
            </AppButton>
          )}
        </div>

        {viewMode === 'relationships' && (
          <ul data-testid="dashboard-relationship-breakdown" className="space-y-2">
            {projection.byTag.map((row) => (
              <li key={row.tag}>
                <AppCardButton
                  surface="card"
                  aria-pressed={activeTag === row.tag}
                  onClick={() => onSelectTag(activeTag === row.tag ? null : row.tag)}
                  className={`w-full rounded-lg p-2.5 border transition-colors ${activeTag === row.tag ? 'border-taxpay-primary bg-citizen-primary-light/40' : 'border-citizen-border bg-citizen-surface'}`}
                  sx={{ flexDirection: 'column', alignItems: 'stretch', textAlign: 'left', gap: 0.75, p: 1.25 }}
                >
                  <div className="flex items-baseline justify-between gap-2 w-full">
                    <span className="font-normal text-citizen-text">{isBn ? row.labelBn : row.labelEn} · {row.allocationCount}</span>
                    <span className="font-normal text-citizen-text taxpay-type-financial tabular-nums">
                      {money(row.amountMinor)} ({row.sharePercent % 1 ? row.sharePercent.toFixed(1) : row.sharePercent.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-citizen-border/70 overflow-hidden" aria-hidden="true">
                    <div className="h-full rounded-full bg-taxpay-secondary" style={{ width: `${Math.max(4, row.sharePercent)}%` }} />
                  </div>
                </AppCardButton>
              </li>
            ))}
          </ul>
        )}

        {viewMode === 'tags' && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap gap-2" role="group" aria-label={isBn ? 'সম্পর্ক ট্যাগ ফিল্টার' : 'Filter by relationship tag'}>
              {projection.byTag.map((row) => {
                const label = `${isBn ? row.labelBn : row.labelEn} (${money(row.amountMinor)})`;
                const onToggle = () => onSelectTag(activeTag === row.tag ? null : row.tag);
                return activeTag === row.tag ? (
                  <AppButton key={row.tag} actionType="primary" size="small" aria-pressed onClick={onToggle}>{label}</AppButton>
                ) : (
                  <AppButton key={row.tag} actionType="secondary" surface="outlined" size="small" aria-pressed={false} onClick={onToggle}>{label}</AppButton>
                );
              })}
            </div>
            {activeTag && (
              <p role="status" className="text-sm text-citizen-primary font-normal">
                {isBn ? `নির্বাচিত ট্যাগ: ${BENTO_TAG_LABELS[activeTag].bn}` : `Active tag filter: ${BENTO_TAG_LABELS[activeTag].en}`}
              </p>
            )}
          </div>
        )}

        {viewMode === 'top5' && (
          <div className="space-y-2.5">
            <AppSelectField
              label={isBn ? 'সম্পর্ক অনুযায়ী ফিল্টার' : 'Filter by relationship'}
              value={activeTag ?? 'all'}
              onChange={(e) => onSelectTag(e.target.value === 'all' ? null : (e.target.value as BentoRelationshipTag))}
              options={[
                { value: 'all', label: isBn ? 'সব সম্পর্ক' : 'All relationships' },
                ...projection.byTag.filter((r) => r.tag !== 'own').map((r) => ({ value: r.tag, label: isBn ? r.labelBn : r.labelEn })),
              ]}
            />
            {filteredTop5.length > 0 ? (
              <ul className="space-y-1.5">
                {filteredTop5.map((person) => (
                  <li key={person.tin}>
                    <AppCardButton
                      surface="card"
                      onClick={() => onOpenBeneficiary(person.tin, person.savedBeneficiaryId)}
                      className="w-full rounded-lg border border-citizen-border bg-citizen-surface"
                      sx={{ justifyContent: 'space-between', px: 1.5, py: 1, textAlign: 'left', gap: 1 }}
                    >
                      <span className="truncate font-normal text-citizen-text">{person.displayName}</span>
                      <span className="shrink-0 font-normal taxpay-type-financial tabular-nums text-citizen-text">{money(person.amountMinor)}</span>
                    </AppCardButton>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-citizen-muted">{isBn ? 'এই ফিল্টারে কোনো উপকারভোগী নেই।' : 'No matching beneficiaries for this filter.'}</p>
            )}
          </div>
        )}

        {(projection.unclassified.recipientKnownMinor > 0 || projection.unclassified.recipientMissingMinor > 0) && (
          <div className="pt-2 border-t border-citizen-border space-y-1.5">
            <p className="font-semibold text-citizen-text">{isBn ? 'কিছু ব্যয় কেন অশ্রেণিবদ্ধ' : 'Why some spending is unclassified'}</p>
            <p className="text-citizen-muted">
              {isBn
                ? `ট্যাগবিহীন প্রাপক: ${money(projection.unclassified.recipientKnownMinor)} · প্রাপক নথিভুক্ত নয়: ${money(projection.unclassified.recipientMissingMinor)}`
                : `Untagged recipients: ${money(projection.unclassified.recipientKnownMinor)} · Recipient not recorded: ${money(projection.unclassified.recipientMissingMinor)}`}
            </p>
            <AppButton actionType="secondary" surface="ghost" size="small" endIcon={<ArrowRight size={14} />} onClick={() => navigate('/beneficiaries')}>
              {isBn ? 'উপকারভোগী ট্যাগ পরিচালনা' : 'Manage beneficiary tags'}
            </AppButton>
          </div>
        )}

        <div className="pt-1">
          <AppButton actionType="secondary" surface="outlined" size="small" data-testid="dashboard-view-filtered-records" endIcon={<ArrowRight size={14} />} onClick={() => navigate(buildHistoryUrl())}>
            {isBn ? 'পেমেন্ট রেকর্ড দেখুন' : 'View payment records'}
          </AppButton>
        </div>
      </div>
    </details>
  );
};
