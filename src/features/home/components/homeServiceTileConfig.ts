import { HOME_COLORS } from '../model/home.colors';
import type { HomeCopy } from '../model/home.types';

export function buildSecondaryTiles(f: HomeCopy['features'], variant: 'desktop' | 'mobile') {
  return {
    side: [
      {
        benefit: 'certificates' as const,
        delay: variant === 'mobile' ? 260 : 320,
        art: 'certificate' as const,
        title: f.certs.title,
        body: f.certs.body,
        action: 'certificates' as const,
        tone: 'bg-[#e4e1f2]',
        bodyTone: 'text-[#46465f]',
        bgColor: HOME_COLORS.bentoCertificates,
        accent: '#ccc7e5',
      },
      {
        benefit: 'corrections' as const,
        delay: variant === 'mobile' ? 300 : 360,
        art: 'edit' as const,
        title: f.corrections.title,
        body: f.corrections.body,
        action: 'corrections' as const,
        tone: 'bg-[#efe2e4]',
        bodyTone: 'text-[#5b474b]',
        bgColor: HOME_COLORS.bentoCorrections,
        accent: '#dfc5c9',
      },
    ],
    row: [
      {
        benefit: 'pay-again' as const,
        delay: variant === 'mobile' ? 340 : 400,
        art: 'repeat' as const,
        title: f.again.title,
        body: f.again.body,
        action: 'again' as const,
        tone: 'bg-[#ece5d8]',
        bodyTone: 'text-[#534c42]',
        bgColor: variant === 'mobile' ? HOME_COLORS.bentoPayAgainMobile : HOME_COLORS.bentoPayAgainDesktop,
        accent: '#dcd2c1',
      },
      {
        benefit: 'saved-drafts' as const,
        delay: variant === 'mobile' ? 380 : 440,
        art: 'folder' as const,
        title: f.drafts.title,
        body: f.drafts.body,
        action: 'drafts' as const,
        tone: 'bg-[#e2eee2]',
        bodyTone: 'text-[#415344]',
        bgColor: HOME_COLORS.bentoDrafts,
        accent: '#c8dec8',
      },
      {
        benefit: 'security' as const,
        delay: variant === 'mobile' ? 420 : 480,
        art: 'shield' as const,
        title: f.secure.title,
        body: f.secure.body,
        action: 'security' as const,
        tone: 'bg-[#e3ebf6]',
        bodyTone: 'text-[#42526b]',
        bgColor: HOME_COLORS.bentoSecurity,
        accent: '#c6d5ec',
      },
    ],
  };
}
