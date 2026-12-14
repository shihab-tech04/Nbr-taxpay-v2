import { ArrowUpRight, CircleHelp, ShieldAlert, type LucideIcon } from 'lucide-react';
import type { HomeCopy } from './home.types';

export interface PublicFooterLinkItem {
  action: 'guide' | 'report' | 'nbr';
  label: string;
  icon: LucideIcon;
  external?: boolean;
}

export function buildPublicFooterLinks(c: HomeCopy): PublicFooterLinkItem[] {
  return [
    { action: 'guide', label: c.nav.guide, icon: CircleHelp },
    { action: 'report', label: c.nav.report, icon: ShieldAlert },
    { action: 'nbr', label: c.links.nbr, icon: ArrowUpRight, external: true },
  ];
}
