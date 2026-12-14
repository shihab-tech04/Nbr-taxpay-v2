import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Activity, Bell, BookOpen, ChevronDown, CirclePlus, CircleUserRound,
  FileCheck2, Gift, Home, LogOut, Plane, Settings2, UsersRound,
} from 'lucide-react';
import { AppButton } from '../../design-system/buttons';
import { usePreferences } from '../../shared/PreferencesContext';
import { useSession } from '../../shared/SessionContext';
import { useDomainState } from '../../shared/DomainStateContext';
import { CitizenSohojkorLogo } from './CitizenBrandPrimitives';
import {
  CITIZEN_PAY_MENU_OPTIONS,
  isRailLinkActive,
  TAXPAYER_RAIL_PRIMARY_LINKS,
  type TaxpayerRailLinkId,
} from './citizenNavConfig';
import { useAnchoredMenuKeyboard } from './useShellMediaQuery';

const RAIL_ICONS: Record<TaxpayerRailLinkId, React.ComponentType<{ size?: number; 'aria-hidden'?: boolean }>> = {
  overview: Home,
  beneficiaries: UsersRound,
  activity: Activity,
  ledger: BookOpen,
  certificates: FileCheck2,
  notifications: Bell,
};

export const TaxpayerReferenceRail: React.FC = () => {
  const { language, setLanguage } = usePreferences();
  const { user, isAuthenticated, signOutClean } = useSession();
  const { unreadNotificationCount } = useDomainState();
  const location = useLocation();
  const navigate = useNavigate();

  const [payMenuOpen, setPayMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState('');

  const payAnchorRef = useRef<HTMLDivElement>(null);
  const payButtonRef = useRef<HTMLButtonElement>(null);
  const bn = language === 'bn';
  const currentOrigin = `${location.pathname}${location.search}`;
  const closePayMenu = useCallback(() => setPayMenuOpen(false), []);
  const isSampleWithoutAccount = isAuthenticated && !user.tin;

  useEffect(() => {
    setPayMenuOpen(false);
  }, [location.pathname, location.search, user.tin]);

  useAnchoredMenuKeyboard({
    open: payMenuOpen,
    onClose: closePayMenu,
    containerRef: payAnchorRef,
    triggerRef: payButtonRef,
  });

  const handleLogout = () => {
    setSignOutError('');
    setSigningOut(true);
    try {
      signOutClean();
      navigate('/');
    } catch {
      setSignOutError(bn ? 'লগআউট ব্যর্থ। আবার চেষ্টা করুন।' : 'Log out failed. Please retry.');
    } finally {
      setSigningOut(false);
    }
  };

  const openPayOption = (path: string) => {
    setPayMenuOpen(false);
    navigate(path, { state: { returnPath: currentOrigin } });
  };

  return (
    <aside data-testid="taxpayer-reference-rail" className="taxpayer-reference-rail" aria-label={bn ? 'করদাতা ডেস্কটপ নেভিগেশন' : 'Taxpayer desktop navigation'}>
      <div className="min-w-0">
        <AppButton actionType="secondary" surface="ghost" data-testid="taxpayer-rail-brand" className="taxpayer-reference-brand" aria-label={bn ? 'সহজকর মূল পাতা' : 'Sohojkor Home'} onClick={() => navigate('/')} sx={{ justifyContent: 'flex-start', width: '100%', minWidth: 0, p: '4px', minHeight: 48 }}>
          <CitizenSohojkorLogo testId="rail-sohojkor-logo" className="taxpayer-reference-wordmark" />
        </AppButton>

        <div className="taxpayer-reference-pay-anchor" ref={payAnchorRef}>
          <AppButton ref={payButtonRef} actionType="primary" data-testid="taxpayer-rail-pay-trigger" className="taxpayer-reference-main-action" aria-label={bn ? 'কর পরিশোধের মেনু' : 'Pay tax menu'} aria-haspopup="menu" aria-expanded={payMenuOpen} aria-controls={payMenuOpen ? 'taxpayer-pay-menu' : undefined} onClick={() => setPayMenuOpen((prev) => !prev)} sx={{ width: '100%', minWidth: 0, minHeight: 44 }}>
            <CirclePlus size={20} aria-hidden="true" className="shrink-0" />
            <span className="truncate">{bn ? 'কর পরিশোধ' : 'Pay tax'}</span>
            <ChevronDown size={16} aria-hidden="true" className="shrink-0" />
          </AppButton>

          {payMenuOpen && (
            <div id="taxpayer-pay-menu" data-testid="taxpayer-rail-pay-menu" className="taxpayer-reference-pay-menu" role="menu" aria-label={bn ? 'কর পরিশোধের বিকল্প' : 'Payment options'}>
              {CITIZEN_PAY_MENU_OPTIONS.map((opt) => {
                const OptIcon = opt.id === 'income-tax' ? CirclePlus : opt.id === 'travel-tax' ? Plane : Gift;
                return (
                  <AppButton key={opt.id} actionType="secondary" surface="ghost" role="menuitem" data-testid={`rail-pay-option-${opt.id}`} className="taxpayer-reference-pay-option" onClick={() => openPayOption(opt.path)} sx={{ justifyContent: 'flex-start', width: '100%', minWidth: 0, minHeight: 44 }}>
                    <OptIcon size={17} aria-hidden="true" className="shrink-0" />
                    <span className="truncate">{bn ? opt.bn : opt.en}</span>
                  </AppButton>
                );
              })}
            </div>
          )}
        </div>

        <nav className="taxpayer-reference-links" aria-label={bn ? 'করদাতা সেবা' : 'Taxpayer services'}>
          {TAXPAYER_RAIL_PRIMARY_LINKS.map((item) => {
            const Icon = RAIL_ICONS[item.id];
            const active = isRailLinkActive(item.id, location.pathname, location.search);
            return (
              <AppButton key={item.id} actionType="secondary" surface="ghost" data-testid={`rail-link-${item.id}`} className="taxpayer-reference-link-btn" aria-current={active ? 'page' : undefined} onClick={() => navigate(item.path)} sx={{ justifyContent: 'flex-start', width: '100%', minWidth: 0, minHeight: 44, textAlign: 'left' }}>
                <Icon size={20} aria-hidden={true} />
                <span className="min-w-0 flex-1 leading-snug">{bn ? item.bn : item.en}</span>
                {item.id === 'notifications' && unreadNotificationCount > 0 && (
                  <span data-testid="rail-notifications-badge" aria-label={bn ? `${unreadNotificationCount}টি অপঠিত বিজ্ঞপ্তি` : `${unreadNotificationCount} unread notifications`} className="taxpayer-reference-badge">
                    {unreadNotificationCount}
                  </span>
                )}
              </AppButton>
            );
          })}
        </nav>
      </div>

      <div className="taxpayer-reference-rail-bottom">
        <AppButton actionType="secondary" surface="outlined" data-testid="rail-link-profile" className="taxpayer-reference-bottom-btn" aria-current={isRailLinkActive('profile', location.pathname, location.search) ? 'page' : undefined} onClick={() => navigate('/profile')} sx={{ justifyContent: 'flex-start', width: '100%', minWidth: 0, minHeight: 44 }}>
          <CircleUserRound size={17} aria-hidden="true" className="shrink-0" />
          <span className="truncate">{bn ? 'প্রোফাইল' : 'Profile'}</span>
        </AppButton>

        <AppButton actionType="secondary" surface="outlined" data-testid="rail-link-settings" className="taxpayer-reference-bottom-btn" aria-current={isRailLinkActive('settings', location.pathname, location.search) ? 'page' : undefined} onClick={() => navigate('/account-settings')} sx={{ justifyContent: 'flex-start', width: '100%', minWidth: 0, minHeight: 44 }}>
          <Settings2 size={17} aria-hidden="true" className="shrink-0" />
          <span className="truncate">{bn ? 'প্রোফাইল সেটিংস' : 'Profile settings'}</span>
        </AppButton>

        <AppButton actionType="secondary" surface="outlined" data-testid="rail-lang-switch" className="taxpayer-reference-bottom-btn taxpayer-reference-bottom-btn--lang" title={bn ? 'ভাষা পরিবর্তন করুন (EN/BN)' : 'Switch Language (EN/BN)'} aria-label={bn ? 'ভাষা পরিবর্তন করুন — English' : 'Switch Language (EN/BN) — বাংলা'} onClick={() => setLanguage(bn ? 'en' : 'bn')} sx={{ justifyContent: 'space-between', width: '100%', minWidth: 0, minHeight: 44 }}>
          <span className="truncate">{bn ? 'ভাষা' : 'Language'}</span>
          <span className="font-normal">{bn ? 'English' : 'বাংলা'}</span>
        </AppButton>

        <AppButton actionType="secondary" surface="outlined" data-testid="rail-logout-btn" className="taxpayer-reference-bottom-btn" disabled={signingOut} onClick={handleLogout} sx={{ justifyContent: 'flex-start', width: '100%', minWidth: 0, minHeight: 44 }}>
          <LogOut size={17} aria-hidden="true" className="shrink-0" />
          <span className="truncate">
            {isSampleWithoutAccount
              ? (bn ? 'ওয়ার্কস্পেস থেকে বের হন' : 'Exit workspace')
              : (bn ? 'লগআউট' : 'Log out')}
          </span>
        </AppButton>

        {signOutError && (
          <p role="alert" data-testid="rail-logout-error" className="text-sm text-citizen-status-error">
            {signOutError}
          </p>
        )}
      </div>
    </aside>
  );
};
