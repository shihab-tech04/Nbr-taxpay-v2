import React from 'react';
import { Bell, Home, Menu, Plus } from 'lucide-react';
import { AppIconButton } from '../../design-system/buttons';

interface CitizenMobileCompactCornersProps {
  isBn: boolean;
  menuOpen: boolean;
  payOpen: boolean;
  isHomeActive: boolean;
  isNotificationsActive: boolean;
  unreadNotificationCount: number;
  payTriggerRef: React.Ref<HTMLButtonElement>;
  onOpenMenu: () => void;
  onOpenNotifications: () => void;
  onCompactHome: () => void;
  onTogglePay: () => void;
}

const MOBILE_NAV_ICON_SIZE = 20;
const MOBILE_NAV_ICON_STROKE = 2;

export const CitizenMobileCompactCorners: React.FC<CitizenMobileCompactCornersProps> = ({
  isBn,
  menuOpen,
  payOpen,
  isHomeActive,
  isNotificationsActive,
  unreadNotificationCount,
  payTriggerRef,
  onOpenMenu,
  onOpenNotifications,
  onCompactHome,
  onTogglePay,
}) => (
  <nav
    data-testid="mobile-compact-nav"
    aria-label={isBn ? 'সংক্ষিপ্ত নেভিগেশন' : 'Compact navigation'}
    className="citizen-corners taxpayer-mobile-corners"
  >
    <AppIconButton
      data-mobile-dock-more="true"
      aria-label={isBn ? 'মেনু খুলুন' : 'Open menu'}
      aria-haspopup="dialog"
      aria-expanded={menuOpen}
      className="citizen-corner citizen-corner--top-left taxpayer-mobile-corner"
      onClick={onOpenMenu}
    >
      <Menu size={MOBILE_NAV_ICON_SIZE} strokeWidth={MOBILE_NAV_ICON_STROKE} aria-hidden="true" />
    </AppIconButton>
    <AppIconButton
      data-testid="unified-nav-notifications"
      aria-label={isBn ? 'বিজ্ঞপ্তি' : 'Notifications'}
      aria-current={isNotificationsActive ? 'page' : undefined}
      className="citizen-corner citizen-corner--top-right taxpayer-mobile-corner"
      onClick={onOpenNotifications}
    >
      <span className="taxpayer-mobile-corner__icon-wrap">
        <Bell size={MOBILE_NAV_ICON_SIZE} strokeWidth={MOBILE_NAV_ICON_STROKE} aria-hidden="true" />
        {unreadNotificationCount > 0 && (
          <span className="taxpayer-mobile-corner__dot" aria-label={isBn ? 'অপঠিত বিজ্ঞপ্তি' : 'Unread notifications'} />
        )}
      </span>
    </AppIconButton>
    <AppIconButton
      aria-label={isBn ? 'হোম' : 'Home'}
      aria-current={isHomeActive ? 'page' : undefined}
      className="citizen-corner citizen-corner--bottom-left taxpayer-mobile-corner taxpayer-mobile-corner--home"
      onClick={onCompactHome}
    >
      <Home size={MOBILE_NAV_ICON_SIZE} strokeWidth={MOBILE_NAV_ICON_STROKE} aria-hidden="true" />
    </AppIconButton>
    <AppIconButton
      ref={payTriggerRef}
      data-testid="mobile-nav-pay-trigger"
      data-mobile-dock-pay="true"
      aria-label={isBn ? 'কর পরিশোধের ধরন নির্বাচন' : 'Pay — select payment type'}
      aria-haspopup="menu"
      aria-expanded={payOpen}
      aria-controls={payOpen ? 'citizen-mobile-pay-popover' : undefined}
      className="citizen-corner citizen-corner--bottom-right taxpayer-mobile-corner taxpayer-mobile-corner--pay"
      onClick={onTogglePay}
    >
      <Plus size={MOBILE_NAV_ICON_SIZE} strokeWidth={2.15} aria-hidden="true" />
    </AppIconButton>
  </nav>
);
