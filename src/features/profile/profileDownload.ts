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

function runTextBlobDownload(content: string, filename: string, errorBn: string, errorEn: string): { ok: true; filename: string } | { ok: false; error: string } {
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
    return { ok: false, error: `${errorBn} / ${errorEn}` };
  }
}

export function triggerProfileDownload(
  profile: TaxpayerProfile24,
  language: Language
): { ok: true; filename: string } | { ok: false; error: string } {
  const isBn = language === 'bn';
  const content = buildProfileDownloadText(profile, language);
  const tinDigits = profile.tin.replace(/\D/g, '').slice(0, 3) || 'tin';
  const filename = `sohojkor-profile-${tinDigits}.txt`;
  const res = runTextBlobDownload(content, filename, 'প্রোফাইল ডাউনলোড করা যায়নি', 'Unable to download profile document');
  if (res.ok) return res;
  return {
    ok: false,
    error: isBn
      ? 'প্রোফাইল ডাউনলোড করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'
      : 'Unable to download profile document. Please try again.',
  };
}

export function buildSampleCertificateDownloadText(profile: TaxpayerProfile24, language: Language): string {
  const isBn = language === 'bn';
  const header = isBn
    ? 'নমুনা ই-টিআইএন সনদ প্রিভিউ (অফিশিয়াল বা আইনি সনদ নয়)'
    : 'Sample e-TIN Certificate Preview (Not an Official or Legal NBR Certificate)';
  const rows = [
    [isBn ? 'নাম' : 'Name', profile.taxpayerName],
    [isBn ? 'টিআইএন' : 'TIN', formatProfileValue('tin', profile.tin, false)],
    [isBn ? 'কর সার্কেল ও অঞ্চল' : 'Circle & Zone', `${profile.taxesCircle} · ${profile.taxesZone}`],
    [isBn ? 'প্রদানকারী কর্মকর্তা' : 'Issuing Officer', profile.issuingOfficer],
    [isBn ? 'সনদ জারির তারিখ' : 'Issued On', profile.certificateIssuedOn],
    [isBn ? 'পূর্ববর্তী টিআইএন' : 'Previous TIN', formatProfileValue('previousTin', profile.previousTin, false)],
    [isBn ? 'কর অফিসের ফোন' : 'Tax Office Phone', formatProfileValue('taxOfficePhone', profile.taxOfficePhone, false)],
    [isBn ? 'কর অফিস' : 'Tax Office', profile.taxOfficeAddress],
  ];
  return [header, '='.repeat(48), ...rows.map(([k, v]) => `${k}: ${v}`)].join('\n');
}

export function triggerSampleCertificateDownload(
  profile: TaxpayerProfile24,
  language: Language
): { ok: true; filename: string } | { ok: false; error: string } {
  const isBn = language === 'bn';
  const content = buildSampleCertificateDownloadText(profile, language);
  const tinDigits = profile.tin.replace(/\D/g, '').slice(0, 3) || 'tin';
  const res = runTextBlobDownload(content, `sample-etin-certificate-${tinDigits}.txt`, 'ডাউনলোড ব্যর্থ', 'Download failed');
  if (res.ok) return res;
  return {
    ok: false,
    error: isBn
      ? 'নমুনা সনদ ডাউনলোড করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'
      : 'Unable to download sample certificate. Please try again.',
  };
}
