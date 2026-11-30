import type { Language } from '../../types/tax';
import { PROFILE_24_FIELD_MANIFEST, type TaxpayerProfile24 } from './profileTypes';
import { formatProfileValue } from './profileUtils';

export function buildProfileDownloadText(profile: TaxpayerProfile24, language: Language): string {
  const isBn = language === 'bn';
  const header = isBn
    ? 'সহজকর করদাতার প্রোফাইল সারসংক্ষেপ (২৪ ক্ষেত্র · প্রদর্শনী রেকর্ড)'
    : 'Sohojkor Taxpayer Profile Summary (24 Fields · Application Record)';

  const lines = PROFILE_24_FIELD_MANIFEST.map((field) => {
    const label = isBn ? field.labelBn : field.labelEn;
    const raw = profile[field.key] || '—';
    const safeValue = formatProfileValue(field.key, raw, false);
    return `${label}: ${safeValue}`;
  });

  return [header, '='.repeat(48), ...lines].join('\n');
}

export function triggerProfileDownload(
  profile: TaxpayerProfile24,
  language: Language
): { ok: true; filename: string } | { ok: false; error: string } {
  const isBn = language === 'bn';
  const content = buildProfileDownloadText(profile, language);
  const tinDigits = profile.tin.replace(/\D/g, '').slice(0, 3) || 'tin';
  const filename = `sohojkor-profile-${tinDigits}.txt`;

  try {
    if (typeof document === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
      throw new Error('Download unavailable in current environment');
    }
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const objectUrl = URL.createObjectURL(blob);
    try {
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = filename;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
    return { ok: true, filename };
  } catch {
    return {
      ok: false,
      error: isBn
        ? 'প্রোফাইল ডাউনলোড করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'
        : 'Unable to download profile document. Please try again.',
    };
  }
}
