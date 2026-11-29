import { useState } from 'react';
import type { PayerContactErrors } from './allTaxRowLogic';

export interface ConfirmedGuestPayer {
  tin: string;
  name: string;
  classification?: string;
}

interface UseAllTaxPayerStateParams {
  isAuthenticated: boolean;
  userPhone: string;
  userEmail: string;
  initialPayerName: string;
  initialPayerPhone: string;
  initialPayerEmail: string;
  initialNbrNoticeRef: string;
  initialGuestPayerTin: string;
  initialConfirmedGuestPayer: ConfirmedGuestPayer | null;
}

export function useAllTaxPayerState({
  isAuthenticated,
  userPhone,
  userEmail,
  initialPayerName,
  initialPayerPhone,
  initialPayerEmail,
  initialNbrNoticeRef,
  initialGuestPayerTin,
  initialConfirmedGuestPayer,
}: UseAllTaxPayerStateParams) {
  const hasConfirmedAccountMobile = Boolean(isAuthenticated && userPhone.trim());
  const [payerName, setPayerName] = useState(initialPayerName);
  const [payerPhone, setPayerPhone] = useState(
    hasConfirmedAccountMobile ? userPhone : (initialPayerPhone || '')
  );
  const [payerEmail, setPayerEmail] = useState(
    initialPayerEmail || (isAuthenticated ? userEmail : '')
  );
  const [nbrNoticeRef, setNbrNoticeRef] = useState(initialNbrNoticeRef);
  const [guestPayerTin, setGuestPayerTin] = useState(initialGuestPayerTin);
  const [confirmedGuestPayer, setConfirmedGuestPayer] = useState<ConfirmedGuestPayer | null>(
    initialConfirmedGuestPayer
  );
  const [payerContactErrors, setPayerContactErrors] = useState<PayerContactErrors>({});

  const resetPayerState = () => {
    setPayerName('');
    setPayerPhone(hasConfirmedAccountMobile ? userPhone : '');
    setPayerEmail(isAuthenticated ? userEmail : '');
    setNbrNoticeRef('');
    setGuestPayerTin('');
    setConfirmedGuestPayer(null);
    setPayerContactErrors({});
  };

  const clearPayerError = (field: keyof PayerContactErrors) => {
    setPayerContactErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  };

  return {
    hasConfirmedAccountMobile,
    payerName,
    setPayerName: (v: string) => { setPayerName(v); clearPayerError('payerName'); },
    payerPhone,
    setPayerPhone: (v: string) => {
      if (hasConfirmedAccountMobile) return;
      setPayerPhone(v);
      clearPayerError('phone');
    },
    payerEmail,
    setPayerEmail: (v: string) => { setPayerEmail(v); clearPayerError('email'); },
    nbrNoticeRef,
    setNbrNoticeRef: (v: string) => { setNbrNoticeRef(v); clearPayerError('nbrNoticeRef'); },
    guestPayerTin,
    setGuestPayerTin: (v: string) => {
      setGuestPayerTin(v);
      if (confirmedGuestPayer && confirmedGuestPayer.tin !== v.trim()) {
        setConfirmedGuestPayer(null);
        setPayerName('');
      }
      clearPayerError('guestPayerTin');
    },
    confirmedGuestPayer,
    confirmGuestPayer: (party: ConfirmedGuestPayer | null) => {
      setConfirmedGuestPayer(party);
      if (party) {
        setGuestPayerTin(party.tin);
        setPayerName(party.name);
        clearPayerError('payerName');
      } else {
        setPayerName('');
      }
      clearPayerError('guestPayerTin');
    },
    payerContactErrors,
    setPayerContactErrors,
    resetPayerState,
  };
}
