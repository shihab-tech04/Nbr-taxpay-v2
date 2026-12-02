import { sanitizeReturnPath } from './accountSession';

export const OTHER_TAX_ENTRY = '/?contract=other_tax';

export function paymentLoginPath(target: '/all-taxes' | typeof OTHER_TAX_ENTRY): string {
  return '/login?returnTo=' + (target === '/all-taxes' ? target : encodeURIComponent(target));
}

export function resolveWalkInPaymentTarget(rawReturnTo: string | null | undefined): string {
  const target = sanitizeReturnPath(rawReturnTo);
  if (target === OTHER_TAX_ENTRY) return target;
  const path = target.split('?')[0];
  return path === '/travel-tax' || path === '/gift-tax' ? path : '/all-taxes';
}

export function isOtherTaxEntry(pathname: string, search: string): boolean {
  return pathname === '/' && new URLSearchParams(search).get('contract') === 'other_tax';
}
