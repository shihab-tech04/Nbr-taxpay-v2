import React from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { AppIconButton } from '../../../design-system/buttons';
import type { BannerSlide, HomeCopy } from '../model/home.types';

const EDGE_CONTROL_SX = {
  p: 0,
  width: 44,
  height: 44,
  minWidth: 44,
  minHeight: 44,
  borderRadius: 0,
  bgcolor: 'transparent',
  '&:hover': { bgcolor: 'transparent' },
} as const;

export function BannerControls({
  slides,
  c,
  userPaused,
  onPrev,
  onNext,
  onTogglePause,
}: {
  slides: BannerSlide[];
  c: HomeCopy;
  userPaused: boolean;
  onPrev: () => void;
  onNext: () => void;
  onTogglePause: () => void;
}) {
  if (slides.length <= 1) return null;

  return (
    <div
      className="home2-slider2__controls"
      role="group"
      aria-label={c.carousel.controlsLabel}
    >
      <AppIconButton
        palette="home"
        surface="arrow"
        className="home2-slider2__arrow home2-slider2__arrow--prev home2-press"
        onClick={onPrev}
        aria-label={c.carousel.prev}
        sx={EDGE_CONTROL_SX}
      >
        <span className="home2-slider2__control-surface" aria-hidden="true">
          <ChevronLeft size={16} aria-hidden="true" />
        </span>
      </AppIconButton>
      <AppIconButton
        palette="home"
        surface="arrow"
        className="home2-slider2__arrow home2-slider2__arrow--next home2-press"
        onClick={onNext}
        aria-label={c.carousel.next}
        sx={EDGE_CONTROL_SX}
      >
        <span className="home2-slider2__control-surface" aria-hidden="true">
          <ChevronRight size={16} aria-hidden="true" />
        </span>
      </AppIconButton>
      <AppIconButton
        palette="home"
        surface="arrow"
        data-testid="home2-slider-pause"
        className="home2-slider2__pause home2-press"
        aria-pressed={userPaused}
        aria-label={userPaused ? c.carousel.resumeLabel : c.carousel.pauseLabel}
        onClick={onTogglePause}
        sx={EDGE_CONTROL_SX}
      >
        <span className="home2-slider2__control-surface" aria-hidden="true">
          {userPaused ? (
            <Play size={13} fill="currentColor" aria-hidden="true" />
          ) : (
            <Pause size={13} fill="currentColor" aria-hidden="true" />
          )}
        </span>
      </AppIconButton>
    </div>
  );
}
