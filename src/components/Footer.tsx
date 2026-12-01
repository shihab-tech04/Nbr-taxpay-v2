import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  CONTENT_LAST_UPDATED,
  VERIFIED_NBR_HELPLINE,
  VERIFIED_NBR_PORTAL_URL,
} from '../shared/publicContent';

export const Footer: React.FC = () => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';

  const baseUrl = import.meta.env?.BASE_URL || '/';

  return (
    <footer className="bg-white dark:bg-slate-900 text-[#3e4b62] dark:text-slate-400 py-10 border-t border-[#dfe5ee] dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
        <div>
          <Link
            to="/"
            data-testid="footer-brand-link"
            aria-label={isBn ? 'সহজকর হোম পেজ' : 'Sohojkor Home'}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center gap-2.5 mb-3 rounded-md hover:opacity-90 transition-opacity focus-visible:outline-2 focus-visible:outline-[#2c5ead]"
          >
            <img
              src={`${baseUrl}branding/published/sohojkor-logo-v18.jpg`}
              alt="সহজকর — আমার করেই গড়ব স্বদেশ"
              onError={(e) => {
                const fallback = `${baseUrl}branding/korbritto-brand-locked.svg`;
                if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
              }}
              className="block h-10 w-auto object-contain rounded"
            />
          </Link>
          <p className="text-sm leading-relaxed text-[#5d697e] dark:text-slate-400">
            {isBn
              ? 'পরীক্ষামূলক নাগরিক পোর্টাল ইউআই। এটি সরকারি কর সেবা নয়; কোনো প্রকৃত অর্থ প্রদান বা দাখিল হয় না।'
              : 'Experimental citizen portal UI. Not an official tax service; no real payments or statutory submissions.'}
          </p>
        </div>

        <div>
          <h4 className="text-[#0f1d34] dark:text-white text-sm font-semibold mb-3">{isBn ? 'কর সেবাসমূহ' : 'Tax Services'}</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/all-taxes" className="hover:text-[#2c5ead] dark:hover:text-white transition-colors">{isBn ? 'রিটার্ন সহ কর (74)' : 'Tax with Return (74)'}</Link></li>
            <li><Link to="/all-taxes" className="hover:text-[#2c5ead] dark:hover:text-white transition-colors">{isBn ? 'অগ্রিম আয়কর (64)' : 'Advance Tax (64)'}</Link></li>
            <li><Link to="/travel-tax" className="hover:text-[#2c5ead] dark:hover:text-white transition-colors">{isBn ? 'ভ্রমণ কর (স্থল ও নৌ)' : 'Travel Tax (Land / Water)'}</Link></li>
            <li><Link to="/gift-tax" className="hover:text-[#2c5ead] dark:hover:text-white transition-colors">{isBn ? 'দানকর (Gift Tax)' : 'Gift Tax (দানকর)'}</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-[#0f1d34] dark:text-white text-sm font-semibold mb-3">{isBn ? 'করদাতা পোর্টাল' : 'Citizen Portals'}</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/dashboard" className="hover:text-[#2c5ead] dark:hover:text-white transition-colors">{isBn ? 'করদাতা ড্যাশবোর্ড' : 'Taxpayer Dashboard'}</Link></li>
            <li><Link to="/beneficiaries" className="hover:text-[#2c5ead] dark:hover:text-white transition-colors">{isBn ? 'বেনিফিশিয়ারি ব্যবস্থাপনা' : 'Beneficiary Management'}</Link></li>
            <li><Link to="/history" className="hover:text-[#2c5ead] dark:hover:text-white transition-colors">{isBn ? 'পেমেন্ট ইতিহাস ও রসিদ' : 'Payment History & Receipts'}</Link></li>
            <li><Link to="/drafts" className="hover:text-[#2c5ead] dark:hover:text-white transition-colors">{isBn ? 'সংরক্ষিত খসড়া' : 'Saved Payment Drafts'}</Link></li>
            <li><Link to="/certificates" className="hover:text-[#2c5ead] dark:hover:text-white transition-colors">{isBn ? 'পেমেন্ট ও কর সনদ' : 'Certificates & Receipts'}</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-[#0f1d34] dark:text-white text-sm font-semibold mb-3">{isBn ? 'সহায়তা ও নির্দেশিকা' : 'Support & Guidance'}</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/guides" className="hover:text-[#2c5ead] dark:hover:text-white transition-colors">{isBn ? 'ব্যবহার নির্দেশিকা (সকল সেবা)' : 'User Guides'}</Link></li>
            <li><Link to="/faq" className="hover:text-[#2c5ead] dark:hover:text-white transition-colors">{isBn ? 'প্রশ্নোত্তর ও শব্দকোষ' : 'FAQ & Glossary'}</Link></li>
            <li><Link to="/resources" className="hover:text-[#2c5ead] dark:hover:text-white transition-colors">{isBn ? 'সহায়তা ও সরকারি লিংক' : 'Help & Official Resources'}</Link></li>
            <li><Link to="/support" className="hover:text-[#2c5ead] dark:hover:text-white transition-colors">{isBn ? 'সহায়তা টিকেট' : 'Support Center'}</Link></li>
            <li><Link to="/corrections" className="hover:text-[#2c5ead] dark:hover:text-white transition-colors">{isBn ? 'চালান সংশোধনের আবেদন' : 'Challan Correction Request'}</Link></li>
            <li>
              <a href={VERIFIED_NBR_PORTAL_URL} target="_blank" rel="noopener noreferrer" className="text-[#2c5ead] dark:text-blue-400 hover:underline transition-colors">
                {isBn ? 'অফিশিয়াল এনবিআর পোর্টাল (nbr.gov.bd)' : 'Official NBR Portal (nbr.gov.bd)'}
              </a>
            </li>
            <li>
              <span className="text-[#1c3d70] dark:text-blue-300 font-medium">
                {isBn ? `এনবিআর জাতীয় হেল্পলাইন: ${VERIFIED_NBR_HELPLINE}` : `NBR National Helpline: ${VERIFIED_NBR_HELPLINE}`}
              </span>
            </li>
          </ul>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 pt-6 border-t border-[#dfe5ee] dark:border-slate-800 text-center text-sm text-[#5d697e] dark:text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p>
          {isBn
            ? `© ২০২৬ সহজকর সিটিজেন পোর্টাল। প্রোটোটাইপ পর্যালোচনা সংস্করণ · হালনাগাদ ${CONTENT_LAST_UPDATED}`
            : `© 2026 Sohojkor Cleanroom Citizen Portal. Prototype for engineering review · Updated ${CONTENT_LAST_UPDATED}`}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link to="/privacy" className="hover:text-[#0f1d34] dark:hover:text-white transition-colors">{isBn ? 'গোপনীয়তা নীতি' : 'Privacy Policy'}</Link>
          <span aria-hidden="true">·</span>
          <Link to="/terms" className="hover:text-[#0f1d34] dark:hover:text-white transition-colors">{isBn ? 'ব্যবহারের শর্তাবলি' : 'Terms of Service'}</Link>
          <span aria-hidden="true">·</span>
          <Link to="/security" className="hover:text-[#0f1d34] dark:hover:text-white transition-colors">{isBn ? 'নিরাপত্তা ও তথ্য সুরক্ষা' : 'Security'}</Link>
          <span aria-hidden="true">·</span>
          <Link to="/legal" className="hover:text-[#0f1d34] dark:hover:text-white transition-colors">{isBn ? 'আইনি ও প্রদর্শনী সীমাবদ্ধতা' : 'Legal & Demo Scope'}</Link>
        </div>
      </div>
    </footer>
  );
};
