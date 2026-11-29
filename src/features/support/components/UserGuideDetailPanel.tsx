import React from 'react';
import { ArrowUpRight, CheckCircle2, ClipboardList, RotateCcw, ShieldAlert } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { pickText, type LocalizedText, type UserGuideRecord } from '../../../shared/publicContent';

interface UserGuideDetailPanelProps {
  guide: UserGuideRecord;
  isBn: boolean;
}

const GuideBulletBlock: React.FC<{
  heading: string;
  items: readonly LocalizedText[];
  isBn: boolean;
  ordered?: boolean;
  icon?: React.ReactNode;
}> = ({ heading, items, isBn, ordered = false, icon }) => {
  const ListTag = ordered ? 'ol' : 'ul';
  return (
    <section className="space-y-1.5 pt-4 border-t border-slate-200 dark:border-slate-800 first:pt-0 first:border-t-0">
      <h3 className="text-xs font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300 flex items-center gap-1.5">
        {icon}
        <span>{heading}</span>
      </h3>
      <ListTag
        className={`text-xs leading-relaxed text-slate-700 dark:text-slate-300 space-y-1.5 ${
          ordered ? 'list-decimal pl-5' : 'list-disc pl-5'
        }`}
      >
        {items.map((item, idx) => (
          <li key={idx} className="break-words">
            {pickText(item, isBn)}
          </li>
        ))}
      </ListTag>
    </section>
  );
};

export const UserGuideDetailPanel: React.FC<UserGuideDetailPanelProps> = ({ guide, isBn }) => {
  return (
    <article
      data-testid={`user-guide-detail-${guide.id}`}
      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5 min-w-0"
    >
      <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="space-y-1.5 min-w-0">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white break-words">
            {pickText(guide.title, isBn)}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed break-words">
            {pickText(guide.summary, isBn)}
          </p>
          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            {isBn
              ? `হালনাগাদ: ${guide.lastUpdated} · সংস্করণ ${guide.version}`
              : `Updated ${guide.lastUpdated} · v${guide.version}`}
          </p>
        </div>
        <AppButton
          to={guide.routePath}
          actionType="primary"
          size="small"
          endIcon={<ArrowUpRight size={14} />}
          data-testid={`guide-open-route-${guide.id}`}
          sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}
        >
          {pickText(guide.routeLabel, isBn)}
        </AppButton>
      </header>

      <div className="space-y-4">
        <GuideBulletBlock
          heading={isBn ? 'পূর্বশর্তসমূহ (Prerequisites)' : 'Prerequisites'}
          items={guide.prerequisites}
          isBn={isBn}
        />
        <GuideBulletBlock
          heading={isBn ? 'প্রয়োজনীয় তথ্য ও ফিল্ড' : 'Fields & Inputs'}
          items={guide.fields}
          isBn={isBn}
          icon={<ClipboardList size={14} />}
        />
        <GuideBulletBlock
          heading={isBn ? 'যাচাইকরণ ও নিয়মাবলি' : 'Validations & Rules'}
          items={guide.validations}
          isBn={isBn}
          icon={<ShieldAlert size={14} />}
        />
        <GuideBulletBlock
          heading={isBn ? 'ধাপে ধাপে করণীয়' : 'Step-by-Step Actions'}
          items={guide.steps}
          isBn={isBn}
          ordered
        />
        <GuideBulletBlock
          heading={isBn ? 'প্রত্যাশিত ফলাফল' : 'Expected Results'}
          items={guide.expectedResults}
          isBn={isBn}
          icon={<CheckCircle2 size={14} />}
        />
        <GuideBulletBlock
          heading={isBn ? 'ত্রুটি পুনরুদ্ধার নির্দেশনা' : 'Recovery Instructions'}
          items={guide.recovery}
          isBn={isBn}
          icon={<RotateCcw size={14} />}
        />
      </div>
    </article>
  );
};
