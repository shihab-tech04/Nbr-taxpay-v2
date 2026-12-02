import { sanitizeReturnPath } from '../../shared/accountSession';

export {
  getAllApprovedAccounts,
  getNoticesForTin,
  ISOLATED_SECONDARY_USER,
  lookupTinIdentity,
  maskFirstThreeDigits,
  maskHiddenEmailDomain,
  resolveAccountStorageScope,
  sanitizeReturnPath,
  VALID_DEMO_OTPS,
  verifyDemoCredentials,
  verifySimulationOtp,
  WALKIN_GUEST_USER,
  type FirstLoginNotice,
  type OtpDeliveryChannel,
  type TinLookupResult,
} from '../../shared/accountSession';

/** Walk-in access retains the requested payment service, not account-only return routes. */
export function resolveWalkInPaymentTarget(rawReturnTo: string | null | undefined): string {
  const path = sanitizeReturnPath(rawReturnTo).split('?')[0];
  return path === '/travel-tax' || path === '/gift-tax' ? path : '/all-taxes';
}
