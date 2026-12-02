import React from 'react';
import type { Language } from '../../../types/tax';
import { formatGiftTaka } from '../giftTaxLogic';
import type { GiftTaxCalculation } from '../giftTaxTypes';

interface GiftTaxSlabBreakdownProps {
  calculation: GiftTaxCalculation | null;
  language: Language;
}

const SLAB_TIER_LABELS = [
  ['First ৳5 lakh', 'প্রথম ৳৫ লক্ষ'],
  ['Next ৳10 lakh', 'পরবর্তী ৳১০ লক্ষ'],
  ['Next ৳20 lakh', 'পরবর্তী ৳২০ লক্ষ'],
  ['Remaining amount', 'অবশিষ্ট পরিমাণ'],
] as const;

const SLAB_RATES = [5, 10, 15, 20] as const;

export const GiftTaxSlabBreakdown: React.FC<GiftTaxSlabBreakdownProps> = ({
  calculation,
  language,
}) => {
  const isBn = language === 'bn';
  const tr = (en: string, bn: string) => (isBn ? bn : en);
  const formatRate = (ratePct: number) => `${new Intl.NumberFormat(isBn ? 'bn-BD' : 'en-IN').format(ratePct)}%`;
  const hasValidAmount = Boolean(calculation && calculation.giftAmount > 0);
  const money = (value: number | undefined) => (value === undefined ? '—' : `৳ ${formatGiftTaka(value)}`);

  const totals = [
    { key: 'gift', label: tr('Gift amount', 'দানের পরিমাণ'), value: hasValidAmount ? calculation?.giftAmount : undefined },
    { key: 'exempt', label: tr('Exempted amount', 'অব্যাহতিপ্রাপ্ত পরিমাণ'), value: hasValidAmount ? calculation?.actualExemptedAmount : undefined },
    { key: 'taxable', label: tr('Taxable amount', 'করযোগ্য পরিমাণ'), value: hasValidAmount ? calculation?.taxableAmount : undefined },
    { key: 'total', label: tr('Estimated total payable', 'আনুমানিক মোট প্রদেয় কর'), value: hasValidAmount ? calculation?.calculatedTax : undefined },
  ];

  return (
    <details
      className="mt-3 min-w-0 rounded-lg border border-[#dce5f0] dark:border-slate-700 bg-white dark:bg-slate-900"
      data-testid="gift-tax-slab-breakdown"
    >
      <summary className="cursor-pointer p-3 text-sm font-semibold text-[#17243c] dark:text-white select-none">
        {tr('Tax Slab Breakdown', 'কর স্ল্যাবের বিস্তারিত')}
      </summary>
      <div className="min-w-0 border-t border-[#dce5f0] dark:border-slate-700 px-3 pb-3 pt-2 text-sm space-y-2.5">
        <p className="text-sm text-[#526880] dark:text-slate-300 m-0" data-testid="gift-tax-annual-assumption">
          {tr(
            'Sample estimate assumes no prior non-exempt gifts in this donor’s financial year. The ৳20,000 annual allowance and other exemptions are not officially verified.',
            'নমুনা হিসাবে এই দাতার আর্থিক বছরে পূর্ববর্তী কোনো করযোগ্য দান নেই ধরা হয়েছে। বার্ষিক ৳২০,০০০ অব্যাহতি ও অন্যান্য অব্যাহতি সরকারি তথ্য দিয়ে যাচাই করা হয়নি।'
          )}
        </p>

        {!hasValidAmount && (
          <p className="text-sm text-[#526880] dark:text-slate-400 m-0" role="status">
            {tr('Enter a valid gift amount to see the calculation.', 'হিসাব দেখতে সঠিক দানের পরিমাণ লিখুন।')}
          </p>
        )}

        {hasValidAmount && calculation?.exemptionApplied && (
          <p className="font-semibold text-[#6c3e9e] dark:text-purple-300 m-0" data-testid="gift-tax-slab-exempt-rate">
            {formatRate(0)} — {tr('Confirmed qualifying relationship (sample only)', 'নিশ্চিত যোগ্য সম্পর্ক (শুধু নমুনা)')}
          </p>
        )}

        <dl className="m-0 divide-y divide-[#e4eaf2] dark:divide-slate-800" data-testid="gift-tax-breakdown-totals">
          {totals.map(({ key, label, value }) => (
            <div key={key} className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 py-2">
              <dt className={key === 'total' ? 'font-bold text-[#17243c] dark:text-white' : 'text-[#526880] dark:text-slate-400'}>
                {label}
              </dt>
              <dd
                className="m-0 font-mono font-semibold text-right text-[#17243c] dark:text-white break-all"
                data-testid={`gift-slab-${key}`}
              >
                {money(value)}
              </dd>
            </div>
          ))}
        </dl>

        <div className="pt-2 border-t border-[#dce5f0] dark:border-slate-700 space-y-1.5">
          <p className="font-semibold text-[#17243c] dark:text-white m-0">{tr('Progressive rates', 'ক্রমবর্ধমান করহার')}</p>
          <p className="text-sm text-[#526880] dark:text-slate-400 m-0">
            {tr('Gift Tax Act, 1990 — Schedule (section 3).', 'দানকর আইন, ১৯৯০ — তফসিল (ধারা ৩)।')}
          </p>
          <dl className="m-0 divide-y divide-[#e4eaf2] dark:divide-slate-800">
            {SLAB_RATES.map((ratePct, idx) => {
              const slab = hasValidAmount ? calculation?.brackets[idx] : undefined;
              return (
                <div key={ratePct} className="py-2 space-y-0.5" data-testid={`gift-slab-rate-${ratePct}`}>
                  <dt className="flex flex-wrap justify-between gap-1 font-medium text-[#17243c] dark:text-white">
                    <span>{SLAB_TIER_LABELS[idx][isBn ? 1 : 0]}</span>
                    <span className="font-mono">{formatRate(ratePct)}</span>
                  </dt>
                  <dd className="m-0 flex flex-wrap justify-between gap-2 text-[#526880] dark:text-slate-300">
                    <span>{tr('Taxable', 'করযোগ্য')}</span>
                    <span className="font-mono text-right" data-testid={`gift-slab-base-${ratePct}`}>
                      {money(slab?.taxableSlice)}
                    </span>
                  </dd>
                  <dd className="m-0 flex flex-wrap justify-between gap-2 text-[#526880] dark:text-slate-300">
                    <span>{tr('Tax', 'কর')}</span>
                    <span className="font-mono text-right" data-testid={`gift-slab-tax-${ratePct}`}>
                      {money(slab?.taxAmount)}
                    </span>
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>
      </div>
    </details>
  );
};
