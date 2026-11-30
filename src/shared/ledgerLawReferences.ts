import type { Language } from '../types/tax';
import { getPaymentHeadLawReference } from './paymentHeadLawReferences';

// Exact statutory identity, never a guess from payment category, source code,
// amount, or a bare section number. The source's law applicability is unverified.
const EXPLICIT_ACT_SECTIONS: Readonly<Record<string, readonly [number, string]>> = Object.freeze({
  '86': [8, '50'],
  '87': [10, '50B'],
  '88': [46, '52DD'],
  '89': [12, '52(1)(a)'],
  '90': [17, '52AA(1)(1)'],
  '91': [16, '52A'],
  '92': [83, '53K'],
  '93': [68, '53D(1)'],
  '94': [71, '53E(1)'],
  '95': [49, '52JJ'],
  '96': [48, '52I'],
  '97': [57, '52U'],
  '100': [77, '53G'],
  '101': [78, '53GG'],
  '102': [75, '53F'],
  '105': [45, '52D'],
  '106': [11, '51'],
  '107': [9, '50A'],
  '108': [55, '52R'],
  '109': [60, '53A'],
  '110': [53, '52P'],
  '111': [44, '52C'],
  '112': [70, '53DDD'],
  '113': [56, '52T'],
  '114': [52, '52N'],
  '115': [58, '52V'],
  '116': [74, '53EE'],
  '117': [87, '54(a)'],
  '118': [89, '55'],
  '119': [90, '56(1)(1)'],
  '120': [59, '53'],
  '121': [62, '53B'],
  '122': [42, '52AAA'],
  '123': [63, '53BB'],
  '124': [54, '52Q'],
  '125': [79, '53H'],
  '126': [76, '53FF'],
  '127': [86, '53P'],
  '128': [80, '53HH'],
  '129': [43, '52B'],
  '130': [47, '52F'],
  '131': [50, '52K'],
  '133': [66, '53C'],
  '135': [84, '53M'],
  '136': [85, '53N'],
  '137': [64, '53BBB'],
  '138': [169, '53Q(1)'],
  '139': [170, '53R(1)'],
  '143': [118, '57'],
  '144': [119, '57A'],
  '152': [122, '68A'],
  '153': [123, '68B'],
  '154-155': [121, '64'],
  '162': [124, '73A'],
  '173-174': [125, '74'],
  '214': [145, '135'],
  '259': [126, '102'],
  '260': [127, '103A'],
  '265': [135, '124(3)'],
  '266': [133, '124(1)'],
  '267': [131, '123(1)'],
  '268': [137, '124A'],
  '269': [139, '125'],
  '270': [140, '126'],
  '271': [141, '127'],
  '272': [142, '128'],
  '273': [143, '129A'],
  '274': [144, '129B'],
  '275': [146, '137'],
  '276': [128, '107G'],
  '277': [129, '107H'],
  '278': [130, '107HH'],
  '291': [147, '158'],
});

export function getRecordedLedgerLawReference(recordedSection: string, language: Language) {
  const normalized = recordedSection
    .trim()
    .replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)))
    .replace(/[–—‑]/g, '-')
    .replace(/\s+/g, ' ');
  const match = /^(?:Income Tax Act,?\s*2023|আয়কর আইন,?\s*2023|আয়কর আইন,?\s*2023)\s*(?:[-,:]\s*)?(?:Section|ধারা)\s+(\d+(?:\s*-\s*\d+)?)$/i.exec(
    normalized
  );
  const key = match?.[1].replace(/\s/g, '');
  if (!key || !Object.prototype.hasOwnProperty.call(EXPLICIT_ACT_SECTIONS, key)) return null;
  const [id, sourceCode] = EXPLICIT_ACT_SECTIONS[key];
  return getPaymentHeadLawReference(id, sourceCode, language);
}
