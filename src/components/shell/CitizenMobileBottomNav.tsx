import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Menu, MenuItem } from '@mui/material';
import { Activity, BookOpen, CreditCard, Home, Plus, Route as RouteIcon } from 'lucide-react';
import { AppButton } from '../../design-system/buttons';

export type CitizenPrimaryLinkId = 'overview' | 'activity' | 'ledger';

export interface CitizenNavOption {
  id: CitizenPrimaryLinkId;
  path: string;
  en: string;
  bn: string;
}

export const CITIZEN_SIGNED_IN_PRIMARY_LINKS: readonly CitizenNavOption[] = [
  { id: 'overview', path: '/dashboard', en: 'Overview', bn: 'সংক্ষিপ্ত বিবরণ' },
  { id: 'activity', path: '/history', en: 'Activity', bn: 'লেনদেন' },
  { id: 'ledger', path: '/ledger', en: 'Tax Ledger', bn: 'কর লেজার' },
] as const;

export const CITIZEN_PAY_MENU_OPTIONS = [
  { id: 'income-tax', path: '/all-taxes', en: 'Pay Income Tax', bn: 'আয়কর পরিশোধ করুন' },
  { id: 'travel-tax', path: '/travel-tax', en: 'Travel Tax', bn: 'ভ্রমণ কর' },
  { id: 'gift-tax', path: '/gift-tax', en: 'Gift Tax', bn: 'দানকর' },
] as const;

export function isCitizenPrimaryLinkActive(
  id: CitizenPrimaryLinkId,
  pathname: string,
  search = ''
): boolean {
  const params = new URLSearchParams(search);
  const tab = params.get('tab') || params.get('activityView');
  const isLedgerTab = tab === 'ledger' || tab === 'financial-ledger';

  if (id === 'overview') {
    return pathname === '/dashboard';
  }
  if (id === 'ledger') {
    return pathname === '/ledger' || (pathname === '/history' && isLedgerTab);
  }
  return pathname === '/history' && !isLedgerTab;
}

export const CitizenMobileBottomNav: React.FC = () => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const location = useLocation();
  const navigate = useNavigate();
  const [payAnchor, setPayAnchor] = useState<HTMLElement | null>(null);

  const closePayMenu = () => setPayAnchor(null);

  return (
    <nav
      data-testid="citizen-mobile-bottom-nav"
      aria-label={isBn ? 'মোবাইল প্রধান নেভিগেশন' : 'Mobile primary navigation'}
      className="lg:hidden sticky bottom-0 inset-x-0 z-20 bg-citizen-surface/95 dark:bg-slate-900/95 backdrop-blur border-t border-citizen-border"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-around px-1 py-1 gap-0.5">
        {CITIZEN_SIGNED_IN_PRIMARY_LINKS.map((item) => {
          const active = isCitizenPrimaryLinkActive(item.id, location.pathname, location.search);
          const Icon = item.id === 'overview' ? Home : item.id === 'activity' ? Activity : BookOpen;
          return (
            <Link
              key={item.id}
              to={item.path}
              data-testid={`mobile-nav-${item.id}`}
              aria-current={active ? 'page' : undefined}
              className={`flex-1 min-w-0 flex flex-col items-center justify-center min-h-[44px] px-1 py-1 rounded-lg text-sm font-medium leading-tight text-center transition-colors ${
                active
                  ? 'text-taxpay-primary dark:text-blue-400 bg-taxpay-tint/70 dark:bg-slate-800'
                  : 'text-citizen-muted dark:text-slate-300 hover:text-citizen-text dark:hover:text-white'
              }`}
            >
              <Icon size={18} aria-hidden="true" className="shrink-0 mb-0.5" />
              <span className="truncate max-w-full">{isBn ? item.bn : item.en}</span>
            </Link>
          );
        })}

        <AppButton
          actionType="primary"
          geometry="compact"
          size="small"
          data-testid="mobile-nav-pay-trigger"
          aria-haspopup="menu"
          aria-expanded={Boolean(payAnchor)}
          aria-label={isBn ? 'কর পরিশোধের ধরন নির্বাচন' : 'Pay — select payment type'}
          onClick={(event) => setPayAnchor(event.currentTarget)}
          sx={{
            flex: 1,
            minWidth: 0,
            minHeight: 44,
            px: 0.75,
            py: 0.5,
            fontSize: '0.875rem',
            lineHeight: 1.2,
            display: 'flex',
            flexDirection: 'column',
            gap: 0.25,
          }}
        >
          <Plus size={18} aria-hidden="true" className="shrink-0" />
          <span className="truncate max-w-full">{isBn ? 'পরিশোধ' : 'Pay'}</span>
        </AppButton>
      </div>

      <Menu
        id="citizen-mobile-pay-popover"
        anchorEl={payAnchor}
        open={Boolean(payAnchor)}
        onClose={closePayMenu}
        anchorOrigin={{ horizontal: 'right', vertical: 'top' }}
        transformOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        {CITIZEN_PAY_MENU_OPTIONS.map((opt) => {
          const OptIcon = opt.id === 'income-tax' ? Plus : opt.id === 'travel-tax' ? RouteIcon : CreditCard;
          return (
            <MenuItem
              key={opt.id}
              data-testid={`mobile-pay-option-${opt.id}`}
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
    </nav>
  );
};
