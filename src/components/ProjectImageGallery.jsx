import React, { useState, useMemo, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Image as ImageIcon, Maximize2, X } from 'lucide-react';
import { resolveImageUrl } from '../services/api';

const SLOT_LABELS = {
  slide_1: 'Carousel Image 1',
  slide_2: 'Carousel Image 2',
  slide_3: 'Carousel Image 3',
  slide_4: 'Carousel Image 4',
  slide_5: 'Carousel Image 5',
  title: 'Title & Landing Page',
  explanatory: 'System Flow & UI',
  feature: 'Core Feature View',
  architecture: 'Workflow & Output',
};

export default function ProjectImageGallery({
  images = [],
  fallbackTitleUrl = null,
  projectTitle = 'Project',
  compact = false,
  showThumbnails = true,
  aspectClass = 'aspect-[16/10]',
}) {
  const slides = useMemo(() => {
    const valid = (Array.isArray(images) ? images : []).filter((img) => img && img.url);
    if (valid.length > 0) {
      return [...valid]
        .sort((a, b) => (a.display_order || 0) - (b.display_order || 0))
        .map((img, idx) => ({
          id: img.id || `${img.slot || 'slide'}-${idx}`,
          slot: img.slot || `slide_${idx + 1}`,
          label: img.label || SLOT_LABELS[img.slot] || `Carousel Image ${idx + 1}`,
          url: resolveImageUrl(img.url),
        }));
    }
    if (fallbackTitleUrl) {
      return [
        {
          id: 'fallback-title',
          slot: 'slide_1',
          label: 'Project Preview',
          url: resolveImageUrl(fallbackTitleUrl),
        },
      ];
    }
    return [];
  }, [images, fallbackTitleUrl]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    setActiveIndex(0);
  }, [projectTitle, slides.length]);

  useEffect(() => {
    if (!lightboxOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight' && slides.length > 1) {
        setActiveIndex((prev) => (prev + 1) % slides.length);
      }
      if (e.key === 'ArrowLeft' && slides.length > 1) {
        setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, slides.length]);

  if (slides.length === 0) {
    return (
      <div
        className={`w-full rounded-2xl border border-slate-200 bg-slate-100 flex flex-col items-center justify-center text-slate-400 ${aspectClass}`}
      >
        <div className="h-10 w-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center mb-2 shadow-sm">
          <ImageIcon className="h-5 w-5 text-slate-400" />
        </div>
        <span className="text-xs font-medium text-slate-500">No showcase visuals uploaded</span>
      </div>
    );
  }

  const safeIndex = Math.min(activeIndex, slides.length - 1);
  const current = slides[safeIndex];

  const handlePrev = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setActiveIndex((prev) => (prev + 1) % slides.length);
  };

  return (
    <>
      <div className="space-y-3 select-none">
        {/* Main Carousel Frame */}
        <div
          className={`group relative w-full overflow-hidden rounded-2xl border border-slate-200/90 bg-[#081226] shadow-sm ${aspectClass}`}
        >
          <img
            src={current.url}
            alt={`${projectTitle} - ${current.label}`}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />

          {/* Subtle gradient scrim for legibility */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#050B18]/65 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#050B18]/80 via-[#050B18]/30 to-transparent" />

          {/* Top Bar */}
          <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#081226]/75 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md">
              <span className="font-mono text-[10px] text-[#60A5FA]">
                {String(safeIndex + 1).padStart(2, '0')}/{String(slides.length).padStart(2, '0')}
              </span>
              {!compact && <span className="truncate max-w-[190px] text-slate-100">{current.label}</span>}
            </span>

            {!compact && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setLightboxOpen(true);
                }}
                aria-label="Expand image view"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-[#081226]/75 text-white opacity-0 transition-all duration-200 hover:bg-[#1D63FF] hover:border-[#1D63FF] group-hover:opacity-100 focus:opacity-100 backdrop-blur-md"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Left / Right Controls */}
          {slides.length > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous carousel image"
                className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-[#081226]/75 text-white opacity-0 transition-all duration-200 hover:bg-[#1D63FF] hover:border-[#1D63FF] group-hover:opacity-100 focus:opacity-100 backdrop-blur-md"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next carousel image"
                className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-[#081226]/75 text-white opacity-0 transition-all duration-200 hover:bg-[#1D63FF] hover:border-[#1D63FF] group-hover:opacity-100 focus:opacity-100 backdrop-blur-md"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </>
          )}

          {/* Bottom Progress Dots */}
          {slides.length > 1 && (
            <div className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-1.5">
              {slides.map((slide, idx) => {
                const isActive = idx === safeIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    aria-label={`View carousel image ${idx + 1}`}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setActiveIndex(idx);
                    }}
                    className={`h-1.5 rounded-full transition-all duration-200 ${
                      isActive
                        ? 'w-5 bg-[#1D63FF] ring-2 ring-white/40'
                        : 'w-1.5 bg-white/55 hover:bg-white/90'
                    }`}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* Optional Thumbnail Strip */}
        {showThumbnails && !compact && slides.length > 1 && (
          <div className="grid grid-cols-5 gap-2">
            {slides.map((slide, idx) => {
              const isActive = idx === safeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`group/thumb relative overflow-hidden rounded-xl border transition-all duration-200 aspect-[16/10] bg-slate-100 ${
                    isActive
                      ? 'border-[#1D63FF] ring-2 ring-[#1D63FF]/25 shadow-sm'
                      : 'border-slate-200 opacity-75 hover:opacity-100 hover:border-slate-300'
                  }`}
                >
                  <img
                    src={slide.url}
                    alt={slide.label}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Fullscreen Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050B18]/92 p-4 sm:p-8 backdrop-blur-md"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative w-full max-w-5xl rounded-2xl border border-white/10 bg-[#081226] p-3 sm:p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-4 px-1">
              <div className="min-w-0">
                <h4 className="truncate text-sm font-semibold text-white">{projectTitle}</h4>
                <p className="text-xs text-slate-400">
                  {current.label} — Image {safeIndex + 1} of {slides.length}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-200 hover:bg-white/15 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative overflow-hidden rounded-xl bg-black aspect-[16/10] flex items-center justify-center">
              <img
                src={current.url}
                alt={`${projectTitle} - ${current.label}`}
                className="max-h-[75vh] w-full object-contain"
              />
              {slides.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-[#081226]/80 text-white hover:bg-[#1D63FF] transition-colors"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-[#081226]/80 text-white hover:bg-[#1D63FF] transition-colors"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
