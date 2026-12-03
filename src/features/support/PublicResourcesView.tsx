import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight, LifeBuoy, PhoneCall, ShieldCheck } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import {
  OFFICIAL_RESOURCES,
  RESOURCE_SECURITY_CHECKLIST,
  SUPPORT_CONTACTS,
  pickText,
} from '../../shared/publicContent';
import { PublicGuidanceNav } from './components/PublicGuidanceNav';

export const PublicResourcesView: React.FC = () => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 py-8 px-4 sm:px-6 lg:px-10">
      <div className="max-w-5xl mx-auto space-y-6">
        <PublicGuidanceNav activeSection="resources" />

        <header className="space-y-1.5 border-b border-slate-200 dark:border-slate-800 pb-4">
          <h1 className="taxpay-type-h1 font-bold flex items-center gap-2">
            <LifeBuoy className="text-[#2c5ead] dark:text-blue-400 shrink-0" size={26} />
            <span>{isBn ? 'সহায়তা যোগাযোগ ও যাচাইকৃত সরকারি লিংক' : 'Help Contacts & Verified Official NBR Resources'}</span>
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {isBn
              ? 'শুধুমাত্র যাচাইকৃত জাতীয় রাজস্ব বোর্ডের যোগাযোগ মাধ্যম ও পোর্টাল নির্দেশিকা—কোনো অনুমানভিত্তিক বা অযাচাইকৃত ঠিকানা এখানে প্রদর্শিত হয় না।'
              : 'Verified public helpline details and official NBR resource links only. Unverified government emails, phone lines, or portals are intentionally omitted.'}
          </p>
        </header>

        <section data-testid="verified-support-contacts" className="space-y-3">
          {SUPPORT_CONTACTS.map((contact) => (
            <div
              key={contact.id}
              className="p-6 rounded-2xl bg-[#2c5ead] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <h2 className="taxpay-type-h2 font-bold">{pickText(contact.title, isBn)}</h2>
                <p className="text-sm text-blue-100 leading-relaxed">{pickText(contact.description, isBn)}</p>
              </div>
              <div className="px-5 py-3 rounded-xl bg-white text-[#1c3d70] font-bold text-lg font-mono inline-flex items-center gap-2 self-start sm:self-center shrink-0">
                <PhoneCall size={18} />
                <span>{contact.value}</span>
              </div>
            </div>
          ))}
        </section>

        <section data-testid="verified-official-resources" className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {OFFICIAL_RESOURCES.map((item) => (
            <article
              key={item.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {pickText(item.title, isBn)}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {pickText(item.description, isBn)}
                </p>
                <p className="text-sm font-mono text-[#2c5ead] dark:text-blue-300">
                  {pickText(item.verifiedNote, isBn)}
                </p>
              </div>
              <div>
                {item.external ? (
                  <AppButton
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    actionType="primary"
                    size="small"
                    endIcon={<ArrowUpRight size={14} />}
                    data-testid={`resource-link-${item.id}`}
                  >
                    {isBn ? 'অফিশিয়াল এনবিআর পোর্টাল খুলুন' : 'Visit Official NBR Portal'}
                  </AppButton>
                ) : (
                  <AppButton
                    to={item.url}
                    actionType="secondary"
                    surface="outlined"
                    size="small"
                    endIcon={<ArrowUpRight size={14} />}
                    data-testid={`resource-link-${item.id}`}
                  >
                    {isBn ? 'পাতা খুলুন' : 'Open Section'}
                  </AppButton>
                )}
              </div>
            </article>
          ))}
        </section>

        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h2 className="text-sm font-bold flex items-center gap-2 text-slate-900 dark:text-white">
            <ShieldCheck size={16} className="text-[#2c5ead] dark:text-blue-400" />
            <span>{isBn ? 'নাগরিক নিরাপত্তা নির্দেশনা' : 'Verification & Safety Checklist'}</span>
          </h2>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {RESOURCE_SECURITY_CHECKLIST.map((line, idx) => (
              <li key={idx}>{pickText(line, isBn)}</li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
};
