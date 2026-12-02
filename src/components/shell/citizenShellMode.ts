export type CitizenShellMode = 'home' | 'home-modal' | 'inner';

export const CITIZEN_HOME_MODAL_ROUTES = new Set(['/login', '/all-taxes', '/travel-tax', '/gift-tax']);

export function resolveCitizenShellMode(pathname: string): CitizenShellMode {
  if (pathname === '/') return 'home';
  if (CITIZEN_HOME_MODAL_ROUTES.has(pathname)) return 'home-modal';
  return 'inner';
}
