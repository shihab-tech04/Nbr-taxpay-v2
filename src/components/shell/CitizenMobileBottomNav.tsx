import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Activity, CirclePlus, Gift, Home, Menu, Plane, Plus, UsersRound } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import {
  CITIZEN_PAY_MENU_OPTIONS,
  isMobileDockSlotActive,
  MOBILE_TAXPAYER_DOCK_SLOTS,
} from './citizenNavConfig';
import { useAnchoredMenuKeyboard, useMobileInputFocused } from './useShellMediaQuery';

interface CitizenMobileBottomNavProps {
  menuOpen?: boolean;
  onOpenMenu?: () => void;
}

export const CitizenMobileBottomNav: React.FC<CitizenMobileBottomNavProps> = ({
  menuOpen = false,
  onOpenMenu,
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const location = useLocation();
  const navigate = useNavigate();
  const inputFocused = useMobileInputFocused();
  const [payOpen, setPayOpen] = useState(false);

  const popoverRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const currentOrigin = `${location.pathname}${location.search}`;
  const closePay = useCallback(() => setPayOpen(false), []);

  useEffect(() => {
    setPayOpen(false);
  }, [location.pathname, location.search, menuOpen]);

  useAnchoredMenuKeyboard({
    open: payOpen,
    onClose: closePay,
    containerRef: popoverRef,
    triggerRef,
  });

  if (menuOpen || inputFocused) {
    return null;
  }

  return (
    <div className="citizen-bottom-nav-wrap">
      {payOpen && (
        <div
          id="citizen-mobile-pay-popover"
          ref={popoverRef}
          role="menu"
          data-testid="mobile-pay-popover"
          aria-label={isBn ? 'পরিশোধের ধরন' : 'Payment options'}
          className="citizen-pay-popover"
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
                onClick={() => {
                  setPayOpen(false);
                  navigate(opt.path, { state: { returnPath: currentOrigin } });
                }}
                sx={{ justifyContent: 'flex-start', width: '100%', minHeight: 44 }}
              >
                <OptIcon size={17} aria-hidden="true" className="shrink-0" />
                <span>{isBn ? opt.bn : opt.en}</span>
              </AppButton>
            );
          })}
        </div>
      )}

      <nav
        data-testid="citizen-mobile-bottom-nav"
        aria-label={isBn ? 'মোবাইল প্রধান নেভিগেশন' : 'Mobile primary navigation'}
        className="citizen-bottom-nav fixed bottom-0 inset-x-0 z-30"
      >
        {MOBILE_TAXPAYER_DOCK_SLOTS.map((slot) => {
          const active = isMobileDockSlotActive(slot.id, location.pathname, location.search);
          const label = isBn ? slot.bn : slot.en;

          if (slot.kind === 'pay') {
            return (
              <AppButton
                key={slot.id}
                ref={triggerRef}
                actionType="primary"
                geometry="compact"
                size="small"
                data-testid="mobile-nav-pay-trigger"
                className="citizen-bottom-nav__pay"
                aria-haspopup="menu"
                aria-expanded={payOpen}
                aria-controls={payOpen ? 'citizen-mobile-pay-popover' : undefined}
                aria-label={isBn ? 'কর পরিশোধের ধরন নির্বাচন' : 'Pay — select payment type'}
                onClick={() => setPayOpen((prev) => !prev)}
                sx={{
                  minWidth: 0,
                  minHeight: 52,
                  px: 0.25,
                  py: 0.5,
                  borderRadius: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 0.25,
                }}
              >
                <Plus size={22} aria-hidden="true" className="shrink-0" />
                <span className="truncate max-w-full">{label}</span>
              </AppButton>
            );
          }

          if (slot.kind === 'more') {
            return (
              <AppButton
                key={slot.id}
                actionType="secondary"
                surface="ghost"
                geometry="compact"
                size="small"
                data-testid="mobile-nav-more"
                aria-current={active ? 'page' : undefined}
                aria-haspopup="dialog"
                aria-expanded={menuOpen}
                className="citizen-bottom-nav__item"
                onClick={() => {
                  setPayOpen(false);
                  onOpenMenu?.();
                }}
                sx={{
                  minWidth: 0,
                  minHeight: 52,
                  px: 0.25,
                  py: 0.5,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 0.25,
                }}
              >
                <Menu size={22} aria-hidden="true" className="shrink-0" />
                <span className="truncate max-w-full">{label}</span>
              </AppButton>
            );
          }

          const Icon = slot.id === 'overview' ? Home : slot.id === 'activity' ? Activity : UsersRound;
          return (
            <Link
              key={slot.id}
              to={slot.path ?? '/dashboard'}
              data-testid={`mobile-nav-${slot.id}`}
              aria-current={active ? 'page' : undefined}
              className="citizen-bottom-nav__item"
            >
              <Icon size={22} aria-hidden="true" className="shrink-0" />
              <span className="truncate max-w-full">{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};
