import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppPageContainer, AppPageHeader } from '../../design-system/layout';
import { VERIFIED_NBR_HELPLINE, VERIFIED_NBR_PORTAL_URL } from '../../shared/publicContent';
import { UserGuidesWorkspace } from './components/UserGuidesWorkspace';

export const PublicGuidesView: React.FC = () => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';

  return (
    <AppPageContainer>
      <AppPageHeader
        title={isBn ? 'সহজকর ব্যবহার নির্দেশিকা' : 'Sohojkor user guide'}
        subtitle={
          isBn
            ? 'সকল কর সেবা, অতিথি ও লগইন ব্যবহার, বেনিফিশিয়ারি, খসড়া, রসিদ, সনদ ও সংশোধন প্রক্রিয়ার পূর্ণাঙ্গ ধাপে ধাপে নির্দেশনা।'
            : 'Complete bilingual step-by-step instructions covering tax payments, guest and logged-in flows, beneficiaries, drafts, receipts, certificates, corrections, and reports.'
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <AppButton to="/glossary" actionType="secondary" surface="outlined" size="small">
              {isBn ? 'পরিভাষা শব্দকোষ' : 'Glossary'}
            </AppButton>
            <AppButton to="/report" actionType="secondary" surface="outlined" size="small">
              {isBn ? 'সমস্যা জানান' : 'Report a problem'}
            </AppButton>
          </div>
        }
      />
      <UserGuidesWorkspace isBn={isBn} syncUrlParam />

      <section className="rounded-xl border border-citizen-border bg-citizen-surface p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="space-y-0.5">
          <p className="font-medium text-citizen-text">
            {isBn ? `এনবিআর হেল্পলাইন: ${VERIFIED_NBR_HELPLINE}` : `Official NBR helpline: ${VERIFIED_NBR_HELPLINE}`}
          </p>
          <p className="text-citizen-muted">
            {isBn
              ? 'দাপ্তরিক তথ্য, গোপনীয়তা নীতি এবং শর্তাবলি দেখুন।'
              : 'Review official NBR resources, privacy policy, and terms.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <AppButton to="/privacy" actionType="secondary" surface="outlined" size="small">
            {isBn ? 'গোপনীয়তা নীতি' : 'Privacy'}
          </AppButton>
          <AppButton to="/legal" actionType="secondary" surface="outlined" size="small">
            {isBn ? 'শর্তাবলি' : 'Terms'}
          </AppButton>
          <AppButton
            href={VERIFIED_NBR_PORTAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            actionType="secondary"
            surface="outlined"
            size="small"
            endIcon={<ArrowUpRight size={14} />}
          >
            nbr.gov.bd
          </AppButton>
        </div>
      </section>
    </AppPageContainer>
  );
};
