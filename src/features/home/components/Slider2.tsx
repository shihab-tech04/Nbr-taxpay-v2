import React from 'react';
import { isValidHexColor } from '../model/home.colors';
import { FALLBACK_SLIDES } from '../model/home.slides';
import type { BannerSlide, HomeAction, HomeCopy, HomeLang } from '../model/home.types';
import { slider2ThemeStyle } from '../services/bannerService';
import { usePublishedBanners } from '../hooks/usePublishedBanners';
import { useBannerCarousel } from '../hooks/useBannerCarousel';
import { BannerArtwork } from './BannerArtwork';
import { BannerContent } from './BannerContent';
import { BannerControls } from './BannerControls';

function hasSlidePalette(slide?: BannerSlide): boolean {
  return Boolean(
    slide &&
      isValidHexColor(slide.backgroundColor) &&
      isValidHexColor(slide.headingColor) &&
      isValidHexColor(slide.bodyColor) &&
      isValidHexColor(slide.outlineColor)
  );
}

export function Slider2({
  language,
  c,
  onAction,
  paused = false,
}: {
  language: HomeLang;
  c: HomeCopy;
  onAction: (action: HomeAction) => void;
  paused?: boolean;
}) {
  const { slides, bannerStatus, cmsState, isLiveCmsConnected, retryLoad } = usePublishedBanners();
  const carousel = useBannerCarousel(slides, paused);
  const current = slides[carousel.activeIndex];
  const fixedSlide = slides.find((slide) => !slide.serviceCode) ?? FALLBACK_SLIDES[0];

  const currentHeading = current
    ? language === 'bn'
      ? current.headingBn
      : current.headingEn
    : c.carousel.unavailableTitle;

  return (
    <div
      className="home2-slider2"
      data-testid="slider2"
      data-cms-state={cmsState}
      data-cms-live={isLiveCmsConnected}
      data-has-controls={carousel.hasControls ? 'true' : 'false'}
      data-controls-visible={carousel.controlsVisible ? 'true' : 'false'}
      ref={carousel.containerRef}
      onPointerEnter={carousel.onPointerEnter}
      onPointerLeave={carousel.onPointerLeave}
      onFocusCapture={carousel.onFocusCapture}
      onBlurCapture={carousel.onBlurCapture}
    >
      <section
        ref={carousel.carouselRef}
        className="home2-slider2__frame"
        data-testid="home2-desktop-hero"
        role="region"
        aria-roledescription="carousel"
        tabIndex={0}
        aria-label={c.carousel.regionLabel}
        aria-description={c.carousel.regionDescription}
        data-active-slide={carousel.activeIndex}
        data-dragging={carousel.isSwiping}
        data-payment-service={current?.serviceCode}
        data-active-palette={current?.serviceCode && hasSlidePalette(current) ? 'image' : undefined}
        data-banner-id={current?.id}
        data-banner-count={slides.length}
        data-paused={paused || carousel.userPaused}
        data-user-paused={carousel.userPaused ? 'true' : 'false'}
        style={slider2ThemeStyle(current)}
        onKeyDown={carousel.onKeyDown}
        onPointerDown={carousel.onSwipeStart}
        onPointerUp={carousel.onSwipeEnd}
        onPointerCancel={carousel.cancelSwipe}
        onLostPointerCapture={carousel.cancelSwipe}
      >
        <div className="home2-slider2__artwork" aria-hidden="true">
          {slides.map((slide, i) => (
            <div
              key={slide.id}
              className="home2-slider2__layer"
              data-testid="slider2-artwork"
              data-active={i === carousel.activeIndex}
              data-banner-id={slide.id}
              data-banner-service={slide.serviceCode ? slide.id : 'intro'}
              data-banner-kind={slide.serviceCode ? 'service' : 'intro'}
              data-fixed-left="true"
              data-has-mobile-image={slide.mobileImage ? 'true' : 'false'}
              data-banner-palette={hasSlidePalette(slide) ? 'image' : undefined}
              data-payment-service={slide.serviceCode}
              style={slider2ThemeStyle(slide)}
            >
              <BannerArtwork
                key={`${slide.id}:${slide.image}:${slide.mobileImage || ''}`}
                slide={slide}
                visible={i === carousel.activeIndex}
                preload={
                  carousel.visibleImageReady &&
                  slides.length > 1 &&
                  i === (carousel.activeIndex + 1) % slides.length
                }
                mobileMaxWidth={639}
                onVisibleReady={() => carousel.setVisibleImageReady(true)}
              />
            </div>
          ))}
        </div>

        <BannerContent
          slides={slides}
          fixedSlide={fixedSlide}
          language={language}
          c={c}
          bannerStatus={bannerStatus}
          onPayTax={() => onAction('pay')}
          onOtherTax={() => onAction('other')}
          onRetry={retryLoad}
        />
      </section>

      <BannerControls
        slides={slides}
        c={c}
        userPaused={carousel.userPaused}
        onPrev={carousel.goPrevious}
        onNext={carousel.goNext}
        onTogglePause={carousel.toggleUserPaused}
      />

      {slides.length > 0 && (
        <span className="sr-only" role="status" aria-live="polite">
          {c.carousel.slideAnnouncement(carousel.activeIndex, slides.length, currentHeading)}
        </span>
      )}
    </div>
  );
}
