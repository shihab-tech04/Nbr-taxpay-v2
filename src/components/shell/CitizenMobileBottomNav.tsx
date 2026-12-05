import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Activity, BookOpen, CirclePlus, Gift, Home, Plane, Plus } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import {
  CITIZEN_PAY_MENU_OPTIONS,
  CITIZEN_SIGNED_IN_PRIMARY_LINKS,
  isCitizenPrimaryLinkActive,
} from './citizenNavConfig';
import { useAnchoredMenuKeyboard, useMobileInputFocused } from './useShellMediaQuery';

interface CitizenMobileBottomNavProps {
  menuOpen?: boolean;
}

export const CitizenMobileBottomNav: React.FC<CitizenMobileBottomNavProps> = ({ menuOpen = false }) => {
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
        {CITIZEN_SIGNED_IN_PRIMARY_LINKS.map((item) => {
          const active = isCitizenPrimaryLinkActive(item.id, location.pathname, location.search);
          const Icon = item.id === 'overview' ? Home : item.id === 'activity' ? Activity : BookOpen;
          return (
            <Link
              key={item.id}
              to={item.path}
              data-testid={`mobile-nav-${item.id}`}
              aria-current={active ? 'page' : undefined}
              className="citizen-bottom-nav__item"
            >
              <Icon size={20} aria-hidden="true" className="shrink-0" />
              <span className="truncate max-w-full">{isBn ? item.bn : item.en}</span>
            </Link>
          );
        })}

        <AppButton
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
            px: 0.75,
            py: 0.5,
            borderRadius: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: 0.25,
          }}
        >
          <Plus size={20} aria-hidden="true" className="shrink-0" />
          <span className="truncate max-w-full">{isBn ? 'পরিশোধ' : 'Pay'}</span>
        </AppButton>
      </nav>
    </div>
  );
};
