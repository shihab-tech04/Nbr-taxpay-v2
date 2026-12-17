import React, { Suspense, lazy, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, Globe2, Menu } from 'lucide-react';
import { AppButton, AppIconButton } from '../../design-system/buttons';
import { usePreferences } from '../../shared/PreferencesContext';
import { useDomainState } from '../../shared/DomainStateContext';
import { CitizenSohojkorLogo } from './CitizenBrandPrimitives';
import { isMobileDockSlotActive } from './citizenNavConfig';

const CitizenMenuDialog = lazy(() =>
  import('./CitizenMenuDialog').then((m) => ({ default: m.CitizenMenuDialog }))
);

const MOBILE_NAV_ICON_SIZE = 20;
const MOBILE_NAV_ICON_STROKE = 2;

interface CitizenMobileHeaderProps {
  isTaxpayer: boolean;
  menuOpen?: boolean;
  onMenuOpenChange?: (open: boolean) => void;
  compact?: boolean;
}

export const CitizenMobileHeader: React.FC<CitizenMobileHeaderProps> = ({
  isTaxpayer,
  menuOpen,
  onMenuOpenChange,
  compact = false,
}) => {
  const { language, setLanguage } = usePreferences();
  const { unreadNotificationCount } = useDomainState();
  const location = useLocation();
  const navigate = useNavigate();
  const [internalOpen, setInternalOpen] = useState(false);
  const resolvedOpen = menuOpen ?? internalOpen;
  const setMenuOpen = onMenuOpenChange ?? setInternalOpen;
  const [menuMounted, setMenuMounted] = useState(resolvedOpen);
  const bn = language === 'bn';
  const moreActive = isTaxpayer && isMobileDockSlotActive('more', location.pathname, location.search);
  const notifActive = location.pathname === '/notifications';
  const hiddenByCompact = isTaxpayer && compact;

  useEffect(() => {
    if (resolvedOpen) setMenuMounted(true);
  }, [resolvedOpen]);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search, setMenuOpen]);

  return (
    <>
      <header
        data-testid="citizen-mobile-header"
        inert={hiddenByCompact || undefined}
        data-taxpay-own-inert={hiddenByCompact ? 'true' : 'false'}
        className={`citizen-header${hiddenByCompact ? ' citizen-header--hidden' : ''}`}
      >
        <div className="citizen-header__inner citizen-header__inner--standard">
          <AppIconButton
            data-testid="citizen-mobile-menu-trigger"
            data-mobile-dock-more={isTaxpayer && !hiddenByCompact ? 'true' : undefined}
            className={`citizen-mobile-menu-trigger taxpayer-mobile-nav__header-btn${moreActive ? ' taxpayer-mobile-nav__header-btn--active' : ''}`}
            aria-label={bn ? 'মেনু খুলুন' : 'Open menu'}
            aria-haspopup="dialog"
            aria-expanded={resolvedOpen}
            aria-current={moreActive ? 'page' : undefined}
            aria-controls={resolvedOpen ? 'citizen-menu-dialog' : undefined}
            onClick={() => setMenuOpen(true)}
            size="small"
          >
            <Menu size={MOBILE_NAV_ICON_SIZE} strokeWidth={MOBILE_NAV_ICON_STROKE} aria-hidden="true" />
          </AppIconButton>

          <AppButton
            actionType="secondary"
            surface="ghost"
            data-testid="mobile-header-brand-link"
            className="citizen-brand"
            aria-label={bn ? 'সহজকর মূল পাতা' : 'Sohojkor Home'}
            onClick={() => navigate('/')}
            sx={{ minHeight: 44, px: 1, minWidth: 0 }}
          >
            <CitizenSohojkorLogo testId="mobile-header-sohojkor-logo" className="citizen-brand__wordmark" />
          </AppButton>

          <div className="citizen-header__utilities">
            {isTaxpayer ? (
              <AppIconButton
                data-testid="mobile-header-notifications-btn"
                className={`citizen-header__notification taxpayer-mobile-nav__header-btn${notifActive ? ' taxpayer-mobile-nav__header-btn--active' : ''}`}
                aria-label={bn ? 'বিজ্ঞপ্তি' : 'Notifications'}
                aria-current={notifActive ? 'page' : undefined}
                title={bn ? 'বিজ্ঞপ্তি' : 'Notifications'}
                onClick={() => navigate('/notifications')}
                size="small"
              >
                <Bell size={MOBILE_NAV_ICON_SIZE} strokeWidth={MOBILE_NAV_ICON_STROKE} aria-hidden="true" />
                {unreadNotificationCount > 0 && (
                  <span
                    data-testid="mobile-header-notifications-badge"
                    aria-label={bn ? `${unreadNotificationCount}টি অপঠিত বিজ্ঞপ্তি` : `${unreadNotificationCount} unread notifications`}
                    className="citizen-header__badge"
                  >
                    {unreadNotificationCount}
                  </span>
                )}
              </AppIconButton>
            ) : (
              <AppButton
                actionType="secondary"
                surface="outlined"
                size="small"
                data-testid="navbar-lang-switch"
                title={bn ? 'ভাষা পরিবর্তন করুন (EN/BN)' : 'Switch Language (EN/BN)'}
                aria-label={bn ? 'ভাষা পরিবর্তন করুন — English' : 'Switch Language (EN/BN) — বাংলা'}
                onClick={() => setLanguage(bn ? 'en' : 'bn')}
                startIcon={<Globe2 size={16} aria-hidden="true" />}
                sx={{ minHeight: 44, minWidth: 0, px: 1.25 }}
              >
                {bn ? 'EN' : 'বাংলা'}
              </AppButton>
            )}
          </div>
        </div>
      </header>

      {menuMounted && (
        <Suspense fallback={null}>
          <CitizenMenuDialog open={resolvedOpen} onClose={() => setMenuOpen(false)} isTaxpayer={isTaxpayer} />
        </Suspense>
      )}
    </>
  );
};
