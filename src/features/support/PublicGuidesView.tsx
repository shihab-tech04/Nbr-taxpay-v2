import React from 'react';
import { useTranslation } from 'react-i18next';
import { BookOpen } from 'lucide-react';
import { AppPageContainer, AppPageHeader } from '../../design-system/layout';
import { PublicGuidanceNav } from './components/PublicGuidanceNav';
import { UserGuidesWorkspace } from './components/UserGuidesWorkspace';

export const PublicGuidesView: React.FC = () => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';

  return (
    <AppPageContainer>
      <PublicGuidanceNav activeSection="guides" />
      <AppPageHeader
        icon={<BookOpen size={26} />}
        title={isBn ? 'সহজকর নাগরিক ব্যবহার নির্দেশিকা' : 'Sohojkor Citizen User Guides'}
        subtitle={
          isBn
            ? 'সকল কর সেবা, অতিথি ও লগইন ব্যবহার, বেনিফিশিয়ারি, খসড়া, রসিদ, সনদ ও সংশোধন প্রক্রিয়ার পূর্ণাঙ্গ ধাপে ধাপে নির্দেশনা।'
            : 'Complete bilingual step-by-step instructions covering tax payments, guest and logged-in flows, beneficiaries, drafts, receipts, certificates, corrections, and reports.'
        }
      />
      <UserGuidesWorkspace isBn={isBn} syncUrlParam />
    </AppPageContainer>
  );
};
