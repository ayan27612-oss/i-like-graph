import { useEffect } from 'react';
import { BarChart3, ChevronLeft, ChevronRight, GalleryHorizontalEnd, MessageSquareText, Play, Plus } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { cn } from '../lib/utils';
import { Button } from './ui';

export function StoryBar() {
  const project = useAppStore((state) => state.project);
  const activeSlideIndex = useAppStore((state) => state.activeSlideIndex);
  const selectedSlideId = useAppStore((state) => state.selectedSlideId);
  const selectSlide = useAppStore((state) => state.selectSlide);
  const selectChart = useAppStore((state) => state.selectChart);
  const addSlide = useAppStore((state) => state.addSlide);
  const moveSlide = useAppStore((state) => state.moveSlide);
  const setActiveSlide = useAppStore((state) => state.setActiveSlide);
  const setPresenting = useAppStore((state) => state.setPresenting);

  const slides = project?.slides ?? [];

  useEffect(() => {
    document.getElementById(`slide-card-${activeSlideIndex}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }, [activeSlideIndex]);

  if (!project) return null;

  return (
    <div className="flex h-[132px] shrink-0 flex-col border-t border-line bg-surface/60">
      <div className="flex items-center gap-2 px-3 pt-2">
        <GalleryHorizontalEnd className="h-3.5 w-3.5 text-faint" />
        <span className="text-[10px] font-semibold uppercase tracking-wider text-faint">Story</span>
        <span className="text-[10px] text-faint">· {slides.length} slides</span>
        <div className="ml-auto flex items-center gap-1">
          <Button variant="ghost" size="icon" aria-label="Add chart slide" onClick={() => addSlide('chart')} title="Add chart slide">
            <Plus className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Add text slide" onClick={() => addSlide('text')} title="Add text slide">
            <MessageSquareText className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="sm"
            variant="primary"
            className="ml-1 h-7 px-3"
            disabled={slides.length === 0}
            onClick={() => setPresenting(true)}
          >
            <Play className="h-3 w-3" /> Present
          </Button>
        </div>
      </div>
      <div className="flex flex-1 items-center gap-2 overflow-x-auto px-3 pb-2">
        {slides.length === 0 ? (
          <p className="text-xs text-faint">No slides yet - add a chart or text slide to start your story.</p>
        ) : null}
        {slides.map((slide, index) => {
          const active = slide.id === selectedSlideId;
          return (
            <div
              key={slide.id}
              id={`slide-card-${index}`}
              draggable
              onDragStart={(event) => event.dataTransfer.setData('text/ilg-slide', String(index))}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                const from = Number(event.dataTransfer.getData('text/ilg-slide'));
                if (Number.isInteger(from)) moveSlide(from, index);
              }}
              className={cn(
                'group relative flex h-[74px] w-[150px] shrink-0 cursor-pointer flex-col justify-between rounded-xl border p-2.5 transition-all',
                active
                  ? 'border-accent/60 bg-accent/10 shadow-[0_0_0_1px_var(--ilg-accent)]'
                  : 'border-line bg-surface-2/40 hover:border-line-strong hover:bg-surface-2',
              )}
              onClick={() => {
                selectSlide(slide.id);
                if (slide.chartId) selectChart(slide.chartId);
              }}
            >
              <div className="flex items-center gap-1.5 text-[10px] font-medium text-faint">
                <span className="font-mono">{String(index + 1).padStart(2, '0')}</span>
                {slide.kind === 'chart' ? <BarChart3 className="h-3 w-3" /> : <MessageSquareText className="h-3 w-3" />}
              </div>
              <p className="line-clamp-2 text-[11px] font-medium leading-snug text-fg">{slide.title || 'Untitled slide'}</p>
              {active ? <span className="absolute inset-x-2 bottom-0 h-px bg-gradient-to-r from-transparent via-accent to-transparent" /> : null}
            </div>
          );
        })}
      </div>
      <div className="flex items-center justify-center gap-2 pb-1.5 text-faint">
        <button
          type="button"
          aria-label="Previous slide"
          className="focus-ring rounded-md p-0.5 hover:text-fg disabled:opacity-30"
          disabled={activeSlideIndex === 0}
          onClick={() => setActiveSlide(activeSlideIndex - 1)}
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        <span className="font-mono text-[10px]">
          {slides.length === 0 ? 0 : activeSlideIndex + 1} / {slides.length}
        </span>
        <button
          type="button"
          aria-label="Next slide"
          className="focus-ring rounded-md p-0.5 hover:text-fg disabled:opacity-30"
          disabled={activeSlideIndex >= slides.length - 1}
          onClick={() => setActiveSlide(activeSlideIndex + 1)}
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
