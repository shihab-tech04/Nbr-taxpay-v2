import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight, Globe2, LayoutDashboard, LogOut, Settings2, UserRound,
} from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { usePreferences } from '../../shared/PreferencesContext';
import { useSession } from '../../shared/SessionContext';
import { useDomainState } from '../../shared/DomainStateContext';
import { CitizenDualBrandLockup } from './CitizenBrandPrimitives';
import { CitizenNotificationsButton, CitizenThemeToggle } from './CitizenHeaderControls';
import { useAnchoredMenuKeyboard } from './useShellMediaQuery';

export const PublicHomeHeader: React.FC = () => {
  const { language, setLanguage, themeMode, toggleTheme } = usePreferences();
  const { isAuthenticated, signOutClean } = useSession();
  const { unreadNotificationCount } = useDomainState();
  const location = useLocation();
  const navigate = useNavigate();

  const [profileOpen, setProfileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState('');
  const profileRef = useRef<HTMLDivElement>(null);
  const profileTriggerRef = useRef<HTMLButtonElement>(null);

  const bn = language === 'bn';
  const closeProfile = useCallback(() => setProfileOpen(false), []);

  useEffect(() => {
    setProfileOpen(false);
  }, [location.pathname, location.search]);

  useAnchoredMenuKeyboard({
    open: profileOpen,
    onClose: closeProfile,
    containerRef: profileRef,
    triggerRef: profileTriggerRef,
  });

  const go = (path: string) => {
    setProfileOpen(false);
    navigate(path);
  };

  const handleLogout = () => {
    setSignOutError('');
    setSigningOut(true);
    try {
      signOutClean();
      setProfileOpen(false);
      navigate('/');
    } catch {
      setSignOutError(bn ? 'লগআউট ব্যর্থ। আবার চেষ্টা করুন।' : 'Log out failed. Please retry.');
    } finally {
      setSigningOut(false);
    }
  };

  const isGuideActive =
    location.pathname === '/guides' ||
    (location.pathname === '/support' && new URLSearchParams(location.search).get('contract') === 'user_guide');

  const returnTo = `${location.pathname}${location.search}`;
  const loginHref = `/login?returnTo=${encodeURIComponent(
    location.pathname.startsWith('/support') || location.pathname.startsWith('/guides') ? '/dashboard' : returnTo
  )}`;

  return (
    <header data-testid="public-home-header" className="public-home-header">
      <div className="public-home-header__inner">
        <CitizenDualBrandLockup variant="inner-navbar" isBn={bn} />

        <nav className="public-home-nav" aria-label={bn ? 'প্রধান নেভিগেশন' : 'Primary navigation'}>
          <Link
            to="/"
            data-testid="public-nav-home"
            aria-current={location.pathname === '/' ? 'page' : undefined}
            className="public-home-nav__link"
          >
            {bn ? 'মূল পাতা' : 'Home'}
          </Link>
          <Link
            to="/guides"
            data-testid="public-nav-guide"
            aria-current={isGuideActive ? 'page' : undefined}
            className="public-home-nav__link"
          >
            {bn ? 'ব্যবহার নির্দেশিকা' : 'User guide'}
          </Link>
        </nav>

        <div className="public-home-header__tools">
          <AppButton
            actionType="secondary"
            surface="outlined"
            size="small"
            data-testid="navbar-lang-switch"
            className="public-home-language"
            title={bn ? 'ভাষা পরিবর্তন করুন (EN/BN)' : 'Switch Language (EN/BN)'}
            aria-label={bn ? 'ভাষা পরিবর্তন করুন — English' : 'Switch Language (EN/BN) — বাংলা'}
            onClick={() => setLanguage(bn ? 'en' : 'bn')}
            startIcon={<Globe2 size={16} aria-hidden="true" />}
            sx={{ minHeight: 40, minWidth: 0, px: 1.5 }}
          >
            {bn ? 'EN' : 'বাংলা'}
          </AppButton>

          <CitizenThemeToggle themeMode={themeMode} onToggle={toggleTheme} />

          {isAuthenticated ? (
            <>
              <CitizenNotificationsButton
                unreadCount={unreadNotificationCount}
                isBn={bn}
                onClick={() => go('/notifications')}
              />

              <div ref={profileRef} className="public-home-account">
                <AppButton
                  ref={profileTriggerRef}
                  actionType="secondary"
                  surface="outlined"
                  size="small"
                  data-testid="public-profile-menu-trigger"
                  className="public-home-avatar-trigger"
                  aria-label={bn ? 'প্রোফাইল মেনু' : 'Profile menu'}
                  aria-haspopup="menu"
                  aria-expanded={profileOpen}
                  aria-controls={profileOpen ? 'public-home-profile-menu' : undefined}
                  onClick={() => setProfileOpen((prev) => !prev)}
                  sx={{ minHeight: 40, minWidth: 40, p: 0.75, borderRadius: '9999px' }}
                >
                  <UserRound size={19} aria-hidden="true" />
                </AppButton>

                {profileOpen && (
                  <nav
                    id="public-home-profile-menu"
                    role="menu"
                    data-testid="public-home-profile-menu"
                    className="public-home-profile-menu"
                    aria-label={bn ? 'প্রোফাইল মেনু' : 'Profile menu'}
                  >
                    <AppButton actionType="secondary" surface="ghost" role="menuitem" data-testid="public-profile-dashboard" className="public-home-profile-menu__item" onClick={() => go('/dashboard')} sx={{ justifyContent: 'flex-start', width: '100%', minHeight: 44 }}>
                      <LayoutDashboard size={17} aria-hidden="true" className="shrink-0" />
                      <span>{bn ? 'ড্যাশবোর্ড' : 'Dashboard'}</span>
                    </AppButton>
                    <AppButton actionType="secondary" surface="ghost" role="menuitem" data-testid="public-profile-profile" className="public-home-profile-menu__item" onClick={() => go('/profile')} sx={{ justifyContent: 'flex-start', width: '100%', minHeight: 44 }}>
                      <UserRound size={17} aria-hidden="true" className="shrink-0" />
                      <span>{bn ? 'প্রোফাইল' : 'Profile'}</span>
                    </AppButton>
                    <AppButton actionType="secondary" surface="ghost" role="menuitem" data-testid="public-profile-settings" className="public-home-profile-menu__item" onClick={() => go('/account-settings')} sx={{ justifyContent: 'flex-start', width: '100%', minHeight: 44 }}>
                      <Settings2 size={17} aria-hidden="true" className="shrink-0" />
                      <span>{bn ? 'প্রোফাইল সেটিংস' : 'Profile settings'}</span>
                    </AppButton>
                    <div className="public-home-profile-menu__divider" aria-hidden="true" />
                    <AppButton actionType="secondary" surface="ghost" role="menuitem" data-testid="public-profile-logout" className="public-home-profile-menu__item public-home-profile-menu__item--danger" disabled={signingOut} onClick={handleLogout} sx={{ justifyContent: 'flex-start', width: '100%', minHeight: 44 }}>
                      <LogOut size={17} aria-hidden="true" className="shrink-0" />
                      <span>{bn ? 'লগআউট' : 'Log out'}</span>
                    </AppButton>
                    {signOutError && <p role="alert" className="px-3 py-1 text-sm text-citizen-status-error">{signOutError}</p>}
                  </nav>
                )}
              </div>
            </>
          ) : (
            <AppButton
              actionType="primary"
              geometry="compact"
              size="small"
              data-testid="public-header-login"
              endIcon={<ArrowRight size={16} aria-hidden="true" />}
              onClick={() => navigate(loginHref, { state: { fromPath: returnTo } })}
              sx={{ minHeight: 40, px: 2, whiteSpace: 'nowrap' }}
            >
              {bn ? 'লগইন' : 'Log in'}
            </AppButton>
          )}
        </div>
      </div>
    </header>
  );
};
