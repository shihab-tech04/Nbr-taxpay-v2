import React from 'react';
import { useTranslation } from 'react-i18next';
import { BookOpen } from 'lucide-react';
import { PublicGuidanceNav } from './components/PublicGuidanceNav';
import { UserGuidesWorkspace } from './components/UserGuidesWorkspace';

export const PublicGuidesView: React.FC = () => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';

  return (
    <div className="min-h-screen bg-citizen-bg text-citizen-text py-8 px-4 sm:px-6 lg:px-10">
      <div className="max-w-6xl mx-auto space-y-6">
        <PublicGuidanceNav activeSection="guides" />

        <header className="space-y-1.5 border-b border-citizen-border pb-4">
          <h1 className="taxpay-type-h1 font-semibold flex items-center gap-2">
            <BookOpen className="text-citizen-primary shrink-0" size={26} />
            <span>{isBn ? 'সহজকর নাগরিক ব্যবহার নির্দেশিকা' : 'Sohojkor Citizen User Guides'}</span>
          </h1>
          <p className="text-sm text-citizen-muted leading-relaxed">
            {isBn
              ? 'সকল কর সেবা, অতিথি ও লগইন ব্যবহার, বেনিফিশিয়ারি, খসড়া, রসিদ, সনদ ও সংশোধন প্রক্রিয়ার পূর্ণাঙ্গ ধাপে ধাপে নির্দেশনা।'
              : 'Complete bilingual step-by-step instructions covering tax payments, guest and logged-in flows, beneficiaries, drafts, receipts, certificates, corrections, and reports.'}
          </p>
        </header>

        <UserGuidesWorkspace isBn={isBn} syncUrlParam />
      </div>
    </div>
  );
};
