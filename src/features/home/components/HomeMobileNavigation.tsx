import React from 'react';
import {
  CircleHelp,
  Home,
  LayoutDashboard,
  LogIn,
  Menu,
  Plus,
  ShieldAlert,
  type LucideIcon,
} from 'lucide-react';
import { AppButton, AppCardButton, AppIconButton } from '../../../design-system/buttons';
import type { HomeAction, HomeCopy } from '../model/home.types';
import { resolvePublicCompactHomeAction } from '../../../components/shell/mobileNavScrollState';

export type PublicBottomNavKey = 'home' | 'guide' | 'report' | null;

const PUBLIC_MOBILE_ICON_SIZE = 20;
const PUBLIC_MOBILE_ICON_STROKE = 2;

const CORNER_BASE_SX = {
  position: 'fixed' as const,
  pointerEvents: 'auto' as const,
  width: 48,
  minWidth: 48,
  height: 48,
  minHeight: 48,
  p: 0,
  borderRadius: '15px',
};

export function HomeMobileNavigation({
  c,
  onAction,
  signedIn = false,
  compact = false,
  menuOpen = false,
  onOpenMenu,
  onResetCompact,
  activeKey = 'home',
}: {
  c: HomeCopy;
  onAction: (action: HomeAction) => void;
  isTablet?: boolean;
  signedIn?: boolean;
  compact?: boolean;
  menuOpen?: boolean;
  onOpenMenu?: () => void;
  onResetCompact?: () => void;
  activeKey?: PublicBottomNavKey;
}) {
  const isBn = c.langSwitch !== 'বাংলা';
  const payLabel = isBn ? 'কর পরিশোধ' : 'Pay tax';

  if (menuOpen) return null;

  if (compact) {
    const handleHome = () => {
      onResetCompact?.();
      if (resolvePublicCompactHomeAction(activeKey) === 'scroll-top') {
        const prefersReduced =
          typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: prefersReduced ? 'instant' : 'smooth' });
      } else {
        onAction('home');
      }
    };

    return (
      <nav
        aria-label={isBn ? 'সংক্ষিপ্ত নেভিগেশন' : 'Compact navigation'}
        data-home2-view="chrome"
        data-testid="public-mobile-compact-nav"
        className="home2-v2-type public-mobile-corners"
      >
        {signedIn && onOpenMenu && (
          <AppIconButton
            onClick={onOpenMenu}
            aria-label={isBn ? 'মেনু খুলুন' : 'Open menu'}
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            data-mobile-dock-more="true"
            className="public-mobile-corner public-mobile-corner--top-left"
            sx={{ ...CORNER_BASE_SX, border: '1px solid #dce4f0', bgcolor: 'rgba(255, 255, 255, 0.96)', color: '#334155' }}
          >
            <Menu size={PUBLIC_MOBILE_ICON_SIZE} strokeWidth={PUBLIC_MOBILE_ICON_STROKE} aria-hidden="true" />
          </AppIconButton>
        )}
        <AppIconButton
          onClick={() => onAction('login')}
          aria-label={signedIn ? c.dashboard : c.login}
          data-testid={signedIn ? 'home2-dashboard-link' : 'home2-compact-login'}
          className="public-mobile-corner public-mobile-corner--top-right public-mobile-corner--accent"
          sx={{ ...CORNER_BASE_SX, border: '1px solid #dce4f0', bgcolor: 'rgba(255, 255, 255, 0.96)', color: '#2c5ead' }}
        >
          {signedIn ? (
            <LayoutDashboard size={PUBLIC_MOBILE_ICON_SIZE} strokeWidth={PUBLIC_MOBILE_ICON_STROKE} aria-hidden="true" />
          ) : (
            <LogIn size={PUBLIC_MOBILE_ICON_SIZE} strokeWidth={PUBLIC_MOBILE_ICON_STROKE} aria-hidden="true" />
          )}
        </AppIconButton>
        <AppIconButton
          onClick={handleHome}
          aria-label={c.nav.home}
          aria-current={activeKey === 'home' ? 'page' : undefined}
          className="public-mobile-corner public-mobile-corner--bottom-left public-mobile-corner--accent"
          sx={{ ...CORNER_BASE_SX, border: '1px solid #dce4f0', bgcolor: 'rgba(255, 255, 255, 0.96)', color: '#2c5ead' }}
        >
          <Home size={PUBLIC_MOBILE_ICON_SIZE} strokeWidth={PUBLIC_MOBILE_ICON_STROKE} aria-hidden="true" />
        </AppIconButton>
        <AppIconButton
          onClick={() => onAction('pay')}
          aria-label={isBn ? 'কর পরিশোধ করুন' : 'Pay tax'}
          data-mobile-dock-pay="true"
          className="public-mobile-corner public-mobile-corner--bottom-right public-mobile-corner--pay"
          sx={{ ...CORNER_BASE_SX, border: '1px solid #24549d', bgcolor: '#2c5ead', color: '#ffffff' }}
        >
          <Plus size={PUBLIC_MOBILE_ICON_SIZE} strokeWidth={2.15} aria-hidden="true" />
        </AppIconButton>
      </nav>
    );
  }

  const tabs: readonly { key: Exclude<PublicBottomNavKey, null>; icon: LucideIcon; label: string; action: HomeAction }[] = [
    { key: 'home', icon: Home, label: c.nav.home, action: 'home' },
    { key: 'guide', icon: CircleHelp, label: c.nav.guideShort, action: 'guide' },
    { key: 'report', icon: ShieldAlert, label: c.nav.report, action: 'report' },
  ];

  return (
    <nav
      aria-label={isBn ? 'মোবাইল প্রধান নেভিগেশন' : 'Mobile primary navigation'}
      data-home2-view="chrome"
      data-testid="public-unified-bottom-nav"
      className="home2-v2-type public-mobile-dock"
    >
      <div className="public-mobile-dock__pill">
        {tabs.map((tab, index) => {
          const active = activeKey === tab.key;
          const Icon = tab.icon;
          return (
            <React.Fragment key={tab.key}>
              {index > 0 && <span aria-hidden="true" className="public-mobile-dock__divider" />}
              <AppCardButton
                onClick={() => onAction(tab.action)}
                aria-current={active ? 'page' : undefined}
                className={`public-mobile-dock__tab${active ? ' public-mobile-dock__tab--active' : ''}`}
                sx={{
                  minWidth: 0, height: 50, minHeight: 50, flex: '1 1 0', display: 'inline-flex', flexDirection: 'column',
                  alignItems: 'center', justifyContent: 'center', gap: '2px', p: '4px 6px', borderRadius: '14px',
                  fontSize: '14px', lineHeight: '16px', fontWeight: 500, textAlign: 'center',
                  color: active ? '#2c5ead' : '#334155', bgcolor: active ? '#eaf2ff' : 'transparent',
                }}
              >
                <Icon size={PUBLIC_MOBILE_ICON_SIZE} strokeWidth={PUBLIC_MOBILE_ICON_STROKE} aria-hidden="true" />
                <span className="public-mobile-dock__label">{tab.label}</span>
              </AppCardButton>
            </React.Fragment>
          );
        })}
      </div>
      <AppButton
        actionType="primary"
        geometry="compact"
        size="small"
        onClick={() => onAction('pay')}
        aria-label={isBn ? 'কর পরিশোধ করুন' : 'Pay tax'}
        className="public-mobile-dock__pay"
        data-mobile-dock-pay="true"
        sx={{ minWidth: 64, height: 60, minHeight: 60, px: 1.5, py: 0, borderRadius: '20px', fontSize: '14px', lineHeight: '18px', fontWeight: 500, textTransform: 'none' }}
      >
        <Plus size={PUBLIC_MOBILE_ICON_SIZE} strokeWidth={2.15} aria-hidden="true" />
        <span>{payLabel}</span>
      </AppButton>
    </nav>
  );
}
