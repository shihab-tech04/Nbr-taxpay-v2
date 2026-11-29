import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, BookOpen, HelpCircle, LifeBuoy, Scale, ShieldCheck } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { useAppNavigation } from '../../../design-system/navigation';
import { CONTENT_LAST_UPDATED, CONTENT_VERSION } from '../../../shared/publicContent';

interface PublicGuidanceNavProps {
  activeSection?: 'guides' | 'faq' | 'resources' | 'legal' | 'support';
  fallbackBackPath?: string;
}

export const PublicGuidanceNav: React.FC<PublicGuidanceNavProps> = ({
  activeSection,
  fallbackBackPath = '/',
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const { goBack } = useAppNavigation();

  const navItems: ReadonlyArray<{
    id: PublicGuidanceNavProps['activeSection'];
    to: string;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'guides', to: '/guides', label: isBn ? 'ব্যবহার নির্দেশিকা' : 'User Guides', icon: <BookOpen size={14} /> },
    { id: 'faq', to: '/faq', label: isBn ? 'প্রশ্নোত্তর ও শব্দকোষ' : 'FAQ & Glossary', icon: <HelpCircle size={14} /> },
    { id: 'resources', to: '/resources', label: isBn ? 'সহায়তা ও সরকারি লিংক' : 'Help & Resources', icon: <LifeBuoy size={14} /> },
    { id: 'legal', to: '/legal', label: isBn ? 'গোপনীয়তা, শর্ত ও সীমাবদ্ধতা' : 'Legal, Privacy & Terms', icon: <Scale size={14} /> },
    { id: 'support', to: '/support', label: isBn ? 'সহায়তা কেন্দ্র' : 'Support Ticket', icon: <ShieldCheck size={14} /> },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <AppButton
          actionType="secondary"
          surface="outlined"
          size="small"
          startIcon={<ArrowLeft size={14} />}
          onClick={() => goBack(fallbackBackPath)}
          data-testid="public-guidance-back-btn"
        >
          {isBn ? 'পেছনে যান' : 'Back'}
        </AppButton>
        <div data-testid="public-content-version-meta" className="font-mono text-[11px]">
          {isBn
            ? `সর্বশেষ হালনাগাদ: ${CONTENT_LAST_UPDATED} · সংস্করণ ${CONTENT_VERSION}`
            : `Last updated: ${CONTENT_LAST_UPDATED} · Version ${CONTENT_VERSION}`}
        </div>
      </div>

      <nav
        aria-label={isBn ? 'পাবলিক নির্দেশিকা নেভিগেশন' : 'Public guidance sections'}
        className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3"
      >
        {navItems.map((item) =>
          activeSection === item.id ? (
            <AppButton
              key={item.id}
              to={item.to}
              actionType="primary"
              size="small"
              startIcon={item.icon}
              aria-current="page"
            >
              {item.label}
            </AppButton>
          ) : (
            <AppButton
              key={item.id}
              to={item.to}
              actionType="secondary"
              surface="soft"
              size="small"
              startIcon={item.icon}
            >
              {item.label}
            </AppButton>
          )
        )}
      </nav>
    </div>
  );
};
