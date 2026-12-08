import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, X } from 'lucide-react';
import { AppButton } from '../../../design-system/buttons';
import {
  AppTinLookupField, AppTinResultCard, maskTinForDisplay, sanitizeTinResultForDisplay,
} from '../../../design-system/forms';
import { buildSuggestedTinList, resolveTinDirectoryLookup } from '../../../shared/taxpayerDirectory';
import type { GiftPartyRecord } from '../../../types/tax';
import type { ConfirmedGuestPayer } from '../useAllTaxPayerState';

interface AllTaxGuestPayerTinBoxProps {
  guestPayerTin: string;
  confirmedGuestPayer: ConfirmedGuestPayer | null;
  errorText?: string;
  onChangeGuestPayerTin: (v: string) => void;
  onConfirmGuestPayer: (party: ConfirmedGuestPayer | null) => void;
}

export const AllTaxGuestPayerTinBox: React.FC<AllTaxGuestPayerTinBoxProps> = ({
  guestPayerTin,
  confirmedGuestPayer,
  errorText,
  onChangeGuestPayerTin,
  onConfirmGuestPayer,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const [lookupResult, setLookupResult] = useState<GiftPartyRecord | null>(null);
  const [lookupError, setLookupError] = useState('');
  const [lookupUnavailable, setLookupUnavailable] = useState(false);

  const handleSearch = () => {
    const res = resolveTinDirectoryLookup({
      rawTin: guestPayerTin,
      isAuthenticated: false,
      beneficiaries: [],
      lang: isBn ? 'bn' : 'en',
      invalidMessage: t('invalidTinError'),
      notFoundMessage: isBn
        ? 'মিলে যাওয়া পরিশোধকারীর তথ্য পাওয়া যায়নি।'
        : 'No matching payer information found for this 12-digit TIN.',
    });
    if (res.status !== 'found') {
      setLookupResult(null);
      setLookupError(res.errorMessage);
      setLookupUnavailable(res.status === 'unavailable');
      return;
    }
    setLookupError('');
    setLookupUnavailable(false);
    setLookupResult(res.record);
  };

  const display = lookupResult && !confirmedGuestPayer
    ? sanitizeTinResultForDisplay({ tin: lookupResult.tin, name: lookupResult.name, classification: lookupResult.classification, allowRevealTin: false })
    : null;

  return (
    <div data-testid="alltax-guest-payer-tin-box" className="pt-2 border-t border-citizen-border space-y-2.5">
      <AppTinLookupField
        id="alltax-guest-payer-tin"
        label={isBn ? 'পরিশোধকারীর নিজের টিআইএন (ঐচ্ছিক)' : 'Payer TIN (optional)'}
        searchLabel={isBn ? 'পরিশোধকারীর টিআইএন খুঁজুন' : 'Search payer TIN'}
        required={false}
        value={guestPayerTin}
        onChange={(v) => { onChangeGuestPayerTin(v); setLookupResult(null); setLookupError(''); setLookupUnavailable(false); }}
        onSearch={handleSearch}
        canSearch={guestPayerTin.trim().length === 12}
        suggestedTins={buildSuggestedTinList([])}
        submitOnEnter
        error={Boolean(errorText || (lookupError && !lookupUnavailable))}
        helperText={errorText || (!lookupUnavailable && lookupError) || (isBn ? 'অন্যের কর পরিশোধ করলে পরিশোধকারীর নিজের ১২-অঙ্কের টিআইএন যুক্ত করতে পারেন (ঐচ্ছিক)।' : 'Optional 12-digit TIN of the person submitting this payment.')}
        inputTestId="alltax-guest-payer-tin-input"
      />
      {lookupUnavailable && lookupError && (
        <div role="alert" data-testid="alltax-guest-payer-tin-unavailable-alert" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-citizen-border bg-citizen-status-warning-bg px-3 py-2 text-sm text-citizen-text">
          <span>{lookupError}</span>
          <AppButton type="button" actionType="secondary" geometry="action" size="medium" data-testid="alltax-guest-payer-tin-retry-btn" onClick={handleSearch} sx={{ minHeight: 44 }}>
            {isBn ? 'আবার চেষ্টা করুন' : 'Retry lookup'}
          </AppButton>
        </div>
      )}

      {display && lookupResult && (
        <AppTinResultCard
          testId="alltax-guest-payer-result-card"
          addButtonTestId="alltax-confirm-guest-payer-btn"
          name={display.name}
          maskedTin={display.maskedTin}
          classification={display.classification}
          canAdd
          addLabel={isBn ? 'প্রদানকারী নিশ্চিত করুন' : 'Confirm Payer'}
          onAdd={() => {
            onConfirmGuestPayer({ tin: lookupResult.tin, name: lookupResult.name, classification: lookupResult.classification });
            setLookupResult(null);
          }}
        />
      )}

      {confirmedGuestPayer && (
        <div
          data-testid="alltax-guest-payer-confirmed"
          role="status"
          className="p-3 rounded-lg bg-citizen-status-success-bg border border-citizen-border flex flex-wrap items-center justify-between gap-2 text-sm"
        >
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5 text-base font-normal text-citizen-status-success">
              <CheckCircle2 size={15} />
              <span>{confirmedGuestPayer.name} ({maskTinForDisplay(confirmedGuestPayer.tin)})</span>
            </div>
            <p className="text-sm text-citizen-muted m-0">
              {isBn
                ? 'বর্তমান নমুনা টিআইএন তালিকায় মিলেছে। অ্যাকাউন্টের মালিকানা যাচাই করা হয়নি।'
                : 'Matched sample TIN lookup. Account ownership is not verified.'}
            </p>
          </div>
          <AppButton
            data-testid="alltax-clear-guest-payer-btn"
            actionType="secondary"
            surface="ghost"
            size="medium"
            startIcon={<X size={14} />}
            onClick={() => { onConfirmGuestPayer(null); onChangeGuestPayerTin(''); setLookupResult(null); setLookupError(''); }}
            sx={{ minHeight: 44, px: 1.5, py: 0.5 }}
          >
            {isBn ? 'মুছুন' : 'Clear'}
          </AppButton>
        </div>
      )}
    </div>
  );
};
