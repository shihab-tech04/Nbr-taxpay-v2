import { OTHER_TAX_ENTRY, paymentLoginPath } from '../../../shared/paymentEntryRoutes';
import type { HomeAction } from './home.types';

export type OriginalContractKey =
  | 'home-2'
  | 'guest'
  | 'taxpayer_home'
  | 'taxpayer_login'
  | 'user_guide'
  | 'incident'
  | 'history'
  | 'corrections'
  | 'certificates'
  | 'verify';

export type HomeRouteTarget =
  | { kind: 'navigate'; path: string; contract: OriginalContractKey; scrollTop?: boolean }
  | { kind: 'dialog'; dialog: 'other' | 'help' | 'verify'; contract?: OriginalContractKey }
  | { kind: 'external'; url: string };

export const NBR_PUBLICATIONS_URL = 'https://nbr.gov.bd/';

export function resolveHomeActionTarget(
  action: HomeAction,
  signedIn: boolean,
  readOnlyPreview = false
): HomeRouteTarget {
  switch (action) {
    case 'home':
      return { kind: 'navigate', path: '/', contract: 'home-2', scrollTop: true };
    case 'pay':
      return signedIn || readOnlyPreview
        ? { kind: 'navigate', path: '/all-taxes', contract: 'guest' }
        : { kind: 'navigate', path: paymentLoginPath('/all-taxes'), contract: 'taxpayer_login' };
    case 'other':
      return signedIn || readOnlyPreview
        ? { kind: 'dialog', dialog: 'other' }
        : { kind: 'navigate', path: paymentLoginPath(OTHER_TAX_ENTRY), contract: 'taxpayer_login' };
    case 'login':
      return signedIn
        ? { kind: 'navigate', path: '/dashboard', contract: 'taxpayer_home' }
        : { kind: 'navigate', path: '/login?returnTo=/dashboard', contract: 'taxpayer_login' };
    case 'guide':
      return { kind: 'navigate', path: '/support?contract=user_guide', contract: 'user_guide' };
    case 'receipts':
      return {
        kind: 'navigate',
        path: '/support?contract=user_guide&category=records',
        contract: 'user_guide',
      };
    case 'security':
      return {
        kind: 'navigate',
        path: '/support?contract=user_guide&category=security',
        contract: 'user_guide',
      };
    case 'report':
      return { kind: 'navigate', path: '/support?contract=incident', contract: 'incident' };
    case 'help':
      return { kind: 'dialog', dialog: 'help' };
    case 'history':
    case 'again':
      return { kind: 'navigate', path: '/history', contract: 'history' };
    case 'drafts':
      return signedIn
        ? { kind: 'navigate', path: '/dashboard', contract: 'taxpayer_home' }
        : { kind: 'navigate', path: '/login?returnTo=/dashboard', contract: 'taxpayer_login' };
    case 'corrections':
      return { kind: 'navigate', path: '/corrections', contract: 'corrections' };
    case 'certificates':
      return signedIn
        ? { kind: 'navigate', path: '/certificates', contract: 'certificates' }
        : { kind: 'dialog', dialog: 'verify', contract: 'verify' };
    case 'status':
      return { kind: 'dialog', dialog: 'verify', contract: 'verify' };
    case 'nbr':
      return { kind: 'external', url: NBR_PUBLICATIONS_URL };
  }
}
