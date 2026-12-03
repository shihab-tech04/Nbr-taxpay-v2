import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Divider, Menu, MenuItem } from '@mui/material';
import { AppButton } from '../design-system/buttons';
import {
  CITIZEN_PAY_MENU_OPTIONS,
  isCitizenPrimaryLinkActive,
} from './shell/CitizenMobileBottomNav';

interface NavbarAccountMenuProps {
  userName: string;
  isAuthenticated: boolean;
  unreadNotifications?: number;
  onSignOut: () => void;
}

export const NavbarAccountMenu: React.FC<NavbarAccountMenuProps> = ({
  userName,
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

  const overviewActive = isCitizenPrimaryLinkActive('overview', location.pathname, location.search);
  const activityActive = isCitizenPrimaryLinkActive('activity', location.pathname, location.search);
  const ledgerActive = isCitizenPrimaryLinkActive('ledger', location.pathname, location.search);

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
        sx={{ pl: 0.75, pr: { xs: 0.75, sm: 1.5 }, py: 0.5, minHeight: 36, minWidth: 0 }}
      >
        <div className="w-6 h-6 rounded-full bg-taxpay-primary text-white flex items-center justify-center text-sm font-bold">
          {userName.charAt(0)}
        </div>
        <span className="text-sm font-medium hidden sm:inline">{userName.split(' ')[0]}</span>
      </AppButton>
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleClose}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        <MenuItem
          selected={overviewActive}
          aria-current={overviewActive ? 'page' : undefined}
          onClick={() => go('/dashboard')}
        >
          {bn ? 'সংক্ষিপ্ত বিবরণ' : 'Overview'}
        </MenuItem>
        <MenuItem
          selected={activityActive}
          aria-current={activityActive ? 'page' : undefined}
          onClick={() => go('/history')}
        >
          {bn ? 'লেনদেন' : 'Activity'}
        </MenuItem>
        <MenuItem
          selected={ledgerActive}
          aria-current={ledgerActive ? 'page' : undefined}
          onClick={() => go('/ledger')}
        >
          {bn ? 'কর লেজার' : 'Tax Ledger'}
        </MenuItem>
        <MenuItem
          selected={location.pathname === '/certificates'}
          aria-current={location.pathname === '/certificates' ? 'page' : undefined}
          onClick={() => go('/certificates')}
        >
          {bn ? 'কর ক্রেডিট সনদপত্র' : 'Tax Credit Certificates'}
        </MenuItem>
        <MenuItem
          selected={location.pathname === '/notifications'}
          aria-current={location.pathname === '/notifications' ? 'page' : undefined}
          onClick={() => go('/notifications')}
        >
          {t('notifications')}
          {unreadNotifications > 0 ? ` (${unreadNotifications})` : ''}
        </MenuItem>
        <Divider />
        {CITIZEN_PAY_MENU_OPTIONS.map((opt) => (
          <MenuItem key={opt.id} onClick={() => go(opt.path)}>
            {bn ? opt.bn : opt.en}
          </MenuItem>
        ))}
        <Divider />
        <MenuItem
          selected={location.pathname === '/corrections'}
          aria-current={location.pathname === '/corrections' ? 'page' : undefined}
          onClick={() => go('/corrections')}
        >
          {t('corrections')}
        </MenuItem>
        <MenuItem
          selected={location.pathname === '/drafts'}
          aria-current={location.pathname === '/drafts' ? 'page' : undefined}
          onClick={() => go('/drafts')}
        >
          {bn ? 'সংরক্ষিত খসড়া' : 'Saved Drafts'}
        </MenuItem>
        <MenuItem
          selected={location.pathname === '/beneficiaries'}
          aria-current={location.pathname === '/beneficiaries' ? 'page' : undefined}
          onClick={() => go('/beneficiaries')}
        >
          {t('beneficiaries')}
        </MenuItem>
        <MenuItem
          selected={location.pathname === '/profile'}
          aria-current={location.pathname === '/profile' ? 'page' : undefined}
          onClick={() => go('/profile')}
        >
          {t('profile') || 'Profile'}
        </MenuItem>
        <MenuItem
          selected={location.pathname === '/guides'}
          aria-current={location.pathname === '/guides' ? 'page' : undefined}
          onClick={() => go('/guides')}
        >
          {bn ? 'ব্যবহার নির্দেশিকা ও প্রশ্নোত্তর' : 'Guides & FAQ'}
        </MenuItem>
        <Divider />
        <MenuItem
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
