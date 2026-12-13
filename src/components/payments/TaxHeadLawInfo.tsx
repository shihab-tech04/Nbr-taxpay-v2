import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Info } from 'lucide-react';
import { AppIconButton } from '../../design-system/buttons';
import type { Language } from '../../types/tax';
import { getRecordedLedgerLawReference } from '../../shared/ledgerLawReferences';
import { getPaymentHeadLawClassification } from '../../shared/paymentHeadLawReferences';
import { formatSourceHeadSection } from '../../shared/v11SourceHeads';

type Props = {
  language: Language;
  className?: string;
} & (
  | { headId: number; sourceCode: string; headName: string; ledgerSection?: undefined }
  | { ledgerSection: string; headId?: undefined; sourceCode?: undefined; headName?: undefined }
);

let activeLawInfo: { id: string; close: () => void; trigger: HTMLButtonElement | null } | null = null;
let hoverDismissed = false;
const resumeHover = () => { hoverDismissed = false; };

export const TaxHeadLawInfo: React.FC<Props> = (props) => {
  const { language, className = '' } = props;
  const isLedger = typeof props.ledgerSection === 'string';
  const headId = props.headId;
  const label = isLedger ? formatSourceHeadSection(props.ledgerSection) : `${formatSourceHeadSection(props.sourceCode)} — ${props.headName}`;
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const tooltip = useRef<HTMLSpanElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const touchClose = useRef(false);
  const [open, setOpen] = useState(false);
  const bn = language === 'bn';
  const classification = isLedger
    ? (() => {
        const ref = getRecordedLedgerLawReference(props.ledgerSection!, language);
        return ref ? ({ status: 'reference' as const, ...ref }) : null;
      })()
    : getPaymentHeadLawClassification(props.headId!, props.sourceCode!, language);
  const reference = classification?.status === 'reference' ? classification : null;

  const clearClose = useCallback(() => {
    if (timer.current !== undefined) window.clearTimeout(timer.current);
    timer.current = undefined;
  }, []);
  const close = useCallback(() => {
    clearClose();
    if (activeLawInfo?.id === id) activeLawInfo = null;
    setOpen(false);
  }, [clearClose, id]);
  const show = () => {
    clearClose();
    if (activeLawInfo?.id !== id) activeLawInfo?.close();
    activeLawInfo = { id, close, trigger: trigger.current };
    setOpen(true);
  };
  const showFromHover = () => {
    if (hoverDismissed || (activeLawInfo?.id !== id && activeLawInfo?.trigger === document.activeElement)) return;
    show();
  };
  const scheduleClose = () => {
    clearClose();
    timer.current = window.setTimeout(() => {
      if (document.activeElement !== trigger.current) close();
    }, 160);
  };

  useEffect(() => () => {
    if (timer.current !== undefined) window.clearTimeout(timer.current);
    if (activeLawInfo?.id === id) { activeLawInfo = null; hoverDismissed = false; }
    if (typeof window !== 'undefined') window.removeEventListener('pointermove', resumeHover, true);
  }, [id]);

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const anchor = trigger.current;
      const panel = tooltip.current;
      if (!anchor || !panel) return;
      const a = anchor.getBoundingClientRect();
      if (a.bottom <= 0 || a.top >= window.innerHeight || a.right <= 0 || a.left >= window.innerWidth) { close(); return; }
      const gap = 8;
      const margin = 12;
      const width = Math.min(320, window.innerWidth - margin * 2);
      panel.style.width = `${width}px`;
      const height = panel.getBoundingClientRect().height;
      const left = Math.max(margin, Math.min(a.left, window.innerWidth - width - margin));
      const preferredTop = a.bottom + gap + height <= window.innerHeight - margin ? a.bottom + gap : a.top - gap - height;
      panel.style.left = `${left}px`;
      panel.style.top = `${Math.max(margin, Math.min(preferredTop, window.innerHeight - height - margin))}px`;
      panel.style.visibility = 'visible';
    };
    const outside = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Node && !trigger.current?.contains(target) && !tooltip.current?.contains(target)) close();
    };
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && activeLawInfo?.id === id) {
        event.preventDefault();
        event.stopImmediatePropagation();
        hoverDismissed = true;
        window.addEventListener('pointermove', resumeHover, { capture: true, once: true });
        close();
      }
    };
    const scroll = (event: Event) => {
      if (event.target instanceof Node && tooltip.current?.contains(event.target)) return;
      if (isLedger && document.activeElement === trigger.current) { place(); return; }
      close();
    };
    place();
    window.addEventListener('resize', place);
    document.addEventListener('scroll', scroll, true);
    document.addEventListener('pointerdown', outside, true);
    window.addEventListener('keydown', keydown, true);
    return () => {
      window.removeEventListener('resize', place);
      document.removeEventListener('scroll', scroll, true);
      document.removeEventListener('pointerdown', outside, true);
      window.removeEventListener('keydown', keydown, true);
    };
  }, [open, id, isLedger, close]);

  const lawStatusAttr =
    classification?.status === 'reference' ? 'reference-verified'
      : classification?.status === 'historical_only' ? 'historical-only'
        : classification?.status === 'owner_review' ? 'owner-review'
          : 'unverified';

  return (
    <>
      <AppIconButton
        ref={trigger}
        size="small"
        className={className}
        data-testid={isLedger ? 'ledger-law-info' : 'payment-head-law-info'}
        data-law-head-id={headId}
        aria-label={`${bn ? 'আইনি তথ্য: ' : 'Law information: '}${label}`}
        aria-expanded={open}
        aria-describedby={open ? id : undefined}
        sx={{ minWidth: isLedger ? { xs: 44, md: 32 } : 32, minHeight: isLedger ? { xs: 44, md: 32 } : 32, p: 0.25, color: 'var(--citizen-primary)' }}
        onPointerEnter={(event) => { if (event.pointerType === 'mouse') showFromHover(); }}
        onPointerMove={(event) => { if (event.pointerType === 'mouse' && !open) showFromHover(); }}
        onPointerLeave={(event) => { if (event.pointerType === 'mouse') scheduleClose(); }}
        onPointerDown={(event) => { touchClose.current = event.pointerType === 'touch' && open; }}
        onFocus={show}
        onBlur={(event) => { if (!(event.relatedTarget instanceof Node && tooltip.current?.contains(event.relatedTarget))) close(); }}
        onClick={(event) => { event.stopPropagation(); if (touchClose.current) close(); else show(); touchClose.current = false; }}
      >
        <Info size={16} aria-hidden="true" />
      </AppIconButton>
      {open && typeof document !== 'undefined' && createPortal(
        <span
          ref={tooltip}
          id={id}
          role="tooltip"
          data-testid={isLedger ? 'ledger-law-tooltip' : 'payment-head-law-tooltip'}
          data-law-status={lawStatusAttr}
          data-law-crosswalk="unverified"
          data-law-source={classification && 'sourceUrl' in classification ? classification.sourceUrl : undefined}
          className="block rounded-lg border border-citizen-border bg-citizen-surface p-3 text-left text-sm font-normal leading-relaxed text-citizen-text shadow-lg"
          style={{ position: 'fixed', zIndex: 3000, visibility: 'hidden', maxHeight: 'calc(100dvh - 24px)', overflowY: 'auto' }}
          onPointerEnter={clearClose}
          onPointerLeave={scheduleClose}
        >
          <strong className="block text-sm font-normal text-citizen-text">{bn ? 'আইনি তথ্য' : 'Law information'}</strong>
          <span className="mt-1 block">{isLedger ? (bn ? 'উৎসে নথিভুক্ত ধারা: ' : 'Recorded section: ') : (bn ? 'মূল খাতের কোড: ' : 'Source head code: ')}{label}</span>
          {reference ? (
            <>
              <strong className="mt-2 block font-normal text-citizen-text">{bn ? 'আয়কর আইন, ২০২৩ — ধারা ' : 'Income Tax Act, 2023 — Section '}{reference.section}</strong>
              <strong className="block font-normal">{reference.title}</strong>
              <span className="mt-1 block">{reference.description}</span>
              <span className="mt-2 block">
                {isLedger
                  ? (bn ? 'উৎস: বাংলাদেশ কোড। নথিভুক্ত ধারার আইনি তথ্য; পেমেন্টের প্রযোজ্যতা বা কর ক্রেডিটের প্রমাণ নয়। ' : 'Source: Laws of Bangladesh. Statutory information for the recorded reference; not proof of payment applicability or tax credit. ')
                  : (bn ? 'উৎস: বাংলাদেশ কোড (৩০ নভেম্বর ২০২৬)। এটি সংশ্লিষ্ট আইনের তথ্য, অনুমোদিত এনবিআর খাত-ম্যাপিং নয়। করদাতার ক্ষেত্রে প্রযোজ্যতা পৃথকভাবে যাচাই করুন। ' : 'Source: Laws of Bangladesh (30 November 2026). Related statutory provision, not an approved NBR head mapping. Confirm taxpayer applicability separately. ')}
                <a href={reference.sourceUrl} target="_blank" rel="noopener noreferrer" className="font-normal text-citizen-primary underline hover:opacity-80" onMouseDown={(e) => e.preventDefault()}>{bn ? 'আইন দেখুন' : 'Laws of Bangladesh'}</a>
              </span>
            </>
          ) : classification?.status === 'historical_only' ? (
            <>
              <strong className="mt-2 block font-normal text-citizen-text">{classification.itoSection}</strong>
              <span className="mt-1 block">{classification.description}</span>
              <a href={classification.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block font-normal text-citizen-primary underline hover:opacity-80" onMouseDown={(e) => e.preventDefault()}>{bn ? 'আইন দেখুন' : 'Laws of Bangladesh'}</a>
            </>
          ) : classification?.status === 'owner_review' ? (<span className="mt-2 block">{classification.description}</span>
          ) : (
            <span className="mt-2 block">
              {isLedger
                ? (bn ? 'উৎসে নথিভুক্ত ধারার প্রযোজ্য আইন বা সুনির্দিষ্ট বিধান যাচাই করা হয়নি। এটি কর ক্রেডিটের প্রমাণ নয়।' : 'The governing law or exact provision of this source-reported section has not been verified. It does not establish tax credit.')
                : (bn ? 'বর্তমান আইনের সঙ্গে এই খাতের সম্পর্ক যাচাই করা হয়নি। মূল কোডকে বর্তমান আইনের ধারা হিসেবে ব্যবহার করবেন না।' : 'The current statutory mapping for this head has not been verified. Do not treat the source code as a current statutory section.')}
            </span>
          )}
        </span>,
        document.body
      )}
    </>
  );
};
