import { useCallback, useEffect, useRef, useState } from 'react';
import type React from 'react';
import { SLIDER2_TIMING } from '../model/home.manifest';
import type { BannerSlide } from '../model/home.types';
import {
  evaluateSwipeDirection,
  reconcileActiveBannerIndex,
  resolveNextSlideIndex,
  resolvePreviousSlideIndex,
} from './carouselLogic';
import { useDocumentVisibility, usePrefersReducedMotion } from './useCarouselMediaState';
import { useTouchControlsVisibility } from './useTouchControlsVisibility';

export {
  evaluateSwipeDirection,
  reconcileActiveBannerIndex,
  resolveNextSlideIndex,
  resolvePreviousSlideIndex,
};

interface ActiveBannerCursor {
  bannerId: string | null;
  fallbackIndex: number;
}

export function useBannerCarousel(slides: BannerSlide[], paused: boolean) {
  const [cursor, setCursor] = useState<ActiveBannerCursor>(() => ({
    bannerId: slides[0]?.id ?? null,
    fallbackIndex: 0,
  }));
  const [visibleImageReady, setVisibleImageReady] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const [userPaused, setUserPaused] = useState(false);

  const isDocumentVisible = useDocumentVisibility();
  const prefersReducedMotion = usePrefersReducedMotion();

  const containerRef = useRef<HTMLDivElement>(null);
  const carouselRef = useRef<HTMLElement>(null);

  const activeIndex = reconcileActiveBannerIndex(slides, cursor.bannerId, cursor.fallbackIndex);
  const hasControls = slides.length > 1;

  const goNext = useCallback(() => {
    setCursor((prev) => {
      const currentIdx = reconcileActiveBannerIndex(slides, prev.bannerId, prev.fallbackIndex);
      const nextIdx = resolveNextSlideIndex(currentIdx, slides.length);
      return { bannerId: slides[nextIdx]?.id ?? null, fallbackIndex: nextIdx };
    });
  }, [slides]);

  const goPrevious = useCallback(() => {
    setCursor((prev) => {
      const currentIdx = reconcileActiveBannerIndex(slides, prev.bannerId, prev.fallbackIndex);
      const nextIdx = resolvePreviousSlideIndex(currentIdx, slides.length);
      return { bannerId: slides[nextIdx]?.id ?? null, fallbackIndex: nextIdx };
    });
  }, [slides]);

  const {
    touchControlsVisible,
    hideTouchControls,
    isSwiping,
    onSwipeStart,
    onSwipeEnd,
    cancelSwipe,
  } = useTouchControlsVisibility(containerRef, hasControls, activeIndex, userPaused, goNext, goPrevious);

  const toggleUserPaused = useCallback(() => {
    setUserPaused((value) => !value);
  }, []);

  useEffect(() => {
    if (
      slides.length <= 1 ||
      paused ||
      userPaused ||
      prefersReducedMotion ||
      isHovered ||
      hasFocus ||
      touchControlsVisible ||
      isSwiping ||
      !isDocumentVisible
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        goNext();
      }
    }, SLIDER2_TIMING.autoplayIntervalMs);
    return () => window.clearTimeout(timer);
  }, [
    activeIndex,
    slides.length,
    goNext,
    hasFocus,
    isDocumentVisible,
    isHovered,
    isSwiping,
    paused,
    prefersReducedMotion,
    touchControlsVisible,
    userPaused,
  ]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (slides.length <= 1) return;
    const target = event.target as HTMLElement;
    if (
      target !== carouselRef.current &&
      (target.closest('button, a, input, textarea, select, [role="button"]') ||
        target.isContentEditable)
    ) {
      return;
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goPrevious();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      goNext();
    }
  };

  const onPointerEnter = (event: React.PointerEvent) => {
    if (
      event.pointerType === 'mouse' &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches
    ) {
      setIsHovered(true);
    }
  };

  const onPointerLeave = (event: React.PointerEvent) => {
    if (event.pointerType === 'mouse') setIsHovered(false);
  };

  const onFocusCapture = () => setHasFocus(true);

  const onBlurCapture = (event: React.FocusEvent) => {
    if (!containerRef.current?.contains(event.relatedTarget as Node | null)) {
      setHasFocus(false);
      hideTouchControls();
    }
  };

  return {
    activeIndex,
    visibleImageReady,
    setVisibleImageReady,
    hasControls,
    controlsVisible: hasControls && (isHovered || hasFocus || touchControlsVisible),
    userPaused,
    toggleUserPaused,
    isSwiping,
    containerRef,
    carouselRef,
    goNext,
    goPrevious,
    onKeyDown,
    onPointerEnter,
    onPointerLeave,
    onFocusCapture,
    onBlurCapture,
    onSwipeStart,
    onSwipeEnd,
    cancelSwipe,
  };
}
