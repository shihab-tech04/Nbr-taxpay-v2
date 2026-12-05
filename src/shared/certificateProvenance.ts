import type { PaymentLineItem } from '../types/tax';
import {
  classifySourceHeadReference,
  isEconomicAccountingCode,
  isV11HeadReviewBlocked,
  V11_SOURCE_HEADS,
  type SourceHeadFormatContext,
  type V11Head,
} from './v11SourceHeads';

export type LineProvenanceInput = Pick<
  PaymentLineItem,
  'headId' | 'headCode' | 'headNameEn' | 'economicCode' | 'sectionReference' | 'codeProvenance'
>;

export interface ResolvedCertificateLineProvenance {
  matchedHead?: V11Head;
  economicCode?: string;
  sectionReference?: string;
  fallbackCode?: string;
  fallbackContext: SourceHeadFormatContext;
}

/** Match authoritative source head only when BOTH numeric headId AND English name match; never infer from text alone. */
export function resolveSourceHeadForItem(
  item: Pick<PaymentLineItem, 'headId' | 'headNameEn'>
): V11Head | undefined {
  const cleanId = String(item.headId ?? '').trim();
  const cleanName = (item.headNameEn ?? '').trim().toLowerCase();
  if (!/^\d+$/.test(cleanId) || !cleanName) return undefined;
  const matches = V11_SOURCE_HEADS.filter(
    (head) => String(head.id) === cleanId && head.en.trim().toLowerCase() === cleanName
  );
  if (matches.length !== 1) return undefined;
  const matched = matches[0];
  if (!matched || isV11HeadReviewBlocked(matched)) return undefined;
  return matched;
}

export function resolveCertificateLineProvenance(
  item: LineProvenanceInput
): ResolvedCertificateLineProvenance {
  const explicitEco = item.economicCode?.trim() || undefined;
  const rawHeadCode = item.headCode?.trim() || undefined;
  const provenanceEco =
    item.codeProvenance === 'economic-code' && rawHeadCode ? rawHeadCode : undefined;
  const accountingEco =
    isEconomicAccountingCode(rawHeadCode) ? rawHeadCode : undefined;

  const economicCode = explicitEco ?? provenanceEco ?? accountingEco;
  const matchedHead = resolveSourceHeadForItem(item);

  const rawExplicitSection = item.sectionReference?.trim();
  const explicitSection =
    rawExplicitSection && rawExplicitSection !== '—' && rawExplicitSection !== '-' && rawExplicitSection !== economicCode
      ? rawExplicitSection
      : undefined;

  const matchedAccountingEco = Boolean(
    economicCode && classifySourceHeadReference(economicCode, 'economic-code').kind === 'accounting-code'
  );
  const catalogueSection =
    !explicitSection && matchedAccountingEco && matchedHead && matchedHead.codeEn.trim() !== economicCode
      ? matchedHead.codeEn.trim()
      : undefined;

  const sectionReference = explicitSection ?? catalogueSection;
  const fallbackContext: SourceHeadFormatContext =
    item.codeProvenance ?? (isEconomicAccountingCode(rawHeadCode) ? 'economic-code' : 'source-section');

  return {
    matchedHead,
    economicCode,
    sectionReference,
    fallbackCode: !economicCode && !sectionReference ? rawHeadCode : undefined,
    fallbackContext,
  };
}

export function enrichCertificateLineProvenance(item: PaymentLineItem): PaymentLineItem {
  const resolved = resolveCertificateLineProvenance(item);
  return {
    ...item,
    ...(resolved.economicCode ? { economicCode: resolved.economicCode } : {}),
    ...(resolved.sectionReference ? { sectionReference: resolved.sectionReference } : {}),
  };
}

export function formatCertificateLineReferences(
  line: LineProvenanceInput,
  isBn: boolean,
  options?: { receiptColumnLegacyPrefix?: boolean }
): string[] {
  const resolved = resolveCertificateLineProvenance(line);
  const refs: string[] = [];
  const addUnique = (val: string) => {
    const trimmed = val.trim();
    if (trimmed && trimmed !== '—' && !refs.includes(trimmed)) refs.push(trimmed);
  };

  if (resolved.sectionReference) {
    const sectionCls = classifySourceHeadReference(resolved.sectionReference, 'source-section');
    if (sectionCls.kind !== 'empty') addUnique(sectionCls.formatted);
  }

  if (resolved.economicCode) {
    const ecoCls = classifySourceHeadReference(resolved.economicCode, 'economic-code');
    if (ecoCls.kind === 'accounting-code') {
      addUnique(`${isBn ? 'অর্থনৈতিক কোড' : 'Economic code'}: ${ecoCls.formatted}`);
    } else if (ecoCls.kind !== 'empty') {
      addUnique(ecoCls.formatted);
    }
  }

  if (refs.length > 0) return refs;

  const cls = classifySourceHeadReference(resolved.fallbackCode, resolved.fallbackContext);
  if (resolved.fallbackContext === 'economic-code' && cls.kind !== 'accounting-code' && cls.kind !== 'empty') {
    return [cls.formatted];
  }
  if (options?.receiptColumnLegacyPrefix) {
    return [`${isBn ? 'কোড' : 'Code'}: ${cls.formatted}`];
  }
  if (
    cls.kind === 'source-section' ||
    cls.kind === 'explicit-section-label' ||
    cls.kind === 'sro' ||
    cls.kind === 'empty'
  ) {
    return [cls.formatted];
  }
  return [`${isBn ? 'কোড' : 'Code'}: ${cls.formatted}`];
}

export function formatCertificatePdfHeadBadge(line: LineProvenanceInput): string {
  const resolved = resolveCertificateLineProvenance(line);
  if (resolved.sectionReference && resolved.economicCode) {
    const sec = classifySourceHeadReference(resolved.sectionReference, 'source-section').formatted;
    const eco = classifySourceHeadReference(resolved.economicCode, 'economic-code').formatted;
    return `${sec} | ${eco}`;
  }
  if (resolved.economicCode) {
    return classifySourceHeadReference(resolved.economicCode, 'economic-code').formatted;
  }
  if (resolved.sectionReference) {
    return classifySourceHeadReference(resolved.sectionReference, 'source-section').formatted;
  }
  return classifySourceHeadReference(resolved.fallbackCode, resolved.fallbackContext).formatted;
}
