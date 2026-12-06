export interface TrackScrollState {
  hasOverflow: boolean;
  canScrollLeft: boolean;
  canScrollRight: boolean;
}

const graphemeSegmenter =
  typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('bn', { granularity: 'grapheme' })
    : null;

export function splitGraphemes(value: string): string[] {
  if (!value) return [];
  if (graphemeSegmenter) {
    return Array.from(graphemeSegmenter.segment(value), (seg) => seg.segment);
  }
  return Array.from(value);
}

/**
 * Truncates a label to at most `maxGraphemes` (22 by default, including trailing ellipsis)
 * without splitting Bengali conjuncts or combining marks.
 */
export function truncateGraphemes(
  value: string,
  maxGraphemes = 22
): { text: string; truncated: boolean } {
  const normalized = value.trim();
  const clusters = splitGraphemes(normalized);
  if (clusters.length <= maxGraphemes) {
    return { text: normalized, truncated: false };
  }
  const budget = Math.max(1, maxGraphemes - 1);
  const sliced = clusters.slice(0, budget).join('').trimEnd();
  return { text: `${sliced}…`, truncated: true };
}

export function formatFrequentLastUsedDate(value: string | undefined, isBn: boolean): string {
  if (!value) return '';
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) return '';
  return new Intl.DateTimeFormat(isBn ? 'bn-BD' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'Asia/Dhaka',
  }).format(new Date(parsed));
}

export function measureTrackScrollState(metrics: {
  scrollLeft: number;
  scrollWidth: number;
  clientWidth: number;
}): TrackScrollState {
  const { scrollLeft, scrollWidth, clientWidth } = metrics;
  const hasOverflow = scrollWidth - clientWidth > 2;
  if (!hasOverflow) {
    return { hasOverflow: false, canScrollLeft: false, canScrollRight: false };
  }
  return {
    hasOverflow: true,
    canScrollLeft: scrollLeft > 2,
    canScrollRight: scrollLeft + clientWidth < scrollWidth - 2,
  };
}

export function resolveFrequentShortcutArrowIndex(
  currentIndex: number,
  count: number,
  key: string
): number | null {
  if (count <= 0) return null;
  if (key === 'ArrowRight') return Math.min(count - 1, currentIndex + 1);
  if (key === 'ArrowLeft') return Math.max(0, currentIndex - 1);
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  return null;
}
