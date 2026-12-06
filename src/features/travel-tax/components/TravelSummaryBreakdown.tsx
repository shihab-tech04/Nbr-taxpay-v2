import React from 'react';
import { useTranslation } from 'react-i18next';
import type { TravelSummaryBreakdownData } from '../travelSummaryUtils';
import type { TravelMode } from '../travelTaxTypes';

interface TravelSummaryBreakdownProps {
  data: TravelSummaryBreakdownData;
  travelMode: TravelMode;
  passengerCount: number;
}

export const TravelSummaryBreakdown: React.FC<TravelSummaryBreakdownProps> = ({
  data,
  travelMode,
  passengerCount,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const modeLabel =
    travelMode === 'Water' ? (isBn ? 'জলপথ (By Water)' : 'By Water') : (isBn ? 'স্থলপথ (By Land)' : 'By Land');
  const statusLabel = data.readyForReview
    ? (isBn ? 'পর্যালোচনার জন্য প্রস্তুত' : 'Ready for review')
    : (isBn ? 'অসম্পূর্ণ' : 'Incomplete');

  const bandRateLabel = (band: 'full' | 'half' | 'exempt' | 'pending') => {
    if (band === 'full') return isBn ? 'পূর্ণ হার · ৳ ১,০০০' : 'Full rate · ৳ 1,000';
    if (band === 'half') return isBn ? 'অর্ধেক হার · ৳ ৫০০' : 'Half rate · ৳ 500';
    if (band === 'exempt') return isBn ? 'করমুক্ত · ৳ ০' : 'Exempt · ৳ 0';
    return isBn ? 'অপেক্ষমাণ' : 'Pending';
  };

  return (
    <div className="space-y-3 text-sm" data-testid={data.hasAnyCalculation ? 'travel-calculated-breakdown' : 'travel-pending-breakdown'}>
      <dl className="m-0 space-y-1.5">
        <div className="flex justify-between gap-2">
          <dt className="text-citizen-muted">{isBn ? 'মোট যাত্রী' : 'Passengers'}</dt>
          <dd className="m-0 font-mono font-normal text-citizen-text">{passengerCount}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-citizen-muted">{isBn ? 'যাতায়াতের মাধ্যম' : 'Travel mode'}</dt>
          <dd className="m-0 font-normal text-citizen-text">{modeLabel}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-citizen-muted">{isBn ? 'অবস্থা' : 'Status'}</dt>
          <dd className={`m-0 font-normal ${data.readyForReview ? 'text-citizen-status-success' : 'text-citizen-status-warning'}`}>
            {statusLabel}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-citizen-muted">{isBn ? 'হিসাবকৃত মোট' : 'Calculated total'}</dt>
          <dd className="m-0 font-normal tabular-nums text-citizen-text">{data.disclosureTotalText}</dd>
        </div>
      </dl>

      {passengerCount === 0 ? (
        <p className="m-0 text-sm text-citizen-muted">
          {isBn ? 'হিসাব দেখতে অন্তত একজন যাত্রী নিশ্চিত করুন।' : 'Confirm at least one passenger to preview assessment totals.'}
        </p>
      ) : passengerCount <= 2 ? (
        <div className="pt-2 border-t border-citizen-border space-y-2">
          {data.items.map((item) => (
            <div key={item.id} className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-normal text-citizen-text break-words">{item.passengerName}</div>
                <div className="text-sm text-citizen-muted font-mono">
                  {item.ageOnTravelDate !== null ? (isBn ? `বয়স ${item.ageOnTravelDate}` : `Age ${item.ageOnTravelDate}`) : (isBn ? 'বয়স নির্ধারিত নয়' : 'Age pending')} · {bandRateLabel(item.band)}
                </div>
              </div>
              <span className="font-normal tabular-nums text-citizen-text whitespace-nowrap">
                {item.amount !== null ? `৳ ${item.amount.toLocaleString()}` : '—'}
              </span>
            </div>
          ))}
          {passengerCount === 1 && (
            <p className="m-0 pt-1 text-sm text-citizen-muted leading-snug">
              {isBn
                ? '১৩ বছর বা বেশি: পূর্ণ হার (৳ ১,০০০); ৬–১২ বছর: অর্ধেক হার (৳ ৫০০); ০–৫ বছর: করমুক্ত (৳ ০)।'
                : 'Ages 13+: Full rate (৳ 1,000); Ages 6–12: Half rate (৳ 500); Ages 0–5: Exempt (৳ 0).'}
            </p>
          )}
        </div>
      ) : (
        <div className="pt-2 border-t border-citizen-border space-y-1.5 font-mono">
          <div className="flex justify-between gap-2">
            <span>{isBn ? 'পূর্ণ হার (১৩+)' : 'Full rate (13+)'}</span>
            <span className="font-normal">{data.bandCounts.full}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span>{isBn ? 'অর্ধেক হার (৬–১২)' : 'Half rate (6–12)'}</span>
            <span className="font-normal">{data.bandCounts.half}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span>{isBn ? 'করমুক্ত (০–৫)' : 'Exempt (0–5)'}</span>
            <span className="font-normal">{data.bandCounts.exempt}</span>
          </div>
          {data.bandCounts.pending > 0 && (
            <div className="flex justify-between gap-2 text-citizen-status-warning">
              <span>{isBn ? 'অপেক্ষমাণ' : 'Pending'}</span>
              <span className="font-normal">{data.bandCounts.pending}</span>
            </div>
          )}
        </div>
      )}

      <div className="pt-2 border-t border-citizen-border flex items-start justify-between gap-2">
        <span className="text-citizen-muted shrink-0">{isBn ? 'কথায় মোট' : 'Total in words'}</span>
        <span className="text-right font-normal text-citizen-text">{data.totalInWords}</span>
      </div>
    </div>
  );
};
