import type { Project } from '../lib/types';
import { ChartCanvas } from './ChartCanvas';

export function EmbedView({ project }: { project: Project }) {
  const firstChartSlide = project.slides.find((slide) => slide.kind === 'chart' && slide.chartId);
  const chart = project.charts.find((entry) => entry.id === firstChartSlide?.chartId) ?? project.charts[0] ?? null;
  const background = project.theme.mode === 'dark' ? '#0e1016' : '#ffffff';
  return (
    <div className="h-full w-full" style={{ background }}>
      <ChartCanvas chart={chart} datasets={project.datasets} theme={project.theme} />
    </div>
  );
}
