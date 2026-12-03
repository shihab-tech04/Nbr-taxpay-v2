import React from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Scale } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import {
  LEGAL_DOCUMENTS,
  PROTOTYPE_BOUNDARY_ROWS,
  pickText,
  type LegalPageSlug,
} from '../../shared/publicContent';
import { PublicGuidanceNav } from './components/PublicGuidanceNav';

interface PublicLegalViewProps {
  slug: LegalPageSlug;
}

export const PublicLegalView: React.FC<PublicLegalViewProps> = ({ slug }) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const doc = LEGAL_DOCUMENTS[slug];

  const subTabs: ReadonlyArray<{ slug: LegalPageSlug; to: string; label: string }> = [
    { slug: 'legal', to: '/legal', label: isBn ? 'আইনি ও প্রদর্শনী সীমাবদ্ধতা' : 'Legal & Demo Boundaries' },
    { slug: 'privacy', to: '/privacy', label: isBn ? 'গোপনীয়তা নীতি' : 'Privacy Policy' },
    { slug: 'terms', to: '/terms', label: isBn ? 'ব্যবহারের শর্তাবলি' : 'Terms of Service' },
    { slug: 'security', to: '/security', label: isBn ? 'নিরাপত্তা ও তথ্য সুরক্ষা' : 'Security & Data Protection' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 py-8 px-4 sm:px-6 lg:px-10">
      <div className="max-w-5xl mx-auto space-y-6">
        <PublicGuidanceNav activeSection="legal" />

        <div className="flex flex-wrap gap-2">
          {subTabs.map((tab) =>
            slug === tab.slug ? (
              <AppButton
                key={tab.slug}
                to={tab.to}
                actionType="primary"
                size="small"
                aria-current="page"
                data-testid={`legal-tab-${tab.slug}`}
              >
                {tab.label}
              </AppButton>
            ) : (
              <AppButton
                key={tab.slug}
                to={tab.to}
                actionType="secondary"
                surface="soft"
                size="small"
                data-testid={`legal-tab-${tab.slug}`}
              >
                {tab.label}
              </AppButton>
            )
          )}
        </div>

        <article
          data-testid={`legal-document-${slug}`}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6"
        >
          <header className="space-y-2 border-b border-slate-200 dark:border-slate-800 pb-4">
            <h1 className="taxpay-type-h1 font-bold flex items-center gap-2 text-slate-900 dark:text-white">
              <Scale className="text-[#2c5ead] dark:text-blue-400 shrink-0" size={24} />
              <span>{pickText(doc.title, isBn)}</span>
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {pickText(doc.summary, isBn)}
            </p>
            <p className="text-sm font-mono text-slate-500 dark:text-slate-400">
              {isBn
                ? `নীতিমালা সংস্করণ ${doc.version} · সর্বশেষ হালনাগাদ ${doc.lastUpdated}`
                : `Policy v${doc.version} · Last updated ${doc.lastUpdated}`}
            </p>
          </header>

          <div
            role="note"
            className="p-4 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 flex items-start gap-3 text-sm text-amber-900 dark:text-amber-200"
          >
            <AlertTriangle size={18} className="shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              {isBn
                ? 'গুরুত্বপূর্ণ প্রদর্শনী ঘোষণা: এই পোর্টালটি সরকারি কর নিষ্পত্তি, বাস্তব অর্থ প্রদান, বা আইনগত কর সনদ জারি করে না। সকল রসিদ ও সনদ শুধুমাত্র প্রদর্শনীমূলক নমুনা।'
                : 'Explicit Demonstration Limitation: This citizen frontend prototype does not perform official payment settlement, statutory certification, or production NBR authorization.'}
            </p>
          </div>

          <div className="space-y-5">
            {doc.clauses.map((clause, idx) => (
              <section key={idx} className="space-y-1.5">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  {pickText(clause.heading, isBn)}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {pickText(clause.body, isBn)}
                </p>
              </section>
            ))}
          </div>

          {slug === 'legal' && (
            <section className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {isBn ? 'প্রোটোটাইপ নমুনা বনাম সরকারি নিষ্পত্তি তুলনা' : 'Example Prototype Behavior vs Official Settlement'}
              </h2>
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-sm border-collapse">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200">
                    <tr>
                      <th className="p-3 font-semibold border-b border-slate-200 dark:border-slate-800">{isBn ? 'বিষয়' : 'Area'}</th>
                      <th className="p-3 font-semibold border-b border-slate-200 dark:border-slate-800">{isBn ? 'প্রোটোটাইপ প্রদর্শনী' : 'Example Prototype Behavior'}</th>
                      <th className="p-3 font-semibold border-b border-slate-200 dark:border-slate-800">{isBn ? 'সরকারি ও আইনগত সীমা' : 'Official Settlement Boundary'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {PROTOTYPE_BOUNDARY_ROWS.map((row, idx) => (
                      <tr key={idx}>
                        <td className="p-3 font-semibold text-slate-900 dark:text-white align-top">{pickText(row.topic, isBn)}</td>
                        <td className="p-3 text-slate-600 dark:text-slate-300 align-top">{pickText(row.prototypeBehavior, isBn)}</td>
                        <td className="p-3 text-slate-600 dark:text-slate-300 align-top">{pickText(row.officialBoundary, isBn)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </article>
      </div>
    </div>
  );
};
