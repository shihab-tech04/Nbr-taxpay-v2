import { GUIDE_CONTENT_BASICS, type GuideEntry } from './publicHelpGuideBasics';
import { GUIDE_CONTENT_EXTRA } from './publicHelpGuideExtra';

export type { GuideEntry, GuidePair, GuideStepEntry, HelpGuideCategory } from './publicHelpGuideBasics';

export const GUIDE_CONTENT_LAST_UPDATED = '2026-11-14' as const;

export const GUIDE_CONTENT: readonly GuideEntry[] = [
  ...GUIDE_CONTENT_BASICS,
  ...GUIDE_CONTENT_EXTRA,
];
