import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Menu, MenuItem } from '@mui/material';
import { CreditCard, Plus, Route as RouteIcon } from 'lucide-react';
import { AppButton } from '../design-system/buttons';
import { useAppNavigation } from '../design-system/navigation';
import {
  CITIZEN_PAY_MENU_OPTIONS,
  CITIZEN_SIGNED_IN_PRIMARY_LINKS,
  isCitizenPrimaryLinkActive,
} from './shell/citizenNavConfig';

interface NavbarDesktopLinksProps {
  currentPath?: string;
  currentSearch?: string;
  isAuthenticated: boolean;
}

export const NavbarDesktopLinks: React.FC<NavbarDesktopLinksProps> = ({
  currentPath,
  currentSearch,
  isAuthenticated,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const location = useLocation();
  const navigate = useNavigate();
  const { currentPath: routerPath, isActive } = useAppNavigation();
  const resolvedPath = currentPath ?? routerPath;
  const resolvedSearch = currentSearch ?? location.search;
  const [payAnchor, setPayAnchor] = useState<HTMLElement | null>(null);

  const isPathActive = (path: string) =>
    currentPath !== undefined ? resolvedPath === path : isActive(path, true);

  const navItemClass = (active: boolean) =>
    `inline-flex items-center h-[36px] transition-colors whitespace-nowrap shrink-0 px-0.5 border-b-2 ${
      active
        ? 'text-taxpay-primary dark:text-blue-400 border-taxpay-primary'
        : 'text-citizen-muted dark:text-slate-300 border-transparent hover:text-citizen-text dark:hover:text-white'
    }`;

  const closePayMenu = () => setPayAnchor(null);

  if (isAuthenticated) {
    return (
      <>
        <nav
          aria-label={isBn ? 'প্রধান নেভিগেশন' : 'Main navigation'}
          className="hidden lg:flex flex-nowrap items-center justify-center gap-x-2.5 xl:gap-x-4 min-w-0 text-sm font-medium"
        >
          {CITIZEN_SIGNED_IN_PRIMARY_LINKS.map((item) => {
            const active = isCitizenPrimaryLinkActive(item.id, resolvedPath, resolvedSearch);
            return (
              <Link
                key={item.id}
                to={item.path}
                data-testid={`navbar-link-${item.id}`}
                aria-current={active ? 'page' : undefined}
                className={navItemClass(active)}
              >
                {isBn ? item.bn : item.en}
              </Link>
            );
          })}

          <Link
            to="/certificates"
            data-testid="navbar-link-certificates"
            aria-current={isPathActive('/certificates') ? 'page' : undefined}
            className={navItemClass(isPathActive('/certificates'))}
          >
            {isBn ? 'সনদসমূহ' : 'Certificates'}
          </Link>

          <AppButton
            actionType="primary"
            geometry="compact"
            size="small"
            data-testid="navbar-pay-trigger"
            aria-haspopup="true"
            aria-expanded={Boolean(payAnchor)}
            aria-controls={payAnchor ? 'citizen-pay-popover' : undefined}
            aria-label={isBn ? 'কর পরিশোধের ধরন নির্বাচন' : 'Pay — select payment type'}
            onClick={(event) => setPayAnchor(event.currentTarget)}
            sx={{ whiteSpace: 'nowrap', flexShrink: 0, fontSize: '0.875rem', px: 1.5, py: 0, minHeight: 36, height: 36 }}
          >
            <Plus size={16} aria-hidden="true" />
            <span>{isBn ? 'পরিশোধ' : 'Pay'}</span>
          </AppButton>
        </nav>

        <Menu
          id="citizen-pay-popover"
          anchorEl={payAnchor}
          open={Boolean(payAnchor)}
          onClose={closePayMenu}
          anchorOrigin={{ horizontal: 'left', vertical: 'bottom' }}
          transformOrigin={{ horizontal: 'left', vertical: 'top' }}
        >
          {CITIZEN_PAY_MENU_OPTIONS.map((opt) => {
            const OptIcon = opt.id === 'income-tax' ? Plus : opt.id === 'travel-tax' ? RouteIcon : CreditCard;
            return (
              <MenuItem
                key={opt.id}
                data-testid={`pay-menu-${opt.id}`}
                onClick={() => {
                  closePayMenu();
                  navigate(opt.path);
                }}
                sx={{ gap: 1, fontSize: '0.875rem', minHeight: 40 }}
              >
                <OptIcon size={17} aria-hidden="true" />
                <span>{isBn ? opt.bn : opt.en}</span>
              </MenuItem>
            );
          })}
        </Menu>
      </>
    );
  }

  return (
    <nav
      aria-label={isBn ? 'প্রধান নেভিগেশন' : 'Main navigation'}
      className="hidden lg:flex flex-nowrap items-center justify-center gap-x-2 xl:gap-x-3.5 min-w-0 text-sm font-medium"
    >
      <Link to="/" aria-current={isPathActive('/') ? 'page' : undefined} className={navItemClass(isPathActive('/'))}>
        {t('home')}
      </Link>
      <Link
        to="/all-taxes"
        aria-current={isPathActive('/all-taxes') ? 'page' : undefined}
        className={navItemClass(isPathActive('/all-taxes'))}
      >
        {t('allTaxes')}
      </Link>
      <Link
        to="/travel-tax"
        aria-current={isPathActive('/travel-tax') ? 'page' : undefined}
        className={navItemClass(isPathActive('/travel-tax'))}
      >
        {t('travelTax')}
      </Link>
      <Link
        to="/gift-tax"
        aria-current={isPathActive('/gift-tax') ? 'page' : undefined}
        className={navItemClass(isPathActive('/gift-tax'))}
      >
        {isBn ? 'দানকর' : 'Gift Tax'}
      </Link>
      <Link
        to="/guides"
        aria-current={isPathActive('/guides') ? 'page' : undefined}
        className={navItemClass(isPathActive('/guides'))}
      >
        {isBn ? 'নির্দেশিকা' : 'Guides'}
      </Link>
    </nav>
  );
};
