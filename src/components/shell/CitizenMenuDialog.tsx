import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Activity, Bell, BookOpen, CircleHelp, CreditCard, FileCheck2,
  Globe2, Home, List, LogOut, Receipt, RotateCcw, Route, Settings2,
  ShieldAlert, UserRound, UsersRound, X,
} from 'lucide-react';
import { AppButton, AppIconButton } from '../../design-system/buttons';
import { hasBlockingSubOverlay, useModalFocusRestore } from '../../design-system/modals/useModalHooks';
import { useModalDialogFocusTrap } from './useShellMediaQuery';
import { usePreferences } from '../../shared/PreferencesContext';
import { useSession } from '../../shared/SessionContext';
import { useDomainState } from '../../shared/DomainStateContext';
import {
  CITIZEN_PAY_MENU_OPTIONS,
  isCitizenPrimaryLinkActive,
  MOBILE_GUEST_MENU_NAV_LINKS,
  MOBILE_GUEST_MENU_SERVICE_LINKS,
  MOBILE_TAXPAYER_MENU_ACCOUNT_LINKS,
  MOBILE_TAXPAYER_MENU_NAV_LINKS,
  MOBILE_TAXPAYER_MENU_SERVICE_LINKS,
  type MobileMenuNavOption,
} from './citizenNavConfig';

interface CitizenMenuDialogProps {
  open: boolean;
  onClose: () => void;
  isTaxpayer: boolean;
}

function menuIcon(id: string) {
  switch (id) {
    case 'overview':
    case 'home': return Home;
    case 'activity': return Activity;
    case 'ledger': return BookOpen;
    case 'verify': return Receipt;
    case 'services': return CreditCard;
    case 'certificates': return FileCheck2;
    case 'corrections': return RotateCcw;
    case 'journey': return Route;
    case 'notifications': return Bell;
    case 'beneficiaries': return UsersRound;
    case 'profile': return UserRound;
    case 'settings': return Settings2;
    case 'head-catalogue': return List;
    case 'incident': return ShieldAlert;
    default: return CircleHelp;
  }
}

