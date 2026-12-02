import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  CONTENT_LAST_UPDATED,
  VERIFIED_NBR_HELPLINE,
  VERIFIED_NBR_PORTAL_URL,
} from '../shared/publicContent';
import {
  CitizenFooterBrand,
  CitizenFooterLegalBar,
  CitizenFooterLinkSection,
} from './shell/CitizenFooterPrimitives';

export const Footer: React.FC = () => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';

  return (
    <footer className="bg-white dark:bg-slate-900 text-[#3e4b62] dark:text-slate-400 py-10 border-t border-[#dfe5ee] dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
        <div>
          <CitizenFooterBrand
            isBn={isBn}
            useRouterLink
            linkTestId="footer-brand-link"
            logoTestId="footer-sohojkor-logo"
            linkClassName="inline-flex items-center gap-2.5 mb-3 hover:opacity-90 transition-opacity"
            logoClassName="block h-10 w-auto object-contain rounded"
          />
          <p className="text-sm leading-relaxed text-[#5d697e] dark:text-slate-400">
            {isBn
              ? 'পরীক্ষামূলক নাগরিক পোর্টাল ইউআই। এটি সরকারি কর সেবা নয়; কোনো প্রকৃত অর্থ প্রদান বা দাখিল হয় না।'
              : 'Experimental citizen portal UI. Not an official tax service; no real payments or statutory submissions.'}
          </p>
        </div>

        <CitizenFooterLinkSection
          title={isBn ? 'কর সেবাসমূহ' : 'Tax Services'}
          items={[
            { to: '/all-taxes', label: isBn ? 'রিটার্ন সহ কর (74)' : 'Tax with Return (74)' },
            { to: '/all-taxes', label: isBn ? 'অগ্রিম আয়কর (64)' : 'Advance Tax (64)' },
            { to: '/travel-tax', label: isBn ? 'ভ্রমণ কর (স্থল ও নৌ)' : 'Travel Tax (Land / Water)' },
            { to: '/gift-tax', label: isBn ? 'দানকর (Gift Tax)' : 'Gift Tax (দানকর)' },
          ]}
        />

        <CitizenFooterLinkSection
          title={isBn ? 'করদাতা পোর্টাল' : 'Citizen Portals'}
          items={[
            { to: '/dashboard', label: isBn ? 'করদাতা ড্যাশবোর্ড' : 'Taxpayer Dashboard' },
            { to: '/beneficiaries', label: isBn ? 'বেনিফিশিয়ারি ব্যবস্থাপনা' : 'Beneficiary Management' },
            { to: '/history', label: isBn ? 'পেমেন্ট ইতিহাস ও রসিদ' : 'Payment History & Receipts' },
            { to: '/drafts', label: isBn ? 'সংরক্ষিত খসড়া' : 'Saved Payment Drafts' },
            { to: '/certificates', label: isBn ? 'পেমেন্ট ও কর সনদ' : 'Certificates & Receipts' },
          ]}
        />

        <CitizenFooterLinkSection
          title={isBn ? 'সহায়তা ও নির্দেশিকা' : 'Support & Guidance'}
          items={[
            { to: '/guides', label: isBn ? 'ব্যবহার নির্দেশিকা (সকল সেবা)' : 'User Guides' },
            { to: '/faq', label: isBn ? 'প্রশ্নোত্তর ও শব্দকোষ' : 'FAQ & Glossary' },
            { to: '/resources', label: isBn ? 'সহায়তা ও সরকারি লিংক' : 'Help & Official Resources' },
            { to: '/support', label: isBn ? 'সহায়তা টিকেট' : 'Support Center' },
            { to: '/corrections', label: isBn ? 'চালান সংশোধনের আবেদন' : 'Challan Correction Request' },
            { href: VERIFIED_NBR_PORTAL_URL, label: isBn ? 'অফিশিয়াল এনবিআর পোর্টাল (nbr.gov.bd)' : 'Official NBR Portal (nbr.gov.bd)' },
            { label: 'helpline', note: isBn ? `এনবিআর জাতীয় হেল্পলাইন: ${VERIFIED_NBR_HELPLINE}` : `NBR National Helpline: ${VERIFIED_NBR_HELPLINE}` },
          ]}
        />
      </div>

      <CitizenFooterLegalBar
        copyright={
          isBn
            ? `© ২০২৬ সহজকর সিটিজেন পোর্টাল। প্রোটোটাইপ পর্যালোচনা সংস্করণ · হালনাগাদ ${CONTENT_LAST_UPDATED}`
            : `© 2026 Sohojkor Cleanroom Citizen Portal. Prototype for engineering review · Updated ${CONTENT_LAST_UPDATED}`
        }
        links={[
          { to: '/privacy', label: isBn ? 'গোপনীয়তা নীতি' : 'Privacy Policy' },
          { to: '/terms', label: isBn ? 'ব্যবহারের শর্তাবলি' : 'Terms of Service' },
          { to: '/security', label: isBn ? 'নিরাপত্তা ও তথ্য সুরক্ষা' : 'Security' },
          { to: '/legal', label: isBn ? 'আইনি ও প্রদর্শনী সীমাবদ্ধতা' : 'Legal & Demo Scope' },
        ]}
      />
    </footer>
  );
};

