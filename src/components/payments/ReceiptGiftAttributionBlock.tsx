import React from 'react';
import { useTranslation } from 'react-i18next';
import type { GiftDetails } from '../../types/giftTax';
import { formatTakaAmount } from './transactionDisplayUtils';

interface ReceiptGiftAttributionBlockProps {
  giftDetails: GiftDetails;
}

export const ReceiptGiftAttributionBlock: React.FC<ReceiptGiftAttributionBlockProps> = ({ giftDetails }) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n?.language === 'bn';
  const notVerified = isBn ? 'যাচাইকৃত নয়' : 'Not verified';
  const roleLabel =
    giftDetails.declaredRole === 'facilitator'
      ? (isBn ? 'সহায়তাকারী (ফ্যাসিলিটেটর)' : 'Facilitator')
      : (isBn ? 'দাতা (স্বয়ং)' : 'Donor');
  const hasDescription = Boolean(giftDetails.description?.trim());
  const ratesText =
    giftDetails.appliedRates && giftDetails.appliedRates.length > 0
      ? giftDetails.appliedRates.map((r) => `${r}%`).join(', ')
      : undefined;

  return (
    <div data-testid="receipt-gift-attribution" className="p-3 bg-[#eaf2ff] dark:bg-blue-950/30 rounded-lg border border-[#cfe0f8] dark:border-blue-800 text-sm grid grid-cols-1 sm:grid-cols-2 gap-2">
      <div>
        <span className="font-semibold text-[#1c3d70] dark:text-blue-200 block">
          {isBn ? 'ক্রেডিট ও পক্ষভুক্তি (দাতা / On Behalf Of)' : 'Credit Attribution & On Behalf Of (Donor)'}
        </span>
        <span className="text-slate-700 dark:text-slate-300 font-mono">
          {giftDetails.onBehalfOfName} ({giftDetails.onBehalfOfTin})
        </span>
      </div>
      <div>
        <span className="font-semibold text-[#1c3d70] dark:text-blue-200 block">
          {isBn ? 'যার মাধ্যমে (গ্রহীতা / Through)' : 'Through (Donee & Relationship)'}
        </span>
        <span className="text-slate-700 dark:text-slate-300 font-mono">
          {giftDetails.throughName} ({giftDetails.throughTin}) · {giftDetails.relationshipTag}
        </span>
      </div>
      <div>
        <span className="font-semibold text-[#1c3d70] dark:text-blue-200 block">
          {isBn ? 'দাতার অঞ্চল ও সার্কেল' : 'Donor Zone & Circle'}
        </span>
        <span className="text-slate-700 dark:text-slate-300">
          {giftDetails.donorZone?.trim() || notVerified} · {giftDetails.donorCircle?.trim() || notVerified}
        </span>
      </div>
      <div>
        <span className="font-semibold text-[#1c3d70] dark:text-blue-200 block">
          {isBn ? 'ঘোষিত ভূমিকা ও অব্যাহতি' : 'Declared Role & Exemption'}
        </span>
        <span className="text-slate-700 dark:text-slate-300">
          {roleLabel} ·{' '}
          {giftDetails.exemptionConfirmed
            ? (isBn ? 'শুধু নমুনার জন্য নিশ্চিত' : 'Confirmed for sample only')
            : giftDetails.exemptionClaimed
              ? (isBn ? 'দাবি করা হয়েছে — প্রয়োগ হয়নি' : 'Requested — not applied')
              : (isBn ? 'দাবি করা হয়নি' : 'Not claimed')}
        </span>
      </div>
      <div>
        <span className="font-semibold text-[#1c3d70] dark:text-blue-200 block">
          {isBn ? 'ঘোষিত দানের মূল্য' : 'Declared Gift Value'}
        </span>
        <span className="font-mono">৳ {formatTakaAmount(giftDetails.giftValue)}</span>
      </div>
      {(giftDetails.actualExemptedAmount !== undefined || giftDetails.taxableAmount !== undefined) && (
        <div>
          <span className="font-semibold text-[#1c3d70] dark:text-blue-200 block">
            {isBn ? 'অব্যাহতিপ্রাপ্ত / করযোগ্য ও হার' : 'Exempted / Taxable & Rates'}
          </span>
          <span className="font-mono">
            ৳ {formatTakaAmount(giftDetails.actualExemptedAmount ?? 0)} / ৳ {formatTakaAmount(giftDetails.taxableAmount ?? 0)}
            {ratesText ? ` (${ratesText})` : ''}
          </span>
        </div>
      )}
      {hasDescription && (
        <div data-testid="receipt-gift-description">
          <span className="font-semibold text-[#1c3d70] dark:text-blue-200 block">{t('giftDescription')}</span>
          <span>{giftDetails.description}</span>
        </div>
      )}
      {giftDetails.remarks && (
        <div className="sm:col-span-2" data-testid="receipt-gift-remarks">
          <span className="font-semibold text-[#1c3d70] dark:text-blue-200 block">{t('giftRemarksOptional')}</span>
          <span className="whitespace-pre-wrap break-words block">{giftDetails.remarks}</span>
        </div>
      )}
    </div>
  );
};
