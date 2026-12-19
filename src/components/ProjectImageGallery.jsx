import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, X, Image as ImageIcon } from 'lucide-react';
import { resolveImageUrl } from '../services/api';

const DEFAULT_SLOT_LABELS = {
  slide_1: 'Carousel Image 1',
  slide_2: 'Carousel Image 2',
  slide_3: 'Carousel Image 3',
  slide_4: 'Carousel Image 4',
  slide_5: 'Carousel Image 5',
  title: 'Slide 1',
  explanatory: 'Slide 2',
  interface: 'Slide 3',
  results: 'Slide 4',
  workflow: 'Slide 5',
};

export const ProjectImageGallery = ({ images = [], fallbackTitleUrl = null, projectTitle = 'Project' }) => {
  const normalizedImages = React.useMemo(() => {
    const valid = (images || [])
      .filter((img) => img && img.url)
      .map((img, idx) => ({
        slot: img.slot || `image_${idx + 1}`,
        label: img.label || DEFAULT_SLOT_LABELS[img.slot] || `Image ${idx + 1}`,
        url: resolveImageUrl(img.url),
      }));

    if (valid.length === 0 && fallbackTitleUrl) {
      return [
        {
          slot: 'title',
          label: 'Title Image',
          url: resolveImageUrl(fallbackTitleUrl),
        },
      ];
    }
    return valid;
  }, [images, fallbackTitleUrl]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    setActiveIndex(0);
  }, [normalizedImages.length, projectTitle]);

  if (normalizedImages.length === 0) {
    return null;
  }

  const current = normalizedImages[activeIndex] || normalizedImages[0];
  const total = normalizedImages.length;

  const goPrev = () => setActiveIndex((prev) => (prev - 1 + total) % total);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % total);

  return (
    <div className="border border-slate-200/90 rounded-2xl bg-slate-50/70 p-3 sm:p-4 space-y-3">
      {/* Header Bar */}
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <ImageIcon className="w-3.5 h-3.5 text-slate-600" />
          <span className="font-semibold text-slate-800">{current.label}</span>
          <span className="text-slate-400">&bull;</span>
          <span className="font-mono text-[11px] text-slate-500">
            {activeIndex + 1} / {total}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:border-slate-300 px-2.5 py-1 rounded-lg transition-colors shadow-2xs"
        >
          <Maximize2 className="w-3 h-3" />
          <span>Expand</span>
        </button>
      </div>

      {/* Main Carousel Viewport */}
      <div className="relative bg-slate-950/[0.03] border border-slate-200/90 rounded-xl overflow-hidden flex items-center justify-center h-64 sm:h-72 group">
        <img
          src={current.url}
          alt={`${projectTitle} - ${current.label}`}
          onClick={() => setLightboxOpen(true)}
          className="w-full h-full object-contain cursor-zoom-in select-none"
        />

        {total > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous image"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-slate-800 border border-slate-200 shadow-sm flex items-center justify-center transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={goNext}
              aria-label="Next image"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-slate-800 border border-slate-200 shadow-sm flex items-center justify-center transition-all"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}
      </div>

      {/* Thumbnail Strip */}
      {total > 1 && (
        <div className={`grid grid-cols-2 gap-2 ${total >= 5 ? 'sm:grid-cols-5' : 'sm:grid-cols-4'}`}>
          {normalizedImages.map((img, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <button
                key={`${img.slot}-${idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`text-left rounded-lg overflow-hidden border transition-all bg-white ${
                  isSelected
                    ? 'border-slate-900 ring-2 ring-slate-900/15 shadow-xs'
                    : 'border-slate-200 hover:border-slate-300 opacity-80 hover:opacity-100'
                }`}
              >
                <div className="h-16 bg-slate-100 overflow-hidden">
                  <img
                    src={img.url}
                    alt={img.label}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="px-2 py-1 border-t border-slate-100">
                  <span className={`block text-[10px] truncate ${isSelected ? 'font-bold text-slate-900' : 'font-medium text-slate-600'}`}>
                    {idx + 1}. {img.label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Fullscreen Lightbox Modal */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative max-w-5xl w-full bg-white rounded-xl overflow-hidden shadow-2xl border border-slate-700/30"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="text-xs">
                <span className="font-bold text-slate-900">{current.label}</span>
                <span className="text-slate-400 mx-2">&bull;</span>
                <span className="text-slate-600">{projectTitle}</span>
                <span className="text-slate-400 mx-2">&bull;</span>
                <span className="font-mono text-slate-500">{activeIndex + 1} / {total}</span>
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative bg-slate-900 flex items-center justify-center h-[65vh] sm:h-[72vh]">
              <img
                src={current.url}
                alt={`${projectTitle} - ${current.label}`}
                className="max-w-full max-h-full object-contain"
              />
              {total > 1 && (
                <>
                  <button
                    type="button"
                    onClick={goPrev}
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-900 shadow flex items-center justify-center"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-900 shadow flex items-center justify-center"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectImageGallery;
