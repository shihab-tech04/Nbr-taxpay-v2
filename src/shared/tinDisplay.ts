/**
 * Presentation-only TIN mask for non-Profile taxpayer table surfaces.
 * Never use for matching, authorization, storage keys, receipts, certificates, or CSV exports.
 */
export function maskTinForDisplay(tin: string | null | undefined): string {
  const clean = String(tin ?? '').trim();
  if (!clean) return '';
  if (!/^\d{4,}$/.test(clean)) {
    return clean.length <= 3 ? '*'.repeat(clean.length) : clean;
  }
  return `${clean.slice(0, 3)}${'*'.repeat(clean.length - 3)}`;
}
