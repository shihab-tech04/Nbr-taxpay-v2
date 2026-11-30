import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { ArrowUpRight, HelpCircle, PhoneCall, Plus } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { AppDialog } from '../../design-system/modals';
import { AppToast } from '../../design-system/feedback';
import { useApp } from '../../shared/AppContext';
import { PUBLIC_PREVIEW } from '../../shared/previewMode';
import { isRestrictedOperationAllowed } from '../../shared/previewPolicy';
import { VERIFIED_NBR_HELPLINE, VERIFIED_NBR_PORTAL_URL } from '../../shared/publicContent';
import type { SupportTicket } from '../../types/tax';
import { PublicGuidanceNav } from './components/PublicGuidanceNav';
import { PublicIncidentReportDialog } from './components/PublicIncidentReportDialog';
import { SupportContextBanner } from './components/SupportContextBanner';
import { SupportFaqList } from './components/SupportFaqList';
import { SupportTicketForm } from './components/SupportTicketForm';
import { UserGuidesWorkspace } from './components/UserGuidesWorkspace';

type SupportCategory = SupportTicket['category'];

export const SupportView: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [searchParams] = useSearchParams();
  const { addSupportTicket } = useApp();

  const contract = searchParams.get('contract');
  const queryCategory = searchParams.get('category');
  const isBn = i18n.language === 'bn';

  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<SupportCategory>('Payment Issue');
  const [message, setMessage] = useState('');
  const [showModal, setShowModal] = useState(() => contract === 'incident');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ subject?: string; message?: string }>({});

  const isDirty = Boolean(subject.trim() || message.trim());

  const resetAndClose = () => {
    setSubject('');
    setMessage('');
    setErrors({});
    setShowModal(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isRestrictedOperationAllowed('support_ticket_write')) return;
    const nextErrors: { subject?: string; message?: string } = {};
    if (!subject.trim()) nextErrors.subject = t('requiredSubjectError');
    if (!message.trim()) nextErrors.message = t('requiredMessageError');
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    addSupportTicket({ subject: subject.trim(), category, message: message.trim() });
    setToastMsg(isBn ? 'সহায়তা টিকেট জমা হয়েছে' : 'Support ticket submitted');
    resetAndClose();
  };

  const modalTitle =
    contract === 'incident'
      ? isBn ? 'সমস্যা রিপোর্ট করুন' : 'Report an Issue'
      : isBn ? 'সহায়তা টিকেট তৈরি করুন' : 'Create Support Ticket';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 py-8 px-4 sm:px-6 lg:px-10">
      <div className="max-w-6xl mx-auto space-y-6">
        <PublicGuidanceNav activeSection={contract === 'user_guide' ? 'guides' : 'support'} />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <HelpCircle className="text-teal-700 dark:text-teal-400 shrink-0" size={26} />
              <span>{t('support')}</span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isBn
                ? 'ব্যবহার নির্দেশিকা, সচরাচর প্রশ্নোত্তর, শব্দকোষ এবং এনবিআর হেল্পলাইন ১৬৫৫৫ সহায়তা।'
                : 'Step-by-step guides, bilingual FAQs, official NBR links, and support tickets.'}
            </p>
          </div>
          <AppButton
            actionType="primary"
            size="small"
            previewRestricted={contract !== 'incident'}
            startIcon={<Plus size={16} />}
            onClick={() => setShowModal(true)}
            sx={{ borderRadius: '12px', px: 2, py: 1.25 }}
          >
            {contract === 'incident'
              ? isBn ? 'সমস্যা রিপোর্ট করুন' : 'Report an Issue'
              : isBn ? 'সহায়তা টিকেট খুলুন' : 'Open Support Ticket'}
          </AppButton>
        </div>

        <SupportContextBanner contract={contract} queryCategory={queryCategory} isBn={isBn} />

        {contract === 'user_guide' && (
          <div className="space-y-3">
            <UserGuidesWorkspace isBn={isBn} syncUrlParam />
            {queryCategory === 'security' && (
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3 text-xs">
                <span>
                  {isBn
                    ? 'পূর্ণ প্রোটোটাইপ সীমাবদ্ধতা, গোপনীয়তা নীতি এবং শর্তাবলি দেখুন।'
                    : 'Review complete privacy, terms, and demonstration boundaries.'}
                </span>
                <div className="flex flex-wrap gap-2">
                  <AppButton to="/security" actionType="secondary" surface="outlined" size="small">{isBn ? 'নিরাপত্তা' : 'Security'}</AppButton>
                  <AppButton to="/privacy" actionType="secondary" surface="outlined" size="small">{isBn ? 'গোপনীয়তা নীতি' : 'Privacy Policy'}</AppButton>
                  <AppButton to="/legal" actionType="secondary" surface="outlined" size="small">{isBn ? 'আইনি সীমাবদ্ধতা' : 'Legal & Demo Scope'}</AppButton>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="p-6 bg-teal-700 text-white rounded-2xl shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-lg font-bold">
              {isBn ? 'এনবিআর জাতীয় কল সেন্টার হেল্পলাইন' : 'NBR National Call Center Helpline'}
            </h3>
            <p className="text-xs text-teal-100">{t('needHelp')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="px-5 py-2.5 bg-white text-teal-900 rounded-xl font-bold text-lg flex items-center gap-2 font-mono shadow-sm">
              <PhoneCall size={18} /> {VERIFIED_NBR_HELPLINE}
            </div>
            <AppButton
              href={VERIFIED_NBR_PORTAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              actionType="secondary"
              surface="soft"
              size="small"
              endIcon={<ArrowUpRight size={14} />}
              sx={{ bgcolor: 'rgba(255,255,255,0.14)', color: '#ffffff' }}
            >
              {isBn ? 'এনবিআর পোর্টাল' : 'nbr.gov.bd'}
            </AppButton>
          </div>
        </div>

        <SupportFaqList />
      </div>

      {contract === 'incident' ? (
        <PublicIncidentReportDialog open={showModal} onClose={() => setShowModal(false)} />
      ) : (
        <AppDialog
          open={showModal}
          onClose={resetAndClose}
          title={modalTitle}
          maxWidth="md"
          responsiveBottomSheet
          isDirty={isDirty}
          id="support-ticket-dialog"
          actions={
            <div className="flex justify-end gap-3 w-full">
              <AppButton type="button" actionType="secondary" size="small" onClick={resetAndClose}>
                {t('cancel')}
              </AppButton>
              <AppButton type="submit" form="support-ticket-form" actionType="primary" size="small" previewRestricted>
                {t('save')}
              </AppButton>
            </div>
          }
        >
          <SupportTicketForm
            formId="support-ticket-form"
            subject={subject}
            category={category}
            message={message}
            errors={errors}
            onChangeSubject={(val) => {
              setSubject(val);
              if (errors.subject) setErrors((p) => ({ ...p, subject: undefined }));
            }}
            onChangeCategory={setCategory}
            onChangeMessage={(val) => {
              setMessage(val);
              if (errors.message) setErrors((p) => ({ ...p, message: undefined }));
            }}
            onSubmit={handleSubmit}
          />
        </AppDialog>
      )}

      <AppToast open={Boolean(toastMsg)} onClose={() => setToastMsg(null)} message={toastMsg} severity="success" />
    </div>
  );
};
