import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAppNavigation } from '../design-system/navigation';

interface NavbarDesktopLinksProps {
  currentPath?: string;
  isAuthenticated: boolean;
}

export const NavbarDesktopLinks: React.FC<NavbarDesktopLinksProps> = ({
  currentPath,
  isAuthenticated,
}) => {
  const { t, i18n } = useTranslation();
  const isBn = i18n.language === 'bn';
  const { currentPath: routerPath, isActive } = useAppNavigation();
  const resolvedPath = currentPath ?? routerPath;

  const linkClass = (path: string) => {
    const active = currentPath !== undefined ? resolvedPath === path : isActive(path, true);
    return `transition-colors whitespace-nowrap shrink-0 pb-1 border-b-2 ${
      active
        ? 'text-[#2c5ead] dark:text-blue-400 border-[#2c5ead]'
        : 'text-slate-600 dark:text-slate-300 border-transparent hover:text-slate-900 dark:hover:text-white'
    }`;
  };

  return (
    <nav className="hidden lg:flex flex-nowrap items-center justify-center gap-x-2 xl:gap-x-3.5 min-w-0 text-sm font-medium">
      <Link to="/" className={linkClass('/')}>
        {t('home')}
      </Link>
      <Link to="/all-taxes" className={linkClass('/all-taxes')}>
        {t('allTaxes')}
      </Link>
      <Link to="/travel-tax" className={linkClass('/travel-tax')}>
        {t('travelTax')}
      </Link>
      <Link to="/gift-tax" className={linkClass('/gift-tax')}>
        {isBn ? 'দানকর' : 'Gift Tax'}
      </Link>
      {isAuthenticated && (
        <>
          <Link to="/dashboard" className={linkClass('/dashboard')}>
            {t('dashboard')}
          </Link>
          <Link to="/profile" className={linkClass('/profile')}>
            {isBn ? 'প্রোফাইল' : 'Profile'}
          </Link>
        </>
      )}
      <Link to="/guides" className={linkClass('/guides')}>
        {isBn ? 'নির্দেশিকা' : 'Guides'}
      </Link>
    </nav>
  );
};
