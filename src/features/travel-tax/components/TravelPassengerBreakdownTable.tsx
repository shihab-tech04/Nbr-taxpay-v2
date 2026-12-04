import React from 'react';
import { AppCheckbox } from '../../../design-system/selection';
import { AppUnifiedPreviewTable } from '../../../design-system/tables';
import type { Language } from '../../../types/tax';
import { getTravelRateBandLabel } from '../travelTaxMessages';
import type { ConfirmedPassenger } from '../travelTaxTypes';

export interface TravelPassengerBreakdownTableProps {
  passengers: ReadonlyArray<ConfirmedPassenger & { ageOnTravelDate: number; amount: number }>;
  passengerConfirmations: Readonly<Record<string, boolean>>;
  onTogglePassengerConfirmation: (passengerId: string, checked: boolean) => void;
  language: Language;
}

export const TravelPassengerBreakdownTable: React.FC<TravelPassengerBreakdownTableProps> = ({
  passengers,
  passengerConfirmations,
  onTogglePassengerConfirmation,
  language,
}) => {
  const isBn = language === 'bn';
  const confirmedCount = passengers.filter((p) => Boolean(passengerConfirmations[p.id])).length;

  return (
    <>
      <div className="px-4 py-2.5 bg-citizen-surface-subtle dark:bg-slate-800/40 flex flex-wrap items-center justify-between gap-2 text-sm">
        <strong className="text-citizen-text dark:text-slate-200">
          {isBn
            ? 'যাত্রীভিত্তিক নমুনা বিবরণ ও ব্যক্তিগত নিশ্চিতকরণ'
            : 'Passenger-Wise Illustrative Breakdown & Individual Confirmation'}
        </strong>
        <span data-testid="individual-confirm-progress" className="text-sm text-citizen-muted dark:text-slate-400 font-mono">
          {isBn ? `${confirmedCount} / ${passengers.length} জন নিশ্চিতকৃত` : `${confirmedCount} of ${passengers.length} confirmed`}
        </span>
      </div>

      <AppUnifiedPreviewTable
        variant="columnar"
        ariaLabel={isBn ? 'যাত্রীভিত্তিক ভ্রমণ কর' : 'Passenger-wise travel tax amounts'}
      >
        <thead>
          <tr>
            <th scope="col">{isBn ? 'যাত্রী' : 'Passenger'}</th>
            <th scope="col">{isBn ? 'পাসপোর্ট' : 'Passport'}</th>
            <th scope="col">{isBn ? 'বয়স ও হার' : 'Age & rate'}</th>
            <th scope="col" className="text-right">{isBn ? 'কর' : 'Tax'}</th>
          </tr>
        </thead>
        <tbody>
          {passengers.map((p, idx) => (
            <tr key={p.id}>
              <td>
                <div className="space-y-1">
                  <strong className="text-citizen-text dark:text-white block">#{idx + 1} {p.passengerName}</strong>
                  <div className="text-sm text-citizen-muted dark:text-slate-400">
                    {p.passportType}{p.nationality ? ` (${p.nationality})` : ''} · DOB {p.dob}
                  </div>
                  <AppCheckbox
                    data-testid={`confirm-passenger-${idx}`}
                    checked={Boolean(passengerConfirmations[p.id])}
                    previewRestricted
                    onChange={(_, checked) => onTogglePassengerConfirmation(p.id, checked)}
                    label={
                      isBn
                        ? `#${idx + 1} ${p.passengerName} (${p.passportMasked}) ও কর ৳ ${p.amount.toLocaleString()} নিশ্চিত করছি`
                        : `Confirm passenger #${idx + 1}: ${p.passengerName} (${p.passportMasked}) — ৳ ${p.amount.toLocaleString()}`
                    }
                  />
                </div>
              </td>
              <td className="font-mono">{p.passportMasked}</td>
              <td className="font-mono">
                <div>{isBn ? `বয়স ${p.ageOnTravelDate}` : `Age ${p.ageOnTravelDate}`}</div>
                <div className="text-taxpay-primary dark:text-blue-300 font-semibold">
                  {getTravelRateBandLabel(p.ageOnTravelDate, language)}
                </div>
              </td>
              <td className="text-right font-mono font-bold text-taxpay-primary dark:text-blue-300 whitespace-nowrap">
                ৳ {p.amount.toLocaleString()}
              </td>
            </tr>
          ))}
        </tbody>
      </AppUnifiedPreviewTable>
    </>
  );
};
