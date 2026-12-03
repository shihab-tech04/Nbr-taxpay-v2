/**
 * Presentation-only TIN mask for non-Profile taxpayer table surfaces.
 * Never use for matching, authorization, storage keys, receipts, certificates, or CSV exports.
 */
export function maskTinForDisplay(tin: string | null | undefined): string {
  const clean = String(tin ?? '').trim();
  if (!clean) return '';
  const savedMatch = /^SAVED_TIN:(\d{4,})$/i.exec(clean);
  if (savedMatch) {
    const digits = savedMatch[1];
    return `${digits.slice(0, 3)}${'*'.repeat(digits.length - 3)}`;
  }
  if (/^\d{4,}$/.test(clean)) {
    return `${clean.slice(0, 3)}${'*'.repeat(clean.length - 3)}`;
  }
  if (/\b\d{12,13}\b/.test(clean)) {
    return clean.replace(/\b(\d{3})(\d{9,10})\b/g, (_m, prefix: string, rest: string) => `${prefix}${'*'.repeat(rest.length)}`);
  }
  return clean.length <= 3 ? '*'.repeat(clean.length) : clean;
}

/**
 * Presentation-only word mask for confirmed/selected taxpayer names in payment entry cards.
 * Keeps complete unmasked identity for edits, final previews, and certificates.
 */
export function maskSelectedPartyName(name: string | null | undefined): string {
  const clean = String(name ?? '');
  if (!clean.trim()) return '';
  const SegmenterCtor = (Intl as typeof Intl & {
    Segmenter?: new (
      locales?: string | string[],
      options?: { granularity?: 'grapheme' | 'word' | 'sentence' }
    ) => { segment: (input: string) => Iterable<{ segment: string }> };
  }).Segmenter;
  const segmenter = SegmenterCtor ? new SegmenterCtor(undefined, { granularity: 'grapheme' }) : null;
  return clean.replace(/\S+/gu, (word) => {
    const chars = segmenter ? Array.from(segmenter.segment(word), (part) => part.segment) : Array.from(word);
    return chars.length > 1 && /^\p{L}/u.test(chars[0])
      ? `${chars[0]}${'*'.repeat(chars.length - 1)}`
      : '*'.repeat(chars.length);
  });
}

