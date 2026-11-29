import { HOME_HELP_GUIDE_BASICS } from './publicHomeHelpBasics';
import { HOME_HELP_GUIDE_EXTRA } from './publicHomeHelpExtra';
import type { HomeHelpGuideEntry } from './publicContentTypes';

export const HOME_HELP_GUIDES: readonly HomeHelpGuideEntry[] = [
  ...HOME_HELP_GUIDE_BASICS,
  ...HOME_HELP_GUIDE_EXTRA,
];
