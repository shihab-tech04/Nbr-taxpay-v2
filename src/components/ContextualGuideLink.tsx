import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { HelpCircle } from 'lucide-react';
import type { UserGuideId } from '../shared/publicContent';

interface ContextualGuideLinkProps {
  guide: UserGuideId;
  labelEn?: string;
  labelBn?: string;
  className?: string;
}

export const ContextualGuideLink: React.FC<ContextualGuideLinkProps> = ({
  guide,
  labelEn = 'Guide',
  labelBn = 'নির্দেশিকা',
  className = '',
}) => {
  const { i18n } = useTranslation();
  const isBn = i18n.language === 'bn';

  return (
    <Link
      to={`/guides?guide=${encodeURIComponent(guide)}`}
      data-testid={`contextual-guide-link-${guide}`}
      className={`inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-sm font-medium text-[#2c5ead] dark:text-blue-300 hover:bg-[#eef4fc] dark:hover:bg-blue-950/40 transition-colors whitespace-nowrap shrink-0 ${className}`}
    >
      <HelpCircle size={14} aria-hidden="true" />
      <span>{isBn ? labelBn : labelEn}</span>
    </Link>
  );
};
