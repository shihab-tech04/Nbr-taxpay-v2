import { useEffect, useRef, useState, type RefObject } from 'react';
import type { GuideEntry } from '../model/publicHelpGuideContent';

export function useHelpChatBehavior({
  open,
  onClose,
  triggerRef,
}: {
  open: boolean;
  onClose: () => void;
  triggerRef?: RefObject<HTMLElement | null>;
}) {
  const [mobile, setMobile] = useState(false);
  const [guideEntries, setGuideEntries] = useState<readonly GuideEntry[]>([]);
  const [guideLoadError, setGuideLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const panelRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(max-width: 650px)');
    const update = () => setMobile(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!open || guideEntries.length > 0) return;
    let active = true;
    setGuideLoadError(false);
    void import('../model/publicHelpGuideContent')
      .then((mod) => {
        if (active) setGuideEntries(mod.GUIDE_CONTENT);
      })
      .catch(() => {
        if (active) setGuideLoadError(true);
      });
    return () => {
      active = false;
    };
  }, [open, guideEntries.length, loadAttempt]);

  const retryGuides = () => {
    setGuideLoadError(false);
    setLoadAttempt((n) => n + 1);
  };

  useEffect(() => {
    if (!open || !mobile || typeof document === 'undefined') return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();

    const trap = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || !panelRef.current) return;
      const candidates = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.getClientRects().length > 0);
      if (candidates.length === 0) {
        event.preventDefault();
        return;
      }
      const first = candidates[0];
      const last = candidates[candidates.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === panelRef.current)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', trap);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', trap);
    };
  }, [open, mobile]);

  useEffect(() => {
    if (!open && wasOpenRef.current) {
      triggerRef?.current?.focus();
    }
    wasOpenRef.current = open;
  }, [open, triggerRef]);

  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return { mobile, guideEntries, guideLoadError, retryGuides, panelRef };
}

function normalizeHelpText(value: string): string {
  return value.toLocaleLowerCase().replace(/[?!।.,]+/g, ' ').replace(/\s+/g, ' ').trim();
}

export function matchHelpAnswerFromGuides(
  query: string,
  entries: readonly GuideEntry[],
  options: { mobile: boolean; bn: boolean }
): string {
  const { mobile, bn } = options;
  const fallback = bn
    ? 'পেমেন্ট, রসিদ বা ভ্রমণ কর সম্পর্কে প্রশ্ন করুন। বিস্তারিত User guide-এ দেখুন।'
    : 'Ask about payment, receipts or travel tax. See the user guide for more.';
  const normalized = normalizeHelpText(query);
  if (!normalized) return fallback;

  const matches = (keywords: readonly string[]) =>
    keywords.some((keyword) => {
      const term = normalizeHelpText(keyword);
      return (
        term === normalized ||
        (normalized.length >= 5 &&
          (term.includes(normalized) || (term.length >= 8 && normalized.includes(term))))
      );
    });

  const matchedFaq = entries
    .flatMap((group) => group.faqs.map((faq) => ({ keywords: faq.q, answer: faq.a[bn ? 1 : 0] })))
    .find((row) => matches(row.keywords));
  if (matchedFaq) return matchedFaq.answer;

  const matchedStep = entries
    .flatMap((group) =>
      group.steps.map((step) => ({
        keywords: step.title,
        answer: step[mobile ? 'mobile' : 'web'][bn ? 1 : 0],
      }))
    )
    .find((row) => matches(row.keywords));
  if (matchedStep) return matchedStep.answer;

  const matchedTopic = entries.find((group) => matches([group.en, group.bn]));
  if (matchedTopic) return matchedTopic.description[bn ? 1 : 0];

  return fallback;
}
