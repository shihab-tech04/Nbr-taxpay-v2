import React from 'react';
import { useTranslation } from 'react-i18next';
import { formatYmdDisplay, maskTinForDisplay } from '../../../design-system/forms';
import { resolveGiftAssessmentYear } from '../giftTaxDate';
import { formatGiftTaka, getRelationshipLabel } from '../giftTaxLogic';
import {
  getGiftDeclaredRoleLabel,
  resolveDonorZoneCircleDisplay,
  type GiftDeclaredRole,
} from '../giftTaxRelationshipEligibility';
import type { GiftPartyRecord, GiftRelationship, GiftTaxCalculation } from '../giftTaxTypes';

interface GiftTaxPreviewTableProps {
  donor: GiftPartyRecord;
  donee: GiftPartyRecord;
  relationship: GiftRelationship;
  relationshipTag: string;
  giftDate: string;
  assessmentYear?: string;
  declaredRole: GiftDeclaredRole;
  claimExemption: boolean;
  calculation: GiftTaxCalculation;
}

export const GiftTaxPreviewTable: React.FC<GiftTaxPreviewTableProps> = ({
  donor,
  donee,
  relationship,
  relationshipTag,
  giftDate,
  assessmentYear,
  declaredRole,
  claimExemption,
  calculation,
}) => {
  const { i18n } = useTranslation();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const isBn = lang === 'bn';
  const relSummary =
    relationship === 'Others' && relationshipTag.trim()
      ? `${getRelationshipLabel(relationship, lang)} · ${relationshipTag.trim()}`
      : getRelationshipLabel(relationship, lang);
  const { zoneText, zoneVerified, circleText, circleVerified } = resolveDonorZoneCircleDisplay(donor, isBn);
  const resolvedAy = resolveGiftAssessmentYear(assessmentYear, giftDate);
  const ratesText = calculation.appliedRates.length > 0 ? calculation.appliedRates.map((r) => `${r}%`).join(', ') : '0%';
  const exemptionStatusText = calculation.exemptionApplied
    ? (isBn ? 'দাবিকৃত ও নিশ্চিতকৃত (সম্পূর্ণ অব্যাহতি)' : 'Claimed & Confirmed (Exemption Applied)')
    : claimExemption
      ? (isBn ? 'দাবিকৃত (নিশ্চিতকরণ অসম্পূর্ণ)' : 'Claimed (Not Confirmed)')
      : (isBn ? 'দাবি করা হয়নি (সাধারণ সীমা প্রযোজ্য)' : 'Not Claimed (Basic Allowance Only)');

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse">
        <tbody className="divide-y divide-[#e4eaf3] dark:divide-slate-800">
          <tr>
            <th className="w-[42%] px-4 py-3 text-left font-semibold text-[#566982] dark:text-slate-400 align-top">
              {isBn ? 'দাতা (যার পক্ষে — চালানের ৩য় কলাম)' : 'Donor (On Behalf Of — challan column 3)'}
            </th>
            <td className="px-4 py-3 text-right font-semibold text-[#1a2b47] dark:text-white">
              {donor.name} <span className="font-mono font-normal text-[#566982] dark:text-slate-400">({maskTinForDisplay(donor.tin)})</span>
            </td>
          </tr>
          <tr>
            <th className="px-4 py-3 text-left font-semibold text-[#566982] dark:text-slate-400">{isBn ? 'দাতার অঞ্চল' : 'Donor Zone'}</th>
            <td className={`px-4 py-3 text-right font-semibold ${zoneVerified ? 'text-[#1a2b47] dark:text-white' : 'text-amber-700 dark:text-amber-300'}`} data-testid="gift-preview-donor-zone">{zoneText}</td>
          </tr>
          <tr>
            <th className="px-4 py-3 text-left font-semibold text-[#566982] dark:text-slate-400">{isBn ? 'দাতার সার্কেল' : 'Donor Circle'}</th>
            <td className={`px-4 py-3 text-right font-semibold ${circleVerified ? 'text-[#1a2b47] dark:text-white' : 'text-amber-700 dark:text-amber-300'}`} data-testid="gift-preview-donor-circle">{circleText}</td>
          </tr>
          <tr>
            <th className="px-4 py-3 text-left font-semibold text-[#566982] dark:text-slate-400 align-top">
              {isBn ? 'গ্রহীতা (মাধ্যম — চালানের ২য় কলাম)' : 'Donee (Through — challan column 2)'}
            </th>
            <td className="px-4 py-3 text-right font-semibold text-[#1a2b47] dark:text-white">
              {donee.name} <span className="font-mono font-normal text-[#566982] dark:text-slate-400">({maskTinForDisplay(donee.tin)})</span>
            </td>
          </tr>
          <tr>
            <th className="px-4 py-3 text-left font-semibold text-[#566982] dark:text-slate-400">{isBn ? 'ট্যাগ / সম্পর্ক' : 'Tag / Relationship'}</th>
            <td className="px-4 py-3 text-right font-semibold text-[#1a2b47] dark:text-white">{relSummary}</td>
          </tr>
          <tr>
            <th className="px-4 py-3 text-left font-semibold text-[#566982] dark:text-slate-400">{isBn ? 'ঘোষিত ভূমিকা' : 'Declared Role'}</th>
            <td className="px-4 py-3 text-right font-semibold text-[#1a2b47] dark:text-white" data-testid="gift-preview-declared-role">{getGiftDeclaredRoleLabel(declaredRole, isBn)}</td>
          </tr>
          <tr>
            <th className="px-4 py-3 text-left font-semibold text-[#566982] dark:text-slate-400">{isBn ? 'দানের পরিমাণ' : 'Gift amount'}</th>
            <td className="px-4 py-3 text-right font-mono font-semibold text-[#1a2b47] dark:text-white">৳ {formatGiftTaka(calculation.giftAmount)}</td>
          </tr>
          <tr>
            <th className="px-4 py-3 text-left font-semibold text-[#566982] dark:text-slate-400">{isBn ? 'দানের তারিখ' : 'Date of gift'}</th>
            <td className="px-4 py-3 text-right font-mono font-semibold text-[#1a2b47] dark:text-white">{formatYmdDisplay(giftDate, lang)}</td>
          </tr>
          <tr>
            <th className="px-4 py-3 text-left font-semibold text-[#566982] dark:text-slate-400">{isBn ? 'প্রাক্কলিত করবর্ষ (নমুনা AY)' : 'Sample Assessment Year'}</th>
            <td className="px-4 py-3 text-right font-mono font-semibold text-[#1a2b47] dark:text-white" data-testid="gift-preview-ay">{resolvedAy}</td>
          </tr>
          <tr>
            <th className="px-4 py-3 text-left font-semibold text-[#566982] dark:text-slate-400">{isBn ? 'অব্যাহতি অবস্থা' : 'Exemption Status'}</th>
            <td className="px-4 py-3 text-right font-semibold text-[#6c3e9e] dark:text-purple-300" data-testid="gift-preview-exemption-status">{exemptionStatusText}</td>
          </tr>
          <tr>
            <th className="px-4 py-3 text-left font-semibold text-[#566982] dark:text-slate-400">{isBn ? 'মৌলিক অব্যাহতি সীমা' : 'Exempt Allowance Limit'}</th>
            <td className="px-4 py-3 text-right font-mono font-semibold text-slate-700 dark:text-slate-300">৳ {formatGiftTaka(calculation.allowanceLimit)}</td>
          </tr>
          <tr>
            <th className="px-4 py-3 text-left font-semibold text-[#566982] dark:text-slate-400">{isBn ? 'প্রকৃত অব্যাহতিপ্রাপ্ত পরিমাণ' : 'Actual Exempted Amount'}</th>
            <td className="px-4 py-3 text-right font-mono font-semibold text-emerald-700 dark:text-emerald-400" data-testid="gift-preview-actual-exempted">৳ {formatGiftTaka(calculation.actualExemptedAmount)}</td>
          </tr>
          <tr>
            <th className="px-4 py-3 text-left font-semibold text-[#566982] dark:text-slate-400">{isBn ? 'করযোগ্য পরিমাণ' : 'Taxable Amount'}</th>
            <td className="px-4 py-3 text-right font-mono font-semibold text-[#1a2b47] dark:text-white" data-testid="gift-preview-taxable">৳ {formatGiftTaka(calculation.taxableAmount)}</td>
          </tr>
          <tr>
            <th className="px-4 py-3 text-left font-semibold text-[#566982] dark:text-slate-400">{isBn ? 'প্রযোজ্য করের হার' : 'Applied Tax Rates'}</th>
            <td className="px-4 py-3 text-right font-mono font-semibold text-[#1a2b47] dark:text-white" data-testid="gift-preview-rates">{ratesText}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};
