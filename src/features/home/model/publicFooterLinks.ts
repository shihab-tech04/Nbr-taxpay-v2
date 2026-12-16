import { ArrowUpRight, FileText, SearchCheck, ShieldAlert, ShieldCheck, type LucideIcon } from 'lucide-react';
import type { HomeCopy } from './home.types';

export type PublicFooterLinkAction = 'status' | 'receipts' | 'security' | 'report' | 'nbr';

export interface PublicFooterLinkItem {
  action: PublicFooterLinkAction;
  label: string;
  icon: LucideIcon;
  external?: boolean;
}

/**
 * Exact V1 PUBLIC_FOOTER_LINKS contract (PublicShellShared.tsx):
 * 1. Payment status & details -> record verification
 * 2. Payment records & corrections -> records guide category
 * 3. Security & support -> security guide category
 * 4. Report -> incident report
 * 5. NBR publications -> official external NBR portal
 */
export function buildPublicFooterLinks(c: HomeCopy): PublicFooterLinkItem[] {
  return [
    { action: 'status', label: c.links.status, icon: SearchCheck },
    { action: 'receipts', label: c.links.receipts, icon: FileText },
    { action: 'security', label: c.links.security, icon: ShieldCheck },
    { action: 'report', label: c.nav.report, icon: ShieldAlert },
    { action: 'nbr', label: c.links.nbr, icon: ArrowUpRight, external: true },
  ];
}
