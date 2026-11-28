import React from 'react';
import { useTranslation } from 'react-i18next';
import { getTravelRateBandLabel } from '../travelTaxMessages';
import type { ConfirmedPassenger, TravelDetailsInput } from '../travelTaxTypes';

interface TravelChannelReviewSummaryProps {
  passengers: ReadonlyArray<ConfirmedPassenger & { ageOnTravelDate: number; amount: number }>;
  details: TravelDetailsInput;
  receiptMobile: string;
  totalAmount: number;
}

export const TravelChannelReviewSummary: React.FC<TravelChannelReviewSummaryProps> = ({
  passengers,
  details,
  receiptMobile,
  totalAmount,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const lang = isBn ? 'bn' : 'en';
  const modeDisplay = details.travelMode === 'Water'
    ? (isBn ? 'জলপথ (Water)' : 'Water')
    : (isBn ? 'স্থলপথ (Land)' : 'Land');

  return (
    <div
      data-testid="travel-channel-review-summary"
      className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-3 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-700 pb-2">
        <strong className="text-slate-900 dark:text-white">
          {isBn ? 'যাচাইকৃত ভ্রমণ কর সারসংক্ষেপ' : 'Confirmed Travel Tax Review Summary'}
        </strong>
        <span className="font-mono text-teal-700 dark:text-teal-300 font-bold">
          {isBn ? 'মোট:' : 'Total:'} ৳ {totalAmount.toLocaleString()}
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 font-mono text-slate-600 dark:text-slate-300">
        <div>{isBn ? 'পথ ও বন্দর:' : 'Route & Port:'} <strong>{modeDisplay} · {details.departurePort}</strong></div>
        <div>{isBn ? 'গন্তব্য ও তারিখ:' : 'Destination & Date:'} <strong>{details.destination} ({details.travelDate})</strong></div>
        <div className="sm:col-span-2">{isBn ? 'রসিদ মোবাইল:' : 'Receipt Mobile:'} <strong>{receiptMobile}</strong></div>
      </div>
      <div className="space-y-1 border-t border-slate-200 dark:border-slate-700 pt-2 font-mono">
        {passengers.map((p, idx) => (
          <div key={p.id} className="flex flex-wrap justify-between gap-2 text-[11px]">
            <span>
              #{idx + 1} {p.passengerName} ({p.passportMasked}) · {getTravelRateBandLabel(p.ageOnTravelDate, lang)}
            </span>
            <strong>৳ {p.amount.toLocaleString()}</strong>
          </div>
        ))}
      </div>
    </div>
  );
};
