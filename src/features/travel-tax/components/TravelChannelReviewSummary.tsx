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
      className="p-4 rounded-xl bg-citizen-surface-subtle border border-citizen-border space-y-3 text-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-citizen-border pb-2">
        <span className="font-semibold text-citizen-text">
          {isBn ? 'যাচাইকৃত ভ্রমণ কর সারসংক্ষেপ' : 'Confirmed Travel Tax Review Summary'}
        </span>
        <span className="font-normal tabular-nums text-citizen-text">
          {isBn ? 'মোট:' : 'Total:'} ৳ {totalAmount.toLocaleString()}
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-citizen-muted">
        <div>{isBn ? 'পথ ও বন্দর:' : 'Route & Port:'} <span className="font-semibold text-citizen-text">{modeDisplay} · {details.departurePort}</span></div>
        <div>{isBn ? 'গন্তব্য ও তারিখ:' : 'Destination & Date:'} <span className="font-semibold text-citizen-text">{details.destination} ({details.travelDate})</span></div>
        <div className="sm:col-span-2">{isBn ? 'রসিদ মোবাইল:' : 'Receipt Mobile:'} <span className="font-mono font-semibold text-citizen-text">{receiptMobile}</span></div>
      </div>
      <div className="space-y-1 border-t border-citizen-border pt-2">
        {passengers.map((p, idx) => (
          <div key={p.id} className="flex flex-wrap justify-between gap-2 text-sm text-citizen-text">
            <span>
              #{idx + 1} {p.passengerName} ({p.passportMasked}) · {getTravelRateBandLabel(p.ageOnTravelDate, lang)}
            </span>
            <span className="font-normal tabular-nums text-citizen-text">৳ {p.amount.toLocaleString()}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
