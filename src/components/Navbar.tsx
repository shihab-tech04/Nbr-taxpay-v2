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
          aria-label={language === 'bn' ? 'সহজকর হোম পেজ' : 'Sohojkor Home'}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          style={{ textDecoration: 'none', color: 'inherit' }}
          className="flex items-center gap-1.5 sm:gap-2 min-w-0 shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-[#2c5ead] focus-visible:outline-offset-2"
        >
          <img
            src={`${import.meta.env?.BASE_URL || '/'}branding/nbr-original-ws01.png`}
            alt={language === 'bn' ? 'জাতীয় রাজস্ব বোর্ড, বাংলাদেশ' : 'National Board of Revenue, Bangladesh'}
            width={793}
            height={157}
            className="hidden min-[380px]:block size-[28px] sm:h-auto sm:w-[148px] shrink-0 object-cover sm:object-contain object-left"
          />
          <span aria-hidden="true" className="hidden min-[380px]:block h-7 sm:h-8 w-px shrink-0 bg-[#dfe5ee] dark:bg-slate-700" />
          <img
            src={`${import.meta.env?.BASE_URL || '/'}branding/published/sohojkor-logo-v18.jpg`}
            alt="সহজকর — আমার করেই গড়ব স্বদেশ"
            onError={(e) => {
              const fallback = `${import.meta.env?.BASE_URL || '/'}branding/korbritto-brand-locked.svg`;
              if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
            }}
            className="block h-7 w-[72px] sm:h-10 sm:w-[104px] shrink-0 object-contain object-left rounded"
          />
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
            sx={{ minHeight: 36, minWidth: 0, px: { xs: 1.25, sm: 1.5 }, py: 0.5, borderRadius: '8px', fontSize: '0.875rem' }}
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
