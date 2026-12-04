import React from 'react';
import { useTranslation } from 'react-i18next';
import { formatYmdDisplay, maskTinForDisplay } from '../../../design-system/forms';
import { AppUnifiedPreviewTable } from '../../../design-system/tables';
import { maskSelectedPartyName } from '../../../shared/tinDisplay';
import { resolveGiftAssessmentYear } from '../giftTaxDate';
import { formatGiftTaka, getRelationshipLabel } from '../giftTaxLogic';
import {
  getGiftDeclaredRoleLabel,
  getGiftExemptionStatusDisplay,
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
  donor, donee, relationship, relationshipTag, giftDate, assessmentYear, declaredRole, claimExemption, calculation,
}) => {
  const { i18n } = useTranslation();
  const lang = i18n.language === 'bn' ? 'bn' : 'en';
  const isBn = lang === 'bn';
  const relSummary =
    relationship === 'Others' && relationshipTag.trim()
      ? `${getRelationshipLabel(relationship, lang)} · ${relationshipTag.trim()}`
      : getRelationshipLabel(relationship, lang);
  const donorZone = resolveDonorZoneCircleDisplay(donor, isBn);
  const doneeZone = resolveDonorZoneCircleDisplay(donee, isBn);
  const resolvedAy = resolveGiftAssessmentYear(assessmentYear, giftDate) ?? (isBn ? 'উপলব্ধ নয়' : 'Unavailable');
  const ratesText = calculation.appliedRates.length > 0 ? calculation.appliedRates.map((r) => `${r}%`).join(', ') : '0%';
  const exemptionStatusText = getGiftExemptionStatusDisplay(claimExemption, calculation.exemptionApplied, isBn);
  const maskedDonorName = maskSelectedPartyName(donor.name) || '—';
  const maskedDoneeName = maskSelectedPartyName(donee.name) || '—';
  const zoneCls = (verified: boolean) =>
    `font-semibold ${verified ? 'text-citizen-text dark:text-white' : 'text-amber-700 dark:text-amber-300'}`;

  return (
    <div className="divide-y divide-citizen-border dark:divide-slate-800">
      <AppUnifiedPreviewTable variant="columnar" ariaLabel={isBn ? 'দাতা ও গ্রহীতার তথ্য' : 'Donor and donee information'}>
        <thead>
          <tr>
            <th scope="col">{isBn ? 'তথ্য' : 'Field'}</th>
            <th scope="col">{isBn ? 'দাতা' : 'Donor'}</th>
            <th scope="col">{isBn ? 'গ্রহীতা' : 'Donee'}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">{isBn ? 'মাস্ককৃত নাম' : 'Masked name'}</th>
            <td data-testid="gift-preview-donor-name" className="font-semibold text-citizen-text dark:text-white">{maskedDonorName}</td>
            <td data-testid="gift-preview-donee-name" className="font-semibold text-citizen-text dark:text-white">{maskedDoneeName}</td>
          </tr>
          <tr>
            <th scope="row">{isBn ? 'মাস্ককৃত টিআইএন' : 'Masked TIN'}</th>
            <td data-testid="gift-preview-donor" className="font-mono font-semibold text-citizen-text dark:text-white">{maskTinForDisplay(donor.tin)}</td>
            <td data-testid="gift-preview-donee" className="font-mono font-semibold text-citizen-text dark:text-white">{maskTinForDisplay(donee.tin)}</td>
          </tr>
          <tr>
            <th scope="row">{isBn ? 'কর অঞ্চল' : 'Tax zone'}</th>
            <td data-testid="gift-preview-donor-zone" className={zoneCls(donorZone.zoneVerified)}>{donorZone.zoneText}</td>
            <td data-testid="gift-preview-donee-zone" className={zoneCls(doneeZone.zoneVerified)}>{doneeZone.zoneText}</td>
          </tr>
          <tr>
            <th scope="row">{isBn ? 'কর সার্কেল' : 'Tax circle'}</th>
            <td data-testid="gift-preview-donor-circle" className={zoneCls(donorZone.circleVerified)}>{donorZone.circleText}</td>
            <td data-testid="gift-preview-donee-circle" className={zoneCls(doneeZone.circleVerified)}>{doneeZone.circleText}</td>
          </tr>
        </tbody>
      </AppUnifiedPreviewTable>

      <AppUnifiedPreviewTable variant="kv" ariaLabel={isBn ? 'দানের তথ্য' : 'Gift information'}>
        <tbody>
          <tr>
            <th scope="row">{isBn ? 'দানের তারিখ' : 'Date of gift'}</th>
            <td data-testid="gift-preview-date" className="text-right font-mono font-semibold">{formatYmdDisplay(giftDate, lang)}</td>
          </tr>
          <tr>
            <th scope="row">{isBn ? 'প্রাক্কলিত করবর্ষ (নমুনা AY)' : 'Sample Assessment Year'}</th>
            <td data-testid="gift-preview-ay" className="text-right font-mono font-semibold">{resolvedAy}</td>
          </tr>
          <tr>
            <th scope="row">{isBn ? 'ট্যাগ / সম্পর্ক' : 'Tag / Relationship'}</th>
            <td data-testid="gift-preview-relationship" className="text-right font-semibold">{relSummary}</td>
          </tr>
          <tr>
            <th scope="row">{isBn ? 'দানের পরিমাণ' : 'Gift amount'}</th>
            <td data-testid="gift-preview-gift-amount" className="text-right font-mono font-semibold">৳ {formatGiftTaka(calculation.giftAmount)}</td>
          </tr>
          <tr>
            <th scope="row">{isBn ? 'ঘোষিত ভূমিকা' : 'Declared Role'}</th>
            <td data-testid="gift-preview-declared-role" className="text-right font-semibold">{getGiftDeclaredRoleLabel(declaredRole, isBn)}</td>
          </tr>
          <tr>
            <th scope="row">{isBn ? 'কর দায় যার উপর' : 'Tax liability belongs to'}</th>
            <td className="text-right font-semibold">{isBn ? `দাতা (${maskedDonorName})` : `Donor (${maskedDonorName})`}</td>
          </tr>
          <tr>
            <th scope="row">{isBn ? 'মাধ্যম (চালানের ২য় কলাম)' : 'Through (challan column 2)'}</th>
            <td className="text-right font-semibold">{maskedDoneeName}</td>
          </tr>
          <tr>
            <th scope="row">{isBn ? 'যার পক্ষে (চালানের ৩য় কলাম)' : 'On Behalf Of (challan column 3)'}</th>
            <td className="text-right font-semibold">{maskedDonorName}</td>
          </tr>
        </tbody>
      </AppUnifiedPreviewTable>

      <AppUnifiedPreviewTable variant="kv" ariaLabel={isBn ? 'কর হিসাব' : 'Tax calculation'}>
        <tbody>
          <tr>
            <th scope="row">{isBn ? 'অব্যাহতি অবস্থা' : 'Exemption Status'}</th>
            <td data-testid="gift-preview-exemption-status" className="text-right font-semibold text-purple-800 dark:text-purple-300">
              <span data-testid="gift-exemption-preview">{exemptionStatusText}</span>
            </td>
          </tr>
          <tr>
            <th scope="row">{isBn ? 'মৌলিক অব্যাহতি সীমা' : 'Exempt Allowance Limit'}</th>
            <td className="text-right font-mono font-semibold">৳ {formatGiftTaka(calculation.allowanceLimit)}</td>
          </tr>
          <tr>
            <th scope="row">{isBn ? 'প্রকৃত অব্যাহতিপ্রাপ্ত পরিমাণ' : 'Actual Exempted Amount'}</th>
            <td data-testid="gift-preview-actual-exempted" className="text-right font-mono font-semibold text-emerald-700 dark:text-emerald-400">
              ৳ {formatGiftTaka(calculation.actualExemptedAmount)}
            </td>
          </tr>
          <tr>
            <th scope="row">{isBn ? 'করযোগ্য পরিমাণ' : 'Taxable Amount'}</th>
            <td data-testid="gift-preview-taxable" className="text-right font-mono font-semibold">৳ {formatGiftTaka(calculation.taxableAmount)}</td>
          </tr>
          <tr>
            <th scope="row">{isBn ? 'প্রযোজ্য করের হার' : 'Applied Tax Rates'}</th>
            <td data-testid="gift-preview-rates" className="text-right font-mono font-semibold">{ratesText}</td>
          </tr>
        </tbody>
      </AppUnifiedPreviewTable>

      <p data-testid="gift-preview-metadata-notice" className="px-4 py-2.5 text-sm text-citizen-muted m-0 bg-citizen-surface-subtle dark:bg-slate-800/40 dark:text-slate-300">
        {isBn
          ? 'কর অঞ্চল ও সার্কেল যাচাইকৃত করদাতা প্রোফাইলে থাকলে প্রদর্শিত হয়; করবর্ষ নির্ধারিত দান তারিখ থেকে প্রাক্কলিত।'
          : 'Tax zone and circle appear only when available from verified taxpayer data; assessment year is projected from the gift date.'}
      </p>
    </div>
  );
};
