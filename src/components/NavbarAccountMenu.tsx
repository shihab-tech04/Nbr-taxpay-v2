import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Divider, Menu, MenuItem } from '@mui/material';
import { AppButton } from '../design-system/buttons';
import { maskTinForDisplay } from '../shared/tinDisplay';
import { CITIZEN_PAY_MENU_OPTIONS, formatAccountShortName, isCitizenPrimaryLinkActive } from './shell/citizenNavConfig';

interface NavbarAccountMenuProps {
  userName: string;
  userTin?: string;
  isAuthenticated: boolean;
  unreadNotifications?: number;
  onSignOut: () => void;
}

export const NavbarAccountMenu: React.FC<NavbarAccountMenuProps> = ({
  userName,
  userTin,
  isAuthenticated,
  unreadNotifications = 0,
  onSignOut,
}) => {
  const { t, i18n } = useTranslation();
  const bn = i18n.language === 'bn';
  const navigate = useNavigate();
  const location = useLocation();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const handleClose = () => setAnchorEl(null);
  const go = (path: string) => {
    handleClose();
    navigate(path);
  };

  if (!isAuthenticated) {
    return (
      <AppButton
        actionType="primary"
        geometry="compact"
        size="small"
        to="/login"
        sx={{ whiteSpace: 'nowrap', flexShrink: 0, fontSize: '0.875rem', px: { xs: 1.25, sm: 2 } }}
      >
        {t('signIn')}
      </AppButton>
    );
  }

  const shortName = formatAccountShortName(userName);
  const avatarInitial = shortName.charAt(0).toUpperCase() || 'T';
  const overviewActive = isCitizenPrimaryLinkActive('overview', location.pathname, location.search);
  const activityActive = isCitizenPrimaryLinkActive('activity', location.pathname, location.search);
  const ledgerActive = isCitizenPrimaryLinkActive('ledger', location.pathname, location.search);

  const primaryMenuItems: readonly { path: string; active: boolean; label: string }[] = [
    { path: '/dashboard', active: overviewActive, label: bn ? 'সংক্ষিপ্ত বিবরণ' : 'Overview' },
    { path: '/history', active: activityActive, label: bn ? 'লেনদেন' : 'Activity' },
    { path: '/ledger', active: ledgerActive, label: bn ? 'কর লেজার' : 'Tax Ledger' },
    { path: '/certificates', active: location.pathname === '/certificates', label: bn ? 'কর ক্রেডিট সনদপত্র' : 'Tax Credit Certificates' },
    {
      path: '/notifications',
      active: location.pathname === '/notifications',
      label: `${t('notifications')}${unreadNotifications > 0 ? ` (${unreadNotifications})` : ''}`,
    },
  ];

  const accountMenuItems: readonly { path: string; label: string }[] = [
    { path: '/corrections', label: t('corrections') },
    { path: '/drafts', label: bn ? 'সংরক্ষিত খসড়া' : 'Saved Drafts' },
    { path: '/beneficiaries', label: t('beneficiaries') },
    { path: '/profile', label: t('profile') || 'Profile' },
    { path: '/guides', label: bn ? 'ব্যবহার নির্দেশিকা ও প্রশ্নোত্তর' : 'Guides & FAQ' },
    { path: '/support', label: bn ? 'সহায়তা কেন্দ্র' : 'Support Center' },
  ];

  return (
    <div>
      <AppButton
        actionType="secondary"
        surface="soft"
        geometry="pill"
        size="small"
        data-testid="navbar-account-menu-trigger"
        onClick={(event) => setAnchorEl(event.currentTarget)}
        aria-haspopup="menu"
        aria-expanded={Boolean(anchorEl)}
        aria-label={bn ? `${userName} অ্যাকাউন্ট মেনু` : `${userName} account menu`}
        sx={{ pl: 0.75, pr: { xs: 0.75, sm: 1.5 }, py: 0.5, minHeight: 36, minWidth: 0 }}
      >
        <div className="w-6 h-6 rounded-full bg-taxpay-primary text-white flex items-center justify-center text-sm font-bold shrink-0">
          {avatarInitial}
        </div>
        <span className="text-sm font-medium hidden sm:inline truncate max-w-[110px]">{shortName}</span>
      </AppButton>
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleClose}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        <div data-testid="navbar-account-identity" className="px-4 py-2.5 max-w-[260px]">
          <div className="text-sm font-semibold text-citizen-text truncate">{userName}</div>
          <div className="text-sm text-citizen-muted font-mono truncate">
            {userTin ? `TIN: ${maskTinForDisplay(userTin)}` : bn ? 'অসংযুক্ত অ্যাকাউন্ট' : 'Unlinked account'}
          </div>
        </div>
        <Divider />
        {primaryMenuItems.map((item) => (
          <MenuItem
            key={item.path}
            selected={item.active}
            aria-current={item.active ? 'page' : undefined}
            onClick={() => go(item.path)}
          >
            {item.label}
          </MenuItem>
        ))}
        <Divider />
        {CITIZEN_PAY_MENU_OPTIONS.map((opt) => (
          <MenuItem key={opt.id} onClick={() => go(opt.path)}>
            {bn ? opt.bn : opt.en}
          </MenuItem>
        ))}
        <Divider />
        {accountMenuItems.map((item) => (
          <MenuItem
            key={item.path}
            selected={location.pathname === item.path}
            aria-current={location.pathname === item.path ? 'page' : undefined}
            onClick={() => go(item.path)}
          >
            {item.label}
          </MenuItem>
        ))}
        <Divider />
        <MenuItem
          data-testid="navbar-account-logout"
          onClick={() => {
            handleClose();
            onSignOut();
          }}
          sx={{ color: 'error.main' }}
        >
          {t('signOut')}
        </MenuItem>
      </Menu>
    </div>
  );
};