export const CitizenMenuDialog: React.FC<CitizenMenuDialogProps> = ({ open, onClose, isTaxpayer }) => {
  const { language, setLanguage } = usePreferences();
  const { user, signOutClean } = useSession();
  const { unreadNotificationCount } = useDomainState();
  const location = useLocation();
  const navigate = useNavigate();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState('');

  const bn = language === 'bn';
  const currentOrigin = `${location.pathname}${location.search}`;
  const isSampleWithoutAccount = isTaxpayer && !user.tin;
  const { handleTransitionExited, clearSavedFocus, isTopmost, modalZIndex } = useModalFocusRestore(open, { modalId: 'citizen-menu-dialog' });
  useEffect(() => { if (!open) handleTransitionExited(); }, [open, handleTransitionExited]);
  useModalDialogFocusTrap(open, onClose, dialogRef, {
    isTopmost,
    isSubOverlayBlocked: () => typeof document !== 'undefined' && hasBlockingSubOverlay(document),
  });

  if (!open) return null;

  const go = (path: string, passOrigin = false) => {
    clearSavedFocus();
    onClose();
    navigate(path, passOrigin ? { state: { returnPath: currentOrigin } } : undefined);
  };

  const handleLogout = () => {
    setSignOutError('');
    setSigningOut(true);
    try {
      clearSavedFocus();
      signOutClean();
      onClose();
      navigate('/');
    } catch {
      setSignOutError(bn ? 'লগআউট ব্যর্থ হয়েছে। আবার চেষ্টা করুন।' : 'Log out failed. Please retry.');
    } finally {
      setSigningOut(false);
    }
  };

  const renderItem = (item: MobileMenuNavOption) => {
    const Icon = menuIcon(item.id);
    const [itemPath, itemQuery] = item.path.split('?');
    const active = item.id === 'overview' || item.id === 'activity' || item.id === 'ledger'
      ? isCitizenPrimaryLinkActive(item.id, location.pathname, location.search)
      : itemQuery
        ? location.pathname === itemPath && location.search.includes(itemQuery)
        : location.pathname === itemPath;
    return (
      <AppButton
        key={item.id}
        actionType="secondary"
        surface="ghost"
        data-testid={`mobile-menu-link-${item.id}`}
        aria-current={active ? 'page' : undefined}
        className={`citizen-dialog__link${item.desktopOnly ? ' citizen-dialog__desktop-only' : ''}`}
        onClick={() => go(item.path)}
        sx={{ justifyContent: 'flex-start', width: '100%', minHeight: 44 }}
      >
        <Icon size={19} strokeWidth={1.8} aria-hidden="true" className="shrink-0" />
        <span className="flex-1 text-left">{bn ? item.bn : item.en}</span>
        {item.id === 'notifications' && unreadNotificationCount > 0 && (
          <span className="taxpayer-reference-badge">{unreadNotificationCount}</span>
        )}
      </AppButton>
    );
  };

  return (
    <div
      className="citizen-overlay"
      data-testid="citizen-menu-overlay"
      style={{ zIndex: modalZIndex }}
      onMouseDown={(e) => { if (e.target === e.currentTarget && isTopmost) onClose(); }}
    >
      <div ref={dialogRef} id="citizen-menu-dialog" data-testid="citizen-menu-dialog" data-modal-topmost={isTopmost ? 'true' : 'false'} className="citizen-dialog" role="dialog" aria-modal="true" aria-labelledby="citizen-dialog-title">
        <div className="citizen-dialog__title">
          <h2 id="citizen-dialog-title">{bn ? 'সেবা ও মেনু' : 'Services & menu'}</h2>
          <AppIconButton size="small" aria-label={bn ? 'বন্ধ করুন' : 'Close'} data-testid="citizen-menu-close" onClick={onClose}>
            <X size={20} aria-hidden="true" />
          </AppIconButton>
        </div>

        <nav className="citizen-dialog__navigation" aria-label={bn ? 'সেবার নেভিগেশন' : 'Services navigation'}>
          <p className="citizen-dialog__section-label">{bn ? 'প্রধান নেভিগেশন' : 'Navigation'}</p>
          <div className="citizen-dialog__links">
            {(isTaxpayer ? MOBILE_TAXPAYER_MENU_NAV_LINKS : MOBILE_GUEST_MENU_NAV_LINKS).map(renderItem)}
          </div>

          {isTaxpayer && (
            <div>
              <p className="citizen-dialog__section-label">{bn ? 'কর পরিশোধ' : 'Pay tax'}</p>
              <div className="citizen-dialog__links">
                {CITIZEN_PAY_MENU_OPTIONS.map((opt) => {
                  const OptIcon = opt.id === 'travel-tax' ? Route : CreditCard;
                  return (
                    <AppButton key={opt.id} actionType="secondary" surface="ghost" data-testid={`mobile-menu-pay-${opt.id}`} className="citizen-dialog__link" onClick={() => go(opt.path, true)} sx={{ justifyContent: 'flex-start', width: '100%', minHeight: 44 }}>
                      <OptIcon size={19} strokeWidth={1.8} aria-hidden="true" className="shrink-0" />
                      <span>{bn ? opt.bn : opt.en}</span>
                    </AppButton>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <p className="citizen-dialog__section-label">{bn ? 'সেবা' : 'Services'}</p>
            <div className="citizen-dialog__links">
              {(isTaxpayer ? MOBILE_TAXPAYER_MENU_SERVICE_LINKS : MOBILE_GUEST_MENU_SERVICE_LINKS).map(renderItem)}
            </div>
          </div>

          {isTaxpayer && (
            <div>
              <p className="citizen-dialog__section-label">{bn ? 'অ্যাকাউন্ট' : 'Account'}</p>
              <div className="citizen-dialog__links">{MOBILE_TAXPAYER_MENU_ACCOUNT_LINKS.map(renderItem)}</div>
            </div>
          )}
        </nav>

        <section className="citizen-dialog__account" aria-label={bn ? 'ভাষা ও অ্যাকাউন্ট' : 'Language and account'}>
          <div className="citizen-dialog__language-row">
            <p>{bn ? 'ভাষা' : 'Language'}</p>
            <AppButton actionType="secondary" surface="outlined" size="small" data-testid="mobile-menu-lang-switch" title={bn ? 'ভাষা পরিবর্তন করুন' : 'Switch Language (EN/BN)'} onClick={() => setLanguage(bn ? 'en' : 'bn')} startIcon={<Globe2 size={18} aria-hidden="true" />} sx={{ minHeight: 44 }}>
              {bn ? 'English' : 'বাংলা'}
            </AppButton>
          </div>

          {isTaxpayer ? (
            <AppButton actionType="primary" fullWidth data-testid="mobile-menu-logout" disabled={signingOut} onClick={handleLogout} startIcon={<LogOut size={18} aria-hidden="true" />} sx={{ minHeight: 44 }}>
              {isSampleWithoutAccount ? (bn ? 'ওয়ার্কস্পেস থেকে বের হন' : 'Exit workspace') : (bn ? 'লগআউট' : 'Log out')}
            </AppButton>
          ) : (
            <AppButton actionType="primary" fullWidth data-testid="mobile-menu-login" onClick={() => go(`/login?returnTo=${encodeURIComponent(currentOrigin || '/dashboard')}`)} sx={{ minHeight: 44 }}>
              {bn ? 'লগইন' : 'Log in'}
            </AppButton>
          )}
          {signOutError && <p role="alert" className="text-sm text-citizen-status-error">{signOutError}</p>}
        </section>
      </div>
    </div>
  );
};
