import { useEffect, useMemo, useRef, type RefObject } from 'react';
import * as echarts from 'echarts';
import type { EChartsOption } from 'echarts';
import { ChartSpline } from 'lucide-react';
import type { ChartConfig, Dataset, ThemeConfig } from '../lib/types';
import { buildChartOption, isChartDataEmpty } from '../lib/chart';
import { chartDataFor } from '../lib/aggregate';
import { cn } from '../lib/utils';

interface ChartCanvasProps {
  chart: ChartConfig | null;
  datasets: Dataset[];
  theme: ThemeConfig;
  hostRef?: RefObject<HTMLDivElement | null>;
  className?: string;
  showEmptyState?: boolean;
}

export function ChartCanvas({ chart, datasets, theme, hostRef, className, showEmptyState = true }: ChartCanvasProps) {
  const localRef = useRef<HTMLDivElement | null>(null);
  const containerRef = hostRef ?? localRef;
  const instanceRef = useRef<echarts.ECharts | null>(null);

  const data = useMemo(() => (chart ? chartDataFor(chart, datasets) : null), [chart, datasets]);
  const option: EChartsOption | null = useMemo(
    () => (chart && data ? buildChartOption(chart, data, { mode: theme.mode, palette: theme.palette }) : null),
    [chart, data, theme.mode, theme.palette],
  );

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const instance = echarts.init(element, undefined, { renderer: 'canvas' });
    instanceRef.current = instance;
    const observer = new ResizeObserver(() => instance.resize());
    observer.observe(element);
    return () => {
      observer.disconnect();
      instance.dispose();
      instanceRef.current = null;
    };
  }, [containerRef]);

  useEffect(() => {
    if (instanceRef.current && option) instanceRef.current.setOption(option, { notMerge: true });
  }, [option]);

  const empty = !chart || !data || isChartDataEmpty(data);

  let hint = 'Import some data to get started.';
  if (chart) {
    if (!chart.x) hint = 'Choose a field for the X axis in the Build panel.';
    else if (!chart.y && chart.type !== 'histogram' && chart.type !== 'pie') hint = 'Choose a field for the Y axis.';
    else if (chart.type === 'heatmap' && !chart.series) hint = 'Pick a second field for "Split by" to build the heatmap grid.';
    else if (chart.type === 'scatter' && chart.x && chart.y) hint = 'Scatter needs numeric X and Y fields with values.';
    else hint = 'No rows match this chart yet. Try different fields or clear the filter.';
  }

  return (
    <div className={cn('relative h-full w-full', className)}>
      <div ref={containerRef} className="h-full w-full" />
      {showEmptyState && empty ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
          <div className="flex max-w-xs flex-col items-center gap-2 rounded-2xl border border-line bg-surface/80 px-6 py-5 text-center backdrop-blur-sm">
            <ChartSpline className="h-5 w-5 text-faint" />
            <p className="text-sm font-medium text-fg">{chart ? 'Nothing to plot yet' : 'No chart selected'}</p>
            <p className="text-xs leading-relaxed text-muted">{hint}</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
