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
    <div data-testid={testId} className="col-span-2 sm:col-span-3 pt-2 border-t border-slate-200 dark:border-slate-700 space-y-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-slate-700 dark:text-slate-200">
          {isBn ? 'ভ্রমণ ও সকল যাত্রীর বিবরণ' : 'Travel Route & All Passenger Details'}
        </span>
        {travelDetails.contactMobile && (
          <span data-testid="receipt-travel-mobile" className="text-teal-700 dark:text-teal-300 font-mono">
            {isBn ? 'রসিদ মোবাইল:' : 'Receipt Mobile:'} {travelDetails.contactMobile}
          </span>
        )}
      </div>

      <div className="p-2.5 rounded-lg bg-slate-100/80 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
        <div><span className="text-slate-500 block">{isBn ? 'ভ্রমণের ধরন' : 'Travel Mode'}</span><strong>{modeLabel}</strong></div>
        <div><span className="text-slate-500 block">{isBn ? 'বহির্গমন বন্দর' : 'Departure Port'}</span><strong>{travelDetails.departurePort || '—'}</strong></div>
        <div><span className="text-slate-500 block">{isBn ? 'গন্তব্য' : 'Destination'}</span><strong>{travelDetails.destination || '—'}</strong></div>
        <div><span className="text-slate-500 block">{isBn ? 'ভ্রমণের তারিখ' : 'Travel Date'}</span><strong className="font-mono">{travelDetails.travelDate || '—'}</strong></div>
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
                className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2 text-[11px]"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="font-semibold text-slate-900 dark:text-white">
                    #{idx + 1} {p.passengerName} · <span className="font-mono">{p.passportMasked}</span>
                  </div>
                  <div className="text-slate-600 dark:text-slate-300">
                    {isBn ? 'জাতীয়তা' : 'Nationality'}: {natShow} · {modeLabel} · {travelDetails.departurePort || '—'} → {travelDetails.destination || '—'} · {travelDetails.travelDate || '—'} · {isBn ? `বয়স ${p.ageOnTravelDate}` : `Age ${p.ageOnTravelDate}`}
                  </div>
                </div>
                <strong className="font-mono text-teal-700 dark:text-teal-300 whitespace-nowrap">
                  ৳ {p.amount.toLocaleString()}
                </strong>
              </div>
            );
          })}
          {typeof totalAmount === 'number' && (
            <div className="flex justify-between items-center px-2.5 pt-1 text-[11px] font-bold text-slate-800 dark:text-slate-100">
              <span>{isBn ? `মোট (${passengers.length} জন যাত্রী)` : `Reconciled Total (${passengers.length} passenger(s))`}</span>
              <span className="font-mono text-teal-700 dark:text-teal-300">৳ {totalAmount.toLocaleString()}</span>
            </div>
          )}
        </div>
      ) : (
        <strong className="text-slate-900 dark:text-slate-100 font-mono block">
          {travelDetails.passengerName || '—'} · {travelDetails.passportMasked || travelDetails.passportNumber || '—'} · {modeLabel} · {travelDetails.departurePort ?? '—'} → {travelDetails.destination}
        </strong>
      )}
    </div>
  );
};
