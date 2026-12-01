import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AppBar, Badge, Toolbar } from '@mui/material';
import { Bell, Moon, Sun } from 'lucide-react';
import { usePreferences } from '../shared/PreferencesContext';
import { useSession } from '../shared/SessionContext';
import { useDomainState } from '../shared/DomainStateContext';
import { AppButton, AppIconButton } from '../design-system/buttons';
import { NavbarDesktopLinks } from './NavbarDesktopLinks';
import { NavbarAccountMenu } from './NavbarAccountMenu';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, signOutClean } = useSession();
  const { unreadNotificationCount } = useDomainState();
  const { language, setLanguage, themeMode, toggleTheme } = usePreferences();
  const navigate = useNavigate();
  const location = useLocation();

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
      <Toolbar sx={{ justifyContent: 'space-between', gap: { xs: 1, sm: 2, md: 4 }, px: { xs: 1.5, sm: 2, md: 6 }, py: 1.5, minWidth: 0 }}>
        <Link
          to="/"
          data-testid="navbar-brand-link"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          style={{ textDecoration: 'none', color: 'inherit' }}
          className="flex items-center gap-2 min-w-0 shrink group"
        >
          <div className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 rounded-lg bg-teal-700 flex items-center justify-center text-white font-bold shadow-sm transition-transform group-hover:scale-105">
            সহ
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-sm sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white leading-tight truncate">
              Sohojkor · সহজকর
            </span>
            <span className="hidden sm:block text-[10px] text-slate-500 dark:text-slate-400 font-medium tracking-wide uppercase truncate">
              NBR Citizen Tax Portal
            </span>
          </div>
        </Link>

        <NavbarDesktopLinks currentPath={location.pathname} isAuthenticated={isAuthenticated} />

        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <AppButton
            actionType="secondary"
            geometry="compact"
            size="small"
            onClick={() => setLanguage(language === 'en' ? 'bn' : 'en')}
            title="Switch Language (EN/BN)"
            aria-label={language === 'en' ? 'Switch Language (EN/BN) — Bangla' : 'Switch Language (EN/BN) — English'}
            data-testid="navbar-lang-switch"
            sx={{ minHeight: 30, minWidth: 0, px: { xs: 1, sm: 1.5 }, py: 0.5, borderRadius: '6px', fontSize: '0.75rem' }}
          >
            {language === 'en' ? 'বাংলা' : 'EN'}
          </AppButton>

          {isAuthenticated && (
            <AppIconButton
              aria-label={language === 'bn' ? 'বিজ্ঞপ্তি দেখুন' : 'View Notifications'}
              onClick={() => navigate('/notifications')}
              size="small"
              data-testid="navbar-notifications-btn"
              title={language === 'bn' ? 'বিজ্ঞপ্তি' : 'Notifications'}
            >
              <Badge badgeContent={unreadNotificationCount} color="error" max={9}>
                <Bell size={18} />
              </Badge>
            </AppIconButton>
          )}

          <AppIconButton aria-label="Toggle Theme" onClick={toggleTheme} size="small" title="Toggle Theme">
            {themeMode === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </AppIconButton>

          <NavbarAccountMenu
            userName={user.name}
            isAuthenticated={isAuthenticated}
            unreadNotifications={unreadNotificationCount}
            onSignOut={handleSignOut}
          />
        </div>
      </Toolbar>
    </AppBar>
  );
};
