import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Activity, CirclePlus, Gift, Home, Plane, Plus, UsersRound } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { useOptionalDomainState } from '../../shared/DomainStateContext';
import {
  CITIZEN_PAY_MENU_OPTIONS,
  isMobileDockSlotActive,
  MOBILE_TAXPAYER_PILL_TABS,
} from './citizenNavConfig';
import { CitizenMobileCompactCorners } from './CitizenMobileCompactCorners';
import { resolveCompactHomeAction } from './mobileNavScrollState';
import { useAnchoredMenuKeyboard, useMobileInputFocused } from './useShellMediaQuery';

const MOBILE_NAV_ICON_SIZE = 20;
const MOBILE_NAV_ICON_STROKE = 2;

interface CitizenMobileBottomNavProps {
  menuOpen?: boolean;
  onOpenMenu?: () => void;
  compact?: boolean;
  onResetCompact?: () => void;
}

export const CitizenMobileBottomNav: React.FC<CitizenMobileBottomNavProps> = ({
  menuOpen = false,
  onOpenMenu,
  compact = false,
  onResetCompact,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const location = useLocation();
  const navigate = useNavigate();
  const domainState = useOptionalDomainState();
  const unreadNotificationCount = domainState?.unreadNotificationCount ?? 0;
  const inputFocused = useMobileInputFocused();
  const [payOpen, setPayOpen] = useState(false);

  const popoverRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const bottomNavRef = useRef<HTMLElement>(null);
  const dockClearanceRef = useRef(96);
  const currentOrigin = `${location.pathname}${location.search}`;
  const closePay = useCallback(() => setPayOpen(false), []);

  useEffect(() => { setPayOpen(false); }, [location.pathname, location.search, menuOpen]);
  useAnchoredMenuKeyboard({ open: payOpen, onClose: closePay, containerRef: popoverRef, triggerRef });

  // Preserve measured bottom clearance across expanded & compact states (V1 7043693d).
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const shell = document.querySelector<HTMLElement>('[data-testid="citizen-shell-root"]');
    if (!shell) return undefined;
    const nav = bottomNavRef.current;
    const updateClearance = () => {
      if (window.innerWidth > 900) {
        shell.style.removeProperty('--taxpay-mobile-dock-clearance');
        return;
      }
      if (nav) {
        const height = Math.ceil(nav.getBoundingClientRect().height);
        if (height > 0) dockClearanceRef.current = height + 34;
      }
      shell.style.setProperty('--taxpay-mobile-dock-clearance', `${dockClearanceRef.current}px`);
    };
    updateClearance();
    const observer = typeof ResizeObserver === 'function' && nav ? new ResizeObserver(updateClearance) : null;
    if (nav) observer?.observe(nav);
    window.addEventListener('resize', updateClearance);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateClearance);
    };
  }, [compact, menuOpen, inputFocused, isBn, location.pathname]);

  if (menuOpen || inputFocused) return null;

  const handleCompactHome = () => {
    setPayOpen(false);
    onResetCompact?.();
    const routeKey = location.pathname === '/dashboard' || location.pathname === '/taxpayer_home' ? 'dashboard' : location.pathname;
    if (resolveCompactHomeAction(routeKey) === 'scroll-top') {
      const prefersReduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: prefersReduced ? 'instant' : 'smooth' });
    } else {
      navigate('/dashboard');
    }
  };

  return (
    <div className="citizen-bottom-nav-wrap">
      {payOpen && (
        <div
          id="citizen-mobile-pay-popover"
          ref={popoverRef}
          role="menu"
          data-testid="mobile-pay-popover"
          aria-label={isBn ? 'পরিশোধের ধরন' : 'Payment options'}
          className={`citizen-pay-popover${compact ? ' citizen-pay-popover--compact' : ''}`}
        >
          {CITIZEN_PAY_MENU_OPTIONS.map((opt) => {
            const OptIcon = opt.id === 'income-tax' ? CirclePlus : opt.id === 'travel-tax' ? Plane : Gift;
            return (
              <AppButton
                key={opt.id}
                actionType="secondary"
                surface="ghost"
                role="menuitem"
                data-testid={`mobile-pay-option-${opt.id}`}
                className="citizen-pay-popover__item"
                onClick={() => { setPayOpen(false); navigate(opt.path, { state: { returnPath: currentOrigin } }); }}
                sx={{ justifyContent: 'flex-start', width: '100%', minHeight: 44 }}
              >
                <OptIcon size={17} aria-hidden="true" className="shrink-0" />
                <span>{isBn ? opt.bn : opt.en}</span>
              </AppButton>
            );
          })}
        </div>
      )}

      {!compact ? (
        <nav
          ref={bottomNavRef}
          data-testid="citizen-mobile-bottom-nav"
          aria-label={isBn ? 'মোবাইল প্রধান নেভিগেশন' : 'Mobile primary navigation'}
          className="citizen-bottom-nav taxpayer-mobile-dock"
        >
          <div className="taxpayer-mobile-dock__pill">
            {MOBILE_TAXPAYER_PILL_TABS.map((tab, index) => {
              const active = isMobileDockSlotActive(tab.id, location.pathname, location.search);
              const label = isBn ? tab.bn : tab.en;
              const Icon = tab.id === 'overview' ? Home : tab.id === 'beneficiaries' ? UsersRound : Activity;
              return (
                <React.Fragment key={tab.id}>
                  {index > 0 && <span aria-hidden="true" className="taxpayer-mobile-dock__divider" />}
                  <Link
                    to={tab.path}
                    data-testid={`mobile-nav-${tab.id}`}
                    aria-current={active ? 'page' : undefined}
                    aria-label={label}
                    className={`citizen-bottom-nav__item taxpayer-mobile-dock__tab${active ? ' taxpayer-mobile-dock__tab--active' : ''}`}
                  >
                    <Icon size={MOBILE_NAV_ICON_SIZE} strokeWidth={MOBILE_NAV_ICON_STROKE} aria-hidden="true" />
                    <span className="taxpayer-mobile-dock__label">{label}</span>
                  </Link>
                </React.Fragment>
              );
            })}
          </div>
          <AppButton
            ref={triggerRef}
            actionType="primary"
            geometry="compact"
            size="small"
            data-testid="mobile-nav-pay-trigger"
            data-mobile-dock-pay="true"
            className="citizen-bottom-nav__pay taxpayer-mobile-dock__pay"
            aria-haspopup="menu"
            aria-expanded={payOpen}
            aria-controls={payOpen ? 'citizen-mobile-pay-popover' : undefined}
            aria-label={isBn ? 'কর পরিশোধের ধরন নির্বাচন' : 'Pay — select payment type'}
            onClick={() => setPayOpen((prev) => !prev)}
            sx={{ minWidth: 64, height: 60, minHeight: 60, px: 1.25, py: 0, borderRadius: '20px', display: 'inline-flex', flexDirection: 'column', gap: '2px', textTransform: 'none' }}
          >
            <Plus size={MOBILE_NAV_ICON_SIZE} strokeWidth={2.15} aria-hidden="true" />
            <span>{isBn ? 'কর পরিশোধ' : 'Pay tax'}</span>
          </AppButton>
        </nav>
      ) : (
        <CitizenMobileCompactCorners
          isBn={isBn}
          menuOpen={menuOpen}
          payOpen={payOpen}
          isHomeActive={isMobileDockSlotActive('overview', location.pathname, location.search)}
          isNotificationsActive={location.pathname === '/notifications'}
          unreadNotificationCount={unreadNotificationCount}
          payTriggerRef={triggerRef}
          onOpenMenu={() => { setPayOpen(false); onOpenMenu?.(); }}
          onOpenNotifications={() => { setPayOpen(false); navigate('/notifications'); }}
          onCompactHome={handleCompactHome}
          onTogglePay={() => setPayOpen((prev) => !prev)}
        />
      )}
    </div>
  );
};
