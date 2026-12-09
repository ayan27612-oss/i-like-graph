import { ArrowDown, ArrowUp, GalleryHorizontalEnd, MessageSquareText, Plus, Trash2 } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { Button, EmptyState, Field, SectionTitle, Select } from './ui';

export function StoryPanel() {
  const project = useAppStore((state) => state.project);
  const selectedSlideId = useAppStore((state) => state.selectedSlideId);
  const addSlide = useAppStore((state) => state.addSlide);
  const updateSlide = useAppStore((state) => state.updateSlide);
  const deleteSlide = useAppStore((state) => state.deleteSlide);
  const moveSlide = useAppStore((state) => state.moveSlide);

  const slides = project?.slides ?? [];
  const index = slides.findIndex((slide) => slide.id === selectedSlideId);
  const slide = slides[index];

  return (
    <div className="space-y-4 p-4">
      <div>
        <SectionTitle>Story</SectionTitle>
        <div className="grid grid-cols-2 gap-2">
          <Button size="sm" variant="subtle" onClick={() => addSlide('chart')}>
            <Plus className="h-3.5 w-3.5" /> Chart
          </Button>
          <Button size="sm" variant="subtle" onClick={() => addSlide('text')}>
            <MessageSquareText className="h-3.5 w-3.5" /> Text
          </Button>
        </div>
      </div>

      {!slide ? (
        <EmptyState
          icon={<GalleryHorizontalEnd className="h-6 w-6" />}
          title="No slide selected"
          description="Pick a slide in the filmstrip below, or add a new one."
          className="rounded-2xl border border-dashed border-line"
        />
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wide text-faint">
              Slide {index + 1} / {slides.length} · {slide.kind}
            </span>
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Move slide up"
                disabled={index === 0}
                onClick={() => moveSlide(index, index - 1)}
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Move slide down"
                disabled={index === slides.length - 1}
                onClick={() => moveSlide(index, index + 1)}
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </Button>
              <Button variant="ghost" size="icon" aria-label="Delete slide" onClick={() => deleteSlide(slide.id)}>
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          <Field label="Title">
            <input
              value={slide.title}
              onChange={(event) => updateSlide(slide.id, { title: event.target.value })}
              className="focus-ring h-9 w-full rounded-xl border border-line bg-surface-2/60 px-3 text-sm text-fg focus:border-accent/60"
            />
          </Field>

          {slide.kind === 'chart' ? (
            <Field label="Chart">
              <Select
                value={slide.chartId ?? ''}
                onChange={(event) => updateSlide(slide.id, { chartId: event.target.value })}
              >
                {project?.charts.map((chart) => (
                  <option key={chart.id} value={chart.id}>
                    {chart.title || 'Untitled chart'}
                  </option>
                ))}
              </Select>
            </Field>
          ) : (
            <Field label="Text">
              <textarea
                rows={8}
                value={slide.body ?? ''}
                onChange={(event) => updateSlide(slide.id, { body: event.target.value })}
                placeholder="Tell the story behind your charts…"
                className="focus-ring w-full resize-none rounded-xl border border-line bg-surface-2/60 px-3 py-2 text-sm leading-relaxed text-fg placeholder:text-faint focus:border-accent/60"
              />
            </Field>
          )}
        </div>
      )}
    </div>
  );
}
