import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AppBar, Toolbar } from '@mui/material';
import { usePreferences } from '../shared/PreferencesContext';
import { useSession } from '../shared/SessionContext';
import { useDomainState } from '../shared/DomainStateContext';
import { NavbarDesktopLinks } from './NavbarDesktopLinks';
import { NavbarAccountMenu } from './NavbarAccountMenu';
import { CitizenDualBrandLockup } from './shell/CitizenBrandPrimitives';
import {
  CitizenLanguageToggle,
  CitizenNotificationsButton,
  CitizenThemeToggle,
} from './shell/CitizenHeaderControls';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, signOutClean } = useSession();
  const { unreadNotificationCount } = useDomainState();
  const { language, setLanguage, themeMode, toggleTheme } = usePreferences();
  const navigate = useNavigate();
  const location = useLocation();
  const isBn = language === 'bn';

  const handleSignOut = () => {
    signOutClean();
    navigate('/');
  };

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        bgcolor: themeMode === 'light' ? 'rgba(255, 255, 255, 0.9)' : 'rgba(30, 41, 59, 0.9)',
        backdropFilter: 'blur(8px)',
        borderBottom: '1px solid',
        borderColor: themeMode === 'light' ? 'slate.200' : 'slate.800',
        color: 'text.primary',
      }}
    >
      <Toolbar sx={{ justifyContent: 'space-between', gap: { xs: 1, sm: 1.5 }, px: { xs: 1.5, sm: 2, lg: 2, xl: 2.5 }, py: 1.5, minWidth: 0, maxWidth: '100%' }}>
        <CitizenDualBrandLockup variant="inner-navbar" isBn={isBn} />

        <NavbarDesktopLinks
          currentPath={location.pathname}
          currentSearch={location.search}
          isAuthenticated={isAuthenticated}
        />

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <CitizenLanguageToggle
            variant="inner-navbar"
            label={language === 'en' ? 'বাংলা' : 'EN'}
            ariaLabel={language === 'en' ? 'Switch Language (EN/BN) — Bangla' : 'Switch Language (EN/BN) — English'}
            testId="navbar-lang-switch"
            onToggle={() => setLanguage(language === 'en' ? 'bn' : 'en')}
          />

          {isAuthenticated && (
            <CitizenNotificationsButton
              unreadCount={unreadNotificationCount}
              isBn={isBn}
              onClick={() => navigate('/notifications')}
            />
          )}

          <CitizenThemeToggle themeMode={themeMode} onToggle={toggleTheme} />

          <NavbarAccountMenu
            userName={user.name}
            userTin={user.tin}
            isAuthenticated={isAuthenticated}
            unreadNotifications={unreadNotificationCount}
            onSignOut={handleSignOut}
          />
        </div>
      </Toolbar>
    </AppBar>
  );
};

