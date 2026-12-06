import React from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Scale } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppUnifiedPreviewTable } from '../../design-system/tables';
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
    <div className="min-h-screen bg-citizen-bg text-citizen-text py-8 px-4 sm:px-6 lg:px-10">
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
          className="bg-citizen-surface rounded-2xl border border-citizen-border p-6 space-y-6"
        >
          <header className="space-y-2 border-b border-citizen-border pb-4">
            <h1 className="taxpay-type-h1 font-semibold flex items-center gap-2 text-citizen-text">
              <Scale className="text-citizen-primary shrink-0" size={24} />
              <span>{pickText(doc.title, isBn)}</span>
            </h1>
            <p className="text-sm text-citizen-muted leading-relaxed">
              {pickText(doc.summary, isBn)}
            </p>
            <p className="text-sm font-mono text-citizen-muted">
              {isBn
                ? `নীতিমালা সংস্করণ ${doc.version} · সর্বশেষ হালনাগাদ ${doc.lastUpdated}`
                : `Policy v${doc.version} · Last updated ${doc.lastUpdated}`}
            </p>
          </header>

          <div
            role="note"
            className="p-4 rounded-xl border border-citizen-border bg-citizen-status-warning-bg flex items-start gap-3 text-sm text-citizen-status-warning"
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
                <h2 className="text-sm font-semibold text-citizen-text">
                  {pickText(clause.heading, isBn)}
                </h2>
                <p className="text-sm text-citizen-muted leading-relaxed">
                  {pickText(clause.body, isBn)}
                </p>
              </section>
            ))}
          </div>

          {slug === 'legal' && (
            <section className="space-y-3 pt-4 border-t border-citizen-border">
              <h2 className="text-sm font-semibold text-citizen-text">
                {isBn ? 'প্রোটোটাইপ নমুনা বনাম সরকারি নিষ্পত্তি তুলনা' : 'Example Prototype Behavior vs Official Settlement'}
              </h2>
              <div className="rounded-xl border border-citizen-border overflow-hidden">
                <AppUnifiedPreviewTable variant="columnar" ariaLabel={isBn ? 'প্রোটোটাইপ নমুনা বনাম সরকারি নিষ্পত্তি তুলনা' : 'Example Prototype Behavior vs Official Settlement'}>
                  <thead>
                    <tr>
                      <th scope="col">{isBn ? 'বিষয়' : 'Area'}</th>
                      <th scope="col">{isBn ? 'প্রোটোটাইপ প্রদর্শনী' : 'Example Prototype Behavior'}</th>
                      <th scope="col">{isBn ? 'সরকারি ও আইনগত সীমা' : 'Official Settlement Boundary'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {PROTOTYPE_BOUNDARY_ROWS.map((row, idx) => (
                      <tr key={idx}>
                        <td className="font-normal text-citizen-text">{pickText(row.topic, isBn)}</td>
                        <td className="font-normal text-citizen-muted">{pickText(row.prototypeBehavior, isBn)}</td>
                        <td className="font-normal text-citizen-muted">{pickText(row.officialBoundary, isBn)}</td>
                      </tr>
                    ))}
                  </tbody>
                </AppUnifiedPreviewTable>
              </div>
            </section>
          )}
        </article>
      </div>
    </div>
  );
};
