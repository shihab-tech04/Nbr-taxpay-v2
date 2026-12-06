import React from 'react';
import { useTranslation } from 'react-i18next';
import type { TravelDetails } from '../../types/tax';

interface TravelManifestBlockProps {
  travelDetails?: TravelDetails;
  totalAmount?: number;
  testId?: string;
}

export const TravelManifestBlock: React.FC<TravelManifestBlockProps> = ({
  travelDetails,
  totalAmount,
  testId = 'travel-manifest-block',
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n?.language === 'bn';
  if (!travelDetails) return null;

  const modeLabel = travelDetails.travelMode === 'Water'
    ? (isBn ? 'জলপথ (Water)' : 'Water')
    : (isBn ? 'স্থলপথ (Land)' : 'Land');
  const passengers = travelDetails.passengers ?? [];

  return (
    <div data-testid={testId} className="col-span-2 sm:col-span-3 pt-2 border-t border-citizen-border space-y-2.5 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-normal text-citizen-text">
          {isBn ? 'ভ্রমণ ও সকল যাত্রীর বিবরণ' : 'Travel Route & All Passenger Details'}
        </span>
        {travelDetails.contactMobile && (
          <span data-testid="receipt-travel-mobile" className="text-citizen-muted tabular-nums">
            {isBn ? 'রসিদ মোবাইল:' : 'Receipt Mobile:'} {travelDetails.contactMobile}
          </span>
        )}
      </div>

      <div className="p-2.5 rounded-lg bg-citizen-surface-subtle border border-citizen-border grid grid-cols-2 sm:grid-cols-4 gap-2 text-sm">
        <div><span className="text-citizen-muted block">{isBn ? 'ভ্রমণের ধরন' : 'Travel Mode'}</span><span className="font-normal text-citizen-text">{modeLabel}</span></div>
        <div><span className="text-citizen-muted block">{isBn ? 'বহির্গমন বন্দর' : 'Departure Port'}</span><span className="font-normal text-citizen-text">{travelDetails.departurePort || '—'}</span></div>
        <div><span className="text-citizen-muted block">{isBn ? 'গন্তব্য' : 'Destination'}</span><span className="font-normal text-citizen-text">{travelDetails.destination || '—'}</span></div>
        <div><span className="text-citizen-muted block">{isBn ? 'ভ্রমণের তারিখ' : 'Travel Date'}</span><span className="font-normal text-citizen-text tabular-nums">{travelDetails.travelDate || '—'}</span></div>
      </div>

      {passengers.length > 0 ? (
        <div className="space-y-1.5" data-testid={`${testId}-passengers`}>
          {passengers.map((p, idx) => {
            const natShow = p.passportType === 'BD'
              ? (isBn ? 'বাংলাদেশি (Bangladeshi)' : 'Bangladeshi')
              : (p.nationality || (isBn ? 'বিদেশি' : 'Foreign'));
            return (
              <div
                key={p.id || `${p.passportMasked}-${idx}`}
                className="p-2.5 rounded-lg border border-citizen-border bg-citizen-surface flex flex-wrap items-center justify-between gap-2 text-sm"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="font-normal text-citizen-text">
                    #{idx + 1} {p.passengerName} · <span className="tabular-nums">{p.passportMasked}</span>
                  </div>
                  <div className="text-citizen-muted">
                    {isBn ? 'জাতীয়তা' : 'Nationality'}: {natShow} · {modeLabel} · {travelDetails.departurePort || '—'} → {travelDetails.destination || '—'} · {travelDetails.travelDate || '—'} · {isBn ? `বয়স ${p.ageOnTravelDate}` : `Age ${p.ageOnTravelDate}`}
                  </div>
                </div>
                <span className="font-normal tabular-nums text-citizen-text whitespace-nowrap">
                  ৳ {p.amount.toLocaleString()}
                </span>
              </div>
            );
          })}
          {typeof totalAmount === 'number' && (
            <div className="flex justify-between items-center px-2.5 pt-1 text-sm font-normal text-citizen-text">
              <span>{isBn ? `মোট (${passengers.length} জন যাত্রী)` : `Reconciled Total (${passengers.length} passenger(s))`}</span>
              <span className="tabular-nums text-citizen-text">৳ {totalAmount.toLocaleString()}</span>
            </div>
          )}
        </div>
      ) : (
        <span className="text-citizen-text font-normal tabular-nums block">
          {travelDetails.passengerName || '—'} · {travelDetails.passportMasked || travelDetails.passportNumber || '—'} · {modeLabel} · {travelDetails.departurePort ?? '—'} → {travelDetails.destination}
        </span>
      )}
    </div>
  );
};
