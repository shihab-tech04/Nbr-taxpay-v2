import React, { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, Globe2, Menu } from 'lucide-react';
import { AppButton, AppIconButton } from '../../design-system/buttons';
import { usePreferences } from '../../shared/PreferencesContext';
import { useDomainState } from '../../shared/DomainStateContext';
import { CitizenSohojkorLogo } from './CitizenBrandPrimitives';
import { CitizenMenuDialog } from './CitizenMenuDialog';

interface CitizenMobileHeaderProps {
  isTaxpayer: boolean;
  menuOpen?: boolean;
  onMenuOpenChange?: (open: boolean) => void;
}

export const CitizenMobileHeader: React.FC<CitizenMobileHeaderProps> = ({
  isTaxpayer,
  menuOpen,
  onMenuOpenChange,
}) => {
  const { language, setLanguage } = usePreferences();
  const { unreadNotificationCount } = useDomainState();
  const location = useLocation();
  const navigate = useNavigate();
  const [internalOpen, setInternalOpen] = React.useState(false);
  const resolvedOpen = menuOpen ?? internalOpen;
  const setMenuOpen = onMenuOpenChange ?? setInternalOpen;
  const bn = language === 'bn';

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search, setMenuOpen]);

  return (
    <>
      <header data-testid="citizen-mobile-header" className="citizen-header">
        <div className="citizen-header__inner citizen-header__inner--standard">
          <AppIconButton
            data-testid="citizen-mobile-menu-trigger"
            className="citizen-mobile-menu-trigger"
            aria-label={bn ? 'মেনু খুলুন' : 'Open menu'}
            aria-haspopup="dialog"
            aria-expanded={resolvedOpen}
            aria-controls={resolvedOpen ? 'citizen-menu-dialog' : undefined}
            onClick={() => setMenuOpen(true)}
            size="small"
          >
            <Menu size={22} aria-hidden="true" />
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
                className="citizen-header__notification"
                aria-label={bn ? 'বিজ্ঞপ্তি' : 'Notifications'}
                title={bn ? 'বিজ্ঞপ্তি' : 'Notifications'}
                onClick={() => navigate('/notifications')}
                size="small"
              >
                <Bell size={21} aria-hidden="true" />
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

      <CitizenMenuDialog open={resolvedOpen} onClose={() => setMenuOpen(false)} isTaxpayer={isTaxpayer} />
    </>
  );
};
