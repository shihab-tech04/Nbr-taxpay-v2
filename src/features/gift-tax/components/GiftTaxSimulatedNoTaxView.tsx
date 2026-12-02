import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, FileText, Info, RotateCcw } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import { formatYmdDisplay, maskTinForDisplay } from '../../../design-system/forms';
import { resolveGiftAssessmentYear } from '../giftTaxDate';
import { formatGiftTaka, getRelationshipLabel } from '../giftTaxLogic';
import {
  getGiftDeclaredRoleLabel,
  resolveDonorZoneCircleDisplay,
  type GiftDeclaredRole,
} from '../giftTaxRelationshipEligibility';
import type { GiftPartyRecord, GiftRelationship, GiftTaxCalculation } from '../giftTaxTypes';

interface GiftTaxSimulatedNoTaxViewProps {
  donor: GiftPartyRecord;
  donee: GiftPartyRecord;
  relationship: GiftRelationship;
  relationshipTag: string;
  giftDate: string;
  assessmentYear?: string;
  declaredRole?: GiftDeclaredRole;
  remarks: string;
  calculation: GiftTaxCalculation;
  onViewSampleCertificate?: () => void;
  onBackToPreview: () => void;
  onStartAnother: () => void;
  onClose: () => void;
}

export const GiftTaxSimulatedNoTaxView: React.FC<GiftTaxSimulatedNoTaxViewProps> = ({
  donor,
  donee,
  relationship,
  relationshipTag,
  giftDate,
  assessmentYear,
  declaredRole = 'donor',
  remarks,
  calculation,
  onViewSampleCertificate,
  onBackToPreview,
  onStartAnother,
  onClose,
}) => {
  const { i18n } = useTranslation();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const isBn = lang === 'bn';
  const relSummary =
    relationship === 'Others' && relationshipTag.trim()
      ? `${getRelationshipLabel(relationship, lang)} · ${relationshipTag.trim()}`
      : getRelationshipLabel(relationship, lang);
  const { zoneText, circleText } = resolveDonorZoneCircleDisplay(donor, isBn);
  const resolvedAy = resolveGiftAssessmentYear(assessmentYear, giftDate) ?? (isBn ? 'উপলব্ধ নয়' : 'Unavailable');

  return (
    <section data-testid="gift-simulated-no-tax-view" className="space-y-5">
      <div className="rounded-xl border border-[#d6c8eb] dark:border-purple-900 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-4 bg-[#f8f5fc] dark:bg-purple-950/30 border-b border-[#e4dbf0] dark:border-purple-900 flex items-start gap-3">
          <Info size={24} className="shrink-0 mt-0.5 text-[#6c3e9e] dark:text-purple-300" />
          <div className="space-y-1">
            <span className="inline-block px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-900/60 text-[#5b3286] dark:text-purple-200 text-sm font-mono font-bold">
              SIMULATED_NO_TAX
            </span>
            <h2 className="text-lg font-bold text-[#17243c] dark:text-white m-0">
              {isBn ? 'শূন্য-কর সিমুলেটেড পর্যালোচনা — কোনো লেনদেন তৈরি হয়নি' : 'Simulated No-Tax Review — No Financial Record Created'}
            </h2>
            <p className="text-sm text-[#526880] dark:text-slate-300 m-0 leading-relaxed">
              {calculation.exemptionApplied
                ? (isBn
                  ? `নিশ্চিতকৃত নিকট-পরিবার অব্যাহতির কারণে ৳ ${formatGiftTaka(calculation.actualExemptedAmount)} অব্যাহতিপ্রাপ্ত হয়েছে এবং আনুমানিক কর ৳ ০। এটি কেবল একটি গণনা পর্যালোচনা।`
                  : `Confirmed close-family exemption applied (৳ ${formatGiftTaka(calculation.actualExemptedAmount)} exempted; ৳0 estimated tax). This is a non-binding calculation review only.`)
                : (isBn
                  ? 'দানের মূল্য ২০,০০০ টাকার অব্যাহতি সীমার মধ্যে থাকায় আনুমানিক কর ৳ ০। এটি কেবল একটি গণনা পর্যালোচনা।'
                  : 'Gift value falls within the ৳20,000 annual allowance (৳0 estimated tax). This is a non-binding calculation review only.')}
            </p>
          </div>
        </div>

        <dl className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm m-0 border-b border-[#e4eaf2] dark:border-slate-800">
          <div>
            <dt className="text-slate-500">{isBn ? 'দাতা (যার পক্ষে / On Behalf Of)' : 'Donor (On Behalf Of)'}</dt>
            <dd className="font-semibold text-[#17243c] dark:text-white m-0 mt-0.5">{donor.name} ({maskTinForDisplay(donor.tin)})</dd>
          </div>
          <div>
            <dt className="text-slate-500">{isBn ? 'দাতার অঞ্চল ও সার্কেল' : 'Donor Zone & Circle'}</dt>
            <dd className="font-medium text-[#17243c] dark:text-white m-0 mt-0.5">{zoneText} · {circleText}</dd>
          </div>
          <div>
            <dt className="text-slate-500">{isBn ? 'গ্রহীতা (মাধ্যম / Through)' : 'Donee (Through)'}</dt>
            <dd className="font-semibold text-[#17243c] dark:text-white m-0 mt-0.5">{donee.name} ({maskTinForDisplay(donee.tin)}) · {relSummary}</dd>
          </div>
          <div>
            <dt className="text-slate-500">{isBn ? 'ঘোষিত ভূমিকা ও নমুনা করবর্ষ' : 'Declared Role & Sample AY'}</dt>
            <dd className="font-medium text-[#17243c] dark:text-white m-0 mt-0.5">{getGiftDeclaredRoleLabel(declaredRole, isBn)} · <span className="font-mono">{resolvedAy}</span></dd>
          </div>
          <div>
            <dt className="text-slate-500">{isBn ? 'ঘোষিত দানের মূল্য ও তারিখ' : 'Gift Value & Date'}</dt>
            <dd className="font-mono font-semibold text-[#17243c] dark:text-white m-0 mt-0.5">৳ {formatGiftTaka(calculation.giftAmount)} · {formatYmdDisplay(giftDate, lang)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">{isBn ? 'অব্যাহতিপ্রাপ্ত / করযোগ্য / আনুমানিক কর' : 'Actual Exempted / Taxable / Tax'}</dt>
            <dd className="font-mono font-bold text-[#6c3e9e] dark:text-purple-300 m-0 mt-0.5">
              ৳ {formatGiftTaka(calculation.actualExemptedAmount)} / ৳ {formatGiftTaka(calculation.taxableAmount)} / ৳ 0 (0%)
            </dd>
          </div>

          {remarks.length > 0 && (
            <div className="sm:col-span-2">
              <dt className="text-slate-500">{isBn ? 'মন্তব্য' : 'Remarks'}</dt>
              <dd className="font-medium text-[#17243c] dark:text-white m-0 mt-0.5 whitespace-pre-wrap break-words">{remarks}</dd>
            </div>
          )}
        </dl>

        <div
          data-testid="gift-no-tax-non-record-notice"
          className="mx-5 my-4 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-sm text-amber-900 dark:text-amber-200 leading-relaxed"
        >
          {isBn
            ? 'কোনো পেমেন্ট লেনদেন, সরকারি চালান, ব্যাংক রেফারেন্স, রসিদ, কর ক্রেডিট, সনদ, ইতিহাস এন্ট্রি বা বিজ্ঞপ্তি তৈরি করা হয়নি।'
            : 'No payment transaction, challan, bank reference, official receipt, tax credit, certificate, history entry, or payment notification was created.'}
        </div>

        <div className="px-5 pb-5 flex flex-wrap items-center gap-3">
          {onViewSampleCertificate && (
            <AppButton actionType="secondary" surface="outlined" startIcon={<FileText size={15} />} onClick={onViewSampleCertificate} data-testid="gift-tax-sample-certificate-action">
              {isBn ? 'নমুনা সনদ দেখুন' : 'View sample certificate'}
            </AppButton>
          )}
          <AppButton actionType="secondary" startIcon={<ArrowLeft size={15} />} onClick={onBackToPreview} data-testid="gift-no-tax-back-btn">
            {isBn ? 'চূড়ান্ত পর্যালোচনায় ফিরুন' : 'Back to Final Preview'}
          </AppButton>
          <AppButton actionType="secondary" surface="outlined" startIcon={<RotateCcw size={15} />} onClick={onStartAnother} data-testid="gift-no-tax-reset-btn">
            {isBn ? 'নতুন হিসাব শুরু করুন' : 'Start Another Estimate'}
          </AppButton>
          <AppButton actionType="primary" onClick={onClose} data-testid="gift-no-tax-close-btn" sx={{ ml: 'auto' }}>
            {isBn ? 'বন্ধ করুন' : 'Close'}
          </AppButton>
        </div>
      </div>
    </section>
  );
};
