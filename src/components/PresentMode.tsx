import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { Button } from './ui';
import { ChartCanvas } from './ChartCanvas';
import { Brand } from './Brand';

export function PresentMode() {
  const presenting = useAppStore((state) => state.presenting);
  const setPresenting = useAppStore((state) => state.setPresenting);
  const project = useAppStore((state) => state.project);
  const activeSlideIndex = useAppStore((state) => state.activeSlideIndex);
  const setActiveSlide = useAppStore((state) => state.setActiveSlide);

  useEffect(() => {
    if (!presenting) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPresenting(false);
      if (event.key === 'ArrowRight' || event.key === ' ' || event.key === 'PageDown') {
        event.preventDefault();
        setActiveSlide(activeSlideIndex + 1);
      }
      if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
        event.preventDefault();
        setActiveSlide(activeSlideIndex - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [presenting, activeSlideIndex, setActiveSlide, setPresenting]);

  if (!presenting || !project) return null;

  const slides = project.slides;
  const slide = slides[activeSlideIndex];
  const chart = slide?.kind === 'chart' ? project.charts.find((entry) => entry.id === slide.chartId) : undefined;

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-bg">
      <header className="flex h-12 shrink-0 items-center gap-3 border-b border-line px-4">
        <Brand compact />
        <span className="font-mono text-[11px] text-faint">
          {slides.length === 0 ? 0 : activeSlideIndex + 1} / {slides.length}
        </span>
        <Button variant="ghost" size="icon" className="ml-auto" onClick={() => setPresenting(false)} aria-label="Exit presentation">
          <X className="h-4 w-4" />
        </Button>
      </header>

      <main className="relative min-h-0 flex-1 overflow-hidden p-6 sm:p-10">
        {!slide ? (
          <div className="flex h-full items-center justify-center text-sm text-muted">No slides yet.</div>
        ) : slide.kind === 'chart' && chart ? (
          <div key={slide.id} className="animate-slide-up flex h-full flex-col gap-3">
            {slide.title && slide.title !== chart.title ? (
              <div>
                <h2 className="text-lg font-semibold tracking-tight sm:text-2xl">{slide.title}</h2>
              </div>
            ) : null}
            <div className="min-h-0 flex-1">
              <ChartCanvas chart={chart} datasets={project.datasets} theme={project.theme} showEmptyState />
            </div>
          </div>
        ) : slide.kind === 'text' ? (
          <div key={slide.id} className="animate-slide-up mx-auto flex h-full max-w-3xl flex-col justify-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-5xl">
              <span className="gradient-text">{slide.title}</span>
            </h2>
            {slide.body ? (
              <p className="mt-6 whitespace-pre-wrap text-base leading-relaxed text-muted sm:text-lg">{slide.body}</p>
            ) : null}
          </div>
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted">This slide has no chart.</div>
        )}
      </main>

      <footer className="flex h-14 shrink-0 items-center justify-center gap-4 border-t border-line">
        <Button variant="ghost" size="icon" onClick={() => setActiveSlide(activeSlideIndex - 1)} disabled={activeSlideIndex === 0} aria-label="Previous slide">
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div className="flex items-center gap-1.5">
          {slides.map((entry, index) => (
            <button
              key={entry.id}
              type="button"
              aria-label={`Go to slide ${index + 1}`}
              onClick={() => setActiveSlide(index)}
              className={`h-1.5 rounded-full transition-all ${
                index === activeSlideIndex ? 'w-5 bg-accent' : 'w-1.5 bg-line-strong hover:bg-faint'
              }`}
            />
          ))}
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setActiveSlide(activeSlideIndex + 1)}
          disabled={activeSlideIndex >= slides.length - 1}
          aria-label="Next slide"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </footer>
    </div>
  );
}
