import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Alert } from '@mui/material';
import { BookOpen, RotateCcw } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { AppStateView } from '../../../design-system/feedback';
import { AppSearchField, AppSelectField } from '../../../design-system/forms';
import {
  GUIDE_CATEGORY_LABELS,
  filterUserGuides,
  isInvalidGuideParam,
  pickText,
  resolveInitialGuideId,
  type GuideCategoryId,
  type UserGuideId,
} from '../../../shared/publicContent';
import { UserGuideDetailPanel } from './UserGuideDetailPanel';

interface UserGuidesWorkspaceProps {
  isBn: boolean;
  syncUrlParam?: boolean;
}

export const UserGuidesWorkspace: React.FC<UserGuidesWorkspaceProps> = ({
  isBn,
  syncUrlParam = true,
}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const guideParam = searchParams.get('guide');
  const categoryParam = searchParams.get('category');

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<GuideCategoryId>('all');
  const [selectedGuideId, setSelectedGuideId] = useState<UserGuideId>(() =>
    resolveInitialGuideId(guideParam, categoryParam)
  );

  const filteredGuides = useMemo(() => filterUserGuides(query, category), [query, category]);

  const activeGuide = useMemo(() => {
    const resolvedParam = guideParam ? resolveInitialGuideId(guideParam, categoryParam) : selectedGuideId;
    return filteredGuides.find((g) => g.id === resolvedParam) ?? filteredGuides[0] ?? null;
  }, [categoryParam, filteredGuides, guideParam, selectedGuideId]);

  const handleSelectGuide = (id: UserGuideId) => {
    setSelectedGuideId(id);
    if (syncUrlParam) {
      const next = new URLSearchParams(searchParams);
      next.set('guide', id);
      setSearchParams(next, { replace: true });
    }
  };

  const hasInvalidGuideParam = isInvalidGuideParam(guideParam);

  const handleReset = () => {
    setQuery('');
    setCategory('all');
    setSelectedGuideId('all-tax-payments');
    if (syncUrlParam && guideParam) {
      const next = new URLSearchParams(searchParams);
      next.delete('guide');
      setSearchParams(next, { replace: true });
    }
  };

  return (
    <section data-testid="user-guides-workspace" className="space-y-5">
      {hasInvalidGuideParam && (
        <Alert
          severity="warning"
          data-testid="invalid-guide-notice"
          action={
            <AppButton actionType="secondary" size="small" onClick={handleReset}>
              {isBn ? 'ডিফল্ট নির্দেশিকা' : 'View Default Guide'}
            </AppButton>
          }
        >
          {isBn
            ? `অনুরোধকৃত নির্দেশিকা "${guideParam}" পাওয়া যায়নি; নিচে সাধারণ কর পরিশোধ নির্দেশিকা দেখানো হয়েছে।`
            : `Requested guide "${guideParam}" was not found. Showing the default All Tax Payments guide below.`}
        </Alert>
      )}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_240px] gap-4 items-end">
        <AppSearchField
          publicCapability="public_help_question"
          label={isBn ? 'নির্দেশিকা খুঁজুন' : 'Search User Guides'}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onClear={() => setQuery('')}
          placeholder={isBn ? 'যেমন: ভ্রমণ কর, দানকর, রসিদ, সংশোধন...' : 'e.g., Travel Tax, Gift Tax, OTC, Drafts, Pay Again...'}
          clearAriaLabel={isBn ? 'অনুসন্ধান মুছুন' : 'Clear search'}
        />
        <AppSelectField
          publicCapability="public_help_question"
          label={isBn ? 'বিষয় নির্বাচন' : 'Guide Category'}
          value={category}
          onChange={(e) => setCategory(e.target.value as GuideCategoryId)}
          options={GUIDE_CATEGORY_LABELS.map((c) => ({ value: c.id, label: pickText(c.label, isBn) }))}
        />
      </div>

      {filteredGuides.length === 0 ? (
        <AppStateView
          variant="empty"
          title={isBn ? 'কোনো নির্দেশিকা পাওয়া যায়নি' : 'No matching user guide found'}
          description={
            isBn
              ? 'অনুসন্ধান শব্দ পরিবর্তন করুন অথবা সকল নির্দেশিকা দেখতে ফিল্টার রিসেট করুন।'
              : 'Adjust your search keyword or reset filters to browse all 11 step-by-step guides.'
          }
          action={
            <AppButton actionType="primary" size="small" startIcon={<RotateCcw size={14} />} onClick={handleReset}>
              {isBn ? 'ফিল্টার রিসেট করুন' : 'Reset Filters'}
            </AppButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)] gap-5 items-start">
          <nav
            aria-label={isBn ? 'নির্দেশিকা তালিকা' : 'Guide topics'}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3 space-y-1.5"
          >
            <div className="px-2 py-1 text-sm font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <BookOpen size={13} />
              <span>{isBn ? `বিষয়সমূহ (${filteredGuides.length})` : `Topics (${filteredGuides.length})`}</span>
            </div>
            {filteredGuides.map((guide) => {
              const selected = activeGuide?.id === guide.id;
              return selected ? (
                <AppButton
                  key={guide.id}
                  actionType="primary"
                  size="small"
                  fullWidth
                  onClick={() => handleSelectGuide(guide.id)}
                  aria-current="true"
                  data-testid={`guide-nav-${guide.id}`}
                  sx={{ justifyContent: 'flex-start', textAlign: 'left', py: 1 }}
                >
                  {pickText(guide.title, isBn)}
                </AppButton>
              ) : (
                <AppButton
                  key={guide.id}
                  actionType="secondary"
                  surface="ghost"
                  size="small"
                  fullWidth
                  onClick={() => handleSelectGuide(guide.id)}
                  data-testid={`guide-nav-${guide.id}`}
                  sx={{ justifyContent: 'flex-start', textAlign: 'left', py: 1 }}
                >
                  {pickText(guide.title, isBn)}
                </AppButton>
              );
            })}
          </nav>

          {activeGuide && <UserGuideDetailPanel guide={activeGuide} isBn={isBn} />}
        </div>
      )}
    </section>
  );
};
