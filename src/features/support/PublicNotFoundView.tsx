import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, BookOpen, Home } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppStateView } from '../../design-system/feedback';
import { useAppNavigation } from '../../design-system/navigation';
import { PublicGuidanceNav } from './components/PublicGuidanceNav';

export const PublicNotFoundView: React.FC = () => {
  const { i18n } = useTranslation();
  const { goBack } = useAppNavigation();
  const isBn = i18n.language === 'bn';

  return (
    <div
      data-testid="route-not-found"
      className="min-h-[70vh] bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 py-8 px-4 sm:px-6 lg:px-10"
    >
      <div className="max-w-5xl mx-auto space-y-6">
        <PublicGuidanceNav />
        <AppStateView
          variant="empty"
          title={isBn ? 'অনুরোধকৃত পাতাটি পাওয়া যায়নি' : 'Page or Guide Link Not Found'}
          description={
            isBn
              ? 'লিঙ্কটি পুরোনো বা ভুল হতে পারে। অনুগ্রহ করে হোম পেজ, ব্যবহার নির্দেশিকা অথবা প্রশ্নোত্তর পাতায় ফিরে যান।'
              : 'The requested link may be incomplete or unavailable. Return to the Home portal, browse all User Guides, or search FAQ & Glossary.'
          }
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <AppButton
                actionType="secondary"
                surface="outlined"
                size="small"
                startIcon={<ArrowLeft size={14} />}
                onClick={() => goBack('/')}
              >
                {isBn ? 'পেছনে যান' : 'Go Back'}
              </AppButton>
              <AppButton to="/" actionType="primary" size="small" startIcon={<Home size={14} />}>
                {isBn ? 'হোম পেজ' : 'Home Portal'}
              </AppButton>
              <AppButton to="/guides" actionType="secondary" surface="soft" size="small" startIcon={<BookOpen size={14} />}>
                {isBn ? 'ব্যবহার নির্দেশিকা' : 'User Guides'}
              </AppButton>
            </div>
          }
        />
      </div>
    </div>
  );
};
