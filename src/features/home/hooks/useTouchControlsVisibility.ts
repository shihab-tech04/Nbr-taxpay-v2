import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type React from 'react';
import { evaluateSwipeDirection } from './carouselLogic';

export function useTouchControlsVisibility(
  containerRef: RefObject<HTMLDivElement | null>,
  hasControls: boolean,
  activeIndex: number,
  userPaused: boolean,
  goNext: () => void,
  goPrevious: () => void
) {
  const [touchControlsVisible, setTouchControlsVisible] = useState(false);
  const [isSwiping, setIsSwiping] = useState(false);
  const pointerStartRef = useRef<{
    id: number;
    x: number;
    y: number;
    pointerType: string;
  } | null>(null);

  const hideTouchControls = useCallback(() => {
    setTouchControlsVisible(false);
  }, []);

  useEffect(() => {
    if (!hasControls || !touchControlsVisible) return;
    const timer = window.setTimeout(() => setTouchControlsVisible(false), 5_000);
    const onOutside = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node | null)) {
        setTouchControlsVisible(false);
      }
    };
    document.addEventListener('pointerdown', onOutside, true);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('pointerdown', onOutside, true);
    };
  }, [containerRef, hasControls, touchControlsVisible, activeIndex, userPaused]);

  const onSwipeStart = (event: React.PointerEvent<HTMLElement>) => {
    if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
    const target = event.target as HTMLElement;
    if (target.closest('button, a, input, textarea, select, [role="button"]')) return;
    pointerStartRef.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      pointerType: event.pointerType,
    };
    if (event.nativeEvent.isTrusted && event.pointerType === 'mouse') {
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported
      }
    }
    setIsSwiping(true);
  };

  const onSwipeEnd = (event: React.PointerEvent<HTMLElement>) => {
    const start = pointerStartRef.current;
    if (start?.id === event.pointerId) {
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      const direction = hasControls ? evaluateSwipeDirection(dx, dy) : null;
      if (direction === 'next') goNext();
      else if (direction === 'prev') goPrevious();
      else if (hasControls && start.pointerType !== 'mouse' && Math.abs(dx) < 10 && Math.abs(dy) < 10) {
        setTouchControlsVisible((visible) => !visible);
      }
    }
    pointerStartRef.current = null;
    setIsSwiping(false);
  };

  const cancelSwipe = () => {
    pointerStartRef.current = null;
    setIsSwiping(false);
  };

  return {
    touchControlsVisible: hasControls && touchControlsVisible,
    hideTouchControls,
    isSwiping,
    onSwipeStart,
    onSwipeEnd,
    cancelSwipe,
  };
}
