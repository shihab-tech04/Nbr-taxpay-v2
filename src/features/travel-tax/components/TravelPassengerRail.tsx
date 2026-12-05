import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Edit3, Trash2, Users } from 'lucide-react';
import { AppIconButton } from '../../../design-system/buttons';
import { AppConfirmDialog } from '../../../design-system/modals';
import type { ConfirmedPassenger } from '../travelTaxTypes';

interface TravelPassengerRailProps {
  confirmedPassengers: readonly ConfirmedPassenger[];
  onEditConfirmed: (id: string) => void;
  onRemoveConfirmed: (id: string) => void;
}

export const TravelPassengerRail: React.FC<TravelPassengerRailProps> = ({
  confirmedPassengers,
  onEditConfirmed,
  onRemoveConfirmed,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const [pendingRemove, setPendingRemove] = useState<ConfirmedPassenger | null>(null);

  if (confirmedPassengers.length === 0) {
    return (
      <div
        data-testid="confirmed-passengers-list"
        className="min-h-[104px] p-4 rounded-xl bg-citizen-surface-subtle border border-dashed border-citizen-border flex flex-col items-center justify-center gap-1.5 text-center text-sm text-citizen-muted"
      >
        <Users size={18} className="text-citizen-primary" aria-hidden="true" />
        <span>{isBn ? 'এখনও কোনো নিশ্চিত যাত্রী যুক্ত হয়নি।' : 'No confirmed passengers added yet.'}</span>
      </div>
    );
  }

  return (
    <>
      <div data-testid="confirmed-passengers-list" className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-sm font-semibold text-citizen-text">
          <span>
            {isBn
              ? `নিশ্চিত যাত্রী (${confirmedPassengers.length})`
              : `Confirmed Passengers (${confirmedPassengers.length})`}
          </span>
        </div>

        <div className="space-y-2">
          {confirmedPassengers.map((p, idx) => (
            <div
              key={p.id}
              className="p-3 rounded-[10px] bg-citizen-surface border border-citizen-border flex items-start justify-between gap-2 text-sm"
            >
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="font-bold text-citizen-text break-words">
                  #{idx + 1} {p.passengerName}
                </div>
                <div className="font-mono text-citizen-muted">
                  {p.passportType} · {p.passportMasked}
                </div>
                <div className="font-mono text-citizen-muted">
                  DOB: {p.dob}
                  {p.nationality ? ` · ${p.nationality}` : ''}
                </div>
                {p.needsRevalidation && (
                  <div className="text-amber-700 dark:text-amber-400 font-semibold">
                    {isBn ? 'পাসপোর্ট পুনঃযাচাই প্রয়োজন' : 'Revalidate Passport'}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <AppIconButton
                  size="small"
                  aria-label={isBn ? `${p.passengerName} সম্পাদনা` : `Edit passenger ${p.passengerName}`}
                  onClick={() => onEditConfirmed(p.id)}
                >
                  <Edit3 size={15} />
                </AppIconButton>
                <AppIconButton
                  size="small"
                  intent="destructive"
                  aria-label={isBn ? `${p.passengerName} সরান` : `Remove passenger ${p.passengerName}`}
                  onClick={() => setPendingRemove(p)}
                >
                  <Trash2 size={15} />
                </AppIconButton>
              </div>
            </div>
          ))}
        </div>
      </div>

      <AppConfirmDialog
        open={Boolean(pendingRemove)}
        onClose={() => setPendingRemove(null)}
        intent="destructive"
        disablePortal
        title={isBn ? 'যাত্রী তালিকা থেকে সরাবেন?' : 'Remove Passenger?'}
        message={
          pendingRemove
            ? isBn
              ? `"${pendingRemove.passengerName}" (${pendingRemove.passportMasked}) যাত্রীকে তালিকা থেকে সরাতে চান?`
              : `Remove "${pendingRemove.passengerName}" (${pendingRemove.passportMasked}) from this Travel Tax list?`
            : ''
        }
        confirmLabel={isBn ? 'সরান' : 'Remove'}
        cancelLabel={t('cancel')}
        onConfirm={() => {
          if (pendingRemove) onRemoveConfirmed(pendingRemove.id);
        }}
      />
    </>
  );
};
