import { CONTENT_LAST_UPDATED, HOME_HELP_GUIDES } from '../../../shared/publicContent';
import type {
  GuidePair,
  GuideStepEntry,
  HelpGuideCategory,
  HomeHelpGuideEntry,
} from '../../../shared/publicContent';

export type GuideEntry = HomeHelpGuideEntry;
export type { GuidePair, GuideStepEntry, HelpGuideCategory };

export const GUIDE_CONTENT_LAST_UPDATED = CONTENT_LAST_UPDATED;
export const GUIDE_CONTENT: readonly GuideEntry[] = HOME_HELP_GUIDES;
