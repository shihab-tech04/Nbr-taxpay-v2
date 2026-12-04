import { resolveRestoredPaymentContactEmail } from '../../components/payments/facilitatorDetailsUtils';
import { maskTinForDisplay } from '../../shared/tinDisplay';
import type { GiftDeclaredRole } from './giftTaxRelationshipEligibility';

export interface GiftTaxPayerParty {
  tin: string;
  name: string;
}

export interface GiftTaxAccountPayerUser {
  name: string;
  tin: string;
  phone: string;
  email: string;
}

export interface GiftTaxPayerDraftValues {
  payerName: string;
  payerMobile: string;
  payerEmail: string;
  payerTin: string;
}

export interface GiftTaxPayerPresentationInput {
  flowType: 'account' | 'guest';
  role: GiftDeclaredRole;
  donor: GiftTaxPayerParty | null;
  accountUser?: GiftTaxPayerAccountUserOrNull;
  payer: GiftTaxPayerDraftValues;
}

type GiftTaxPayerAccountUserOrNull = GiftTaxAccountPayerUser | null;

export interface GiftTaxPayerPresentation {
  mode: 'bound_donor' | 'account_facilitator' | 'editable_facilitator';
  displayName: string;
  displayMobile: string;
  displayEmail: string;
  displayTin: string;
  displayMaskedTin: string;
  nameReadOnly: boolean;
  mobileReadOnly: boolean;
  emailReadOnly: boolean;
  tinReadOnly: boolean;
  showTinField: boolean;
  submissionName: string;
  submissionMobile: string;
  submissionEmail: string | null;
  submissionTin: string | null;
  facilitatorAccountDetails: {
    name: string;
    maskedTin: string;
    mobile: string;
    email: string;
    restoredPaymentEmail: string | null;
  } | null;
}

const digitsOnly = (value: string | null | undefined, maxLength: number): string =>
  (value ?? '').replace(/\D/g, '').slice(0, maxLength);

const normalizeGiftMobile = (value: string | null | undefined): string => {
  const digits = (value ?? '').replace(/\D/g, '');
  if (digits.startsWith('8801') && digits.length >= 13) {
    return `0${digits.slice(3, 13)}`;
  }
  return digits.slice(0, 11);
};

export const deriveGiftTaxPayerPresentation = ({
  flowType,
  role,
  donor,
  accountUser = null,
  payer,
}: GiftTaxPayerPresentationInput): GiftTaxPayerPresentation => {
  const donorName = donor?.name.trim() ?? '';
  const donorTin = digitsOnly(donor?.tin, 13);
  const accountName = accountUser?.name.trim() ?? '';
  const accountTin = digitsOnly(accountUser?.tin, 13);
  const accountMobile = normalizeGiftMobile(accountUser?.phone);
  const accountEmail = accountUser?.email.trim() ?? '';
  const draftName = payer.payerName.trim();
  const draftMobile = normalizeGiftMobile(payer.payerMobile);
  const draftEmail = payer.payerEmail.trim();
  const draftTin = digitsOnly(payer.payerTin, 13);

  if (role === 'donor') {
    const resolvedDonorName =
      donorName || (flowType === 'account' ? accountName : '') || draftName;
    const resolvedDonorTin =
      donorTin || (flowType === 'account' ? accountTin : '') || draftTin;
    const isSignedInAccountDonor =
      flowType === 'account' &&
      Boolean(accountTin) &&
      (!donorTin || donorTin === accountTin);
    const resolvedMobile = isSignedInAccountDonor
      ? accountMobile || draftMobile
      : draftMobile;
    const resolvedEmail = isSignedInAccountDonor
      ? draftEmail || accountEmail
      : draftEmail;

    return {
      mode: 'bound_donor',
      displayName: resolvedDonorName,
      displayMobile: resolvedMobile,
      displayEmail: resolvedEmail,
      displayTin: resolvedDonorTin,
      displayMaskedTin: maskTinForDisplay(resolvedDonorTin),
      nameReadOnly: Boolean(resolvedDonorName),
      mobileReadOnly: isSignedInAccountDonor && Boolean(accountMobile),
      emailReadOnly: false,
      tinReadOnly: Boolean(resolvedDonorTin),
      showTinField: true,
      submissionName: resolvedDonorName,
      submissionMobile: resolvedMobile,
      submissionEmail: resolvedEmail || null,
      submissionTin: resolvedDonorTin || null,
      facilitatorAccountDetails: null,
    };
  }

  if (flowType === 'account' && accountUser) {
    const resolvedName = accountName || draftName;
    const resolvedTin = accountTin || draftTin;
    const resolvedMobile = accountMobile || draftMobile;
    const resolvedEmail = draftEmail || accountEmail;

    return {
      mode: 'account_facilitator',
      displayName: resolvedName,
      displayMobile: resolvedMobile,
      displayEmail: resolvedEmail,
      displayTin: resolvedTin,
      displayMaskedTin: maskTinForDisplay(resolvedTin),
      nameReadOnly: Boolean(accountName),
      mobileReadOnly: Boolean(accountMobile),
      emailReadOnly: Boolean(accountEmail),
      tinReadOnly: Boolean(accountTin),
      showTinField: true,
      submissionName: resolvedName,
      submissionMobile: resolvedMobile,
      submissionEmail: resolvedEmail || null,
      submissionTin: resolvedTin || null,
      facilitatorAccountDetails: {
        name: resolvedName,
        maskedTin: maskTinForDisplay(resolvedTin),
        mobile: resolvedMobile,
        email: accountEmail,
        restoredPaymentEmail: resolveRestoredPaymentContactEmail(draftEmail, accountEmail) ?? null,
      },
    };
  }

  return {
    mode: 'editable_facilitator',
    displayName: payer.payerName,
    displayMobile: draftMobile,
    displayEmail: payer.payerEmail,
    displayTin: draftTin,
    displayMaskedTin: maskTinForDisplay(draftTin),
    nameReadOnly: false,
    mobileReadOnly: false,
    emailReadOnly: false,
    tinReadOnly: false,
    showTinField: true,
    submissionName: draftName,
    submissionMobile: draftMobile,
    submissionEmail: draftEmail || null,
    submissionTin: draftTin || null,
    facilitatorAccountDetails: null,
  };
};
