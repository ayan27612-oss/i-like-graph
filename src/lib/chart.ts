import type { EChartsOption } from 'echarts';
import type { ChartConfig } from './types';
import type { ChartData } from './aggregate';
import { formatNumber } from './utils';

export interface ChartTheme {
  mode: 'dark' | 'light';
  palette: string[];
}

export function chartColors(theme: ChartTheme) {
  const dark = theme.mode === 'dark';
  return {
    dark,
    text: dark ? '#e4e4e7' : '#27272a',
    muted: dark ? '#8a8a94' : '#71717a',
    axis: dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)',
    split: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)',
    tooltipBg: dark ? 'rgba(17,19,26,0.96)' : 'rgba(255,255,255,0.98)',
    tooltipBorder: dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)',
    tooltipText: dark ? '#f4f4f5' : '#18181b',
  };
}

const FONT = 'Inter, ui-sans-serif, system-ui, sans-serif';

function withAlpha(hex: string, alpha: number): string {
  if (/^#[0-9a-f]{6}$/i.test(hex)) {
    const value = Math.round(alpha * 255)
      .toString(16)
      .padStart(2, '0');
    return `${hex}${value}`;
  }
  return hex;
}

export function isChartDataEmpty(data: ChartData): boolean {
  switch (data.kind) {
    case 'cartesian':
      return data.categories.length === 0 || data.series.every((serie) => serie.values.length === 0);
    case 'pie':
      return data.items.length === 0;
    case 'scatter':
      return data.groups.every((group) => group.points.length === 0);
    case 'heatmap':
      return data.values.length === 0;
    case 'treemap':
      return data.nodes.length === 0;
    case 'radar':
      return data.indicators.length === 0;
  }
}

export function buildChartOption(chart: ChartConfig, data: ChartData, theme: ChartTheme): EChartsOption {
  const colors = chartColors(theme);
  const isBar = chart.type === 'bar' || chart.type === 'histogram';

  const base: EChartsOption = {
    backgroundColor: 'transparent',
    animationDuration: 450,
    textStyle: { fontFamily: FONT, color: colors.text },
    color: theme.palette,
    title: chart.title
      ? {
          text: chart.title,
          left: 'center',
          top: 6,
          textStyle: { fontSize: 15, fontWeight: 600, color: colors.text, fontFamily: FONT },
        }
      : undefined,
    legend: chart.showLegend
      ? {
          bottom: 0,
          type: 'scroll',
          icon: 'circle',
          itemWidth: 8,
          itemHeight: 8,
          itemGap: 14,
          textStyle: { color: colors.muted, fontSize: 11, fontFamily: FONT },
        }
      : undefined,
    tooltip: {
      backgroundColor: colors.tooltipBg,
      borderColor: colors.tooltipBorder,
      borderWidth: 1,
      padding: [8, 12],
      textStyle: { color: colors.tooltipText, fontSize: 12, fontFamily: FONT },
      extraCssText: 'border-radius:10px;box-shadow:0 12px 32px rgba(0,0,0,0.25);',
    },
  };

  if (data.kind === 'cartesian') {
    const horizontal = chart.horizontal && isBar;
    const categoryAxis = {
      type: 'category' as const,
      data: data.categories,
      axisLine: { lineStyle: { color: colors.axis } },
      axisTick: { show: false },
      axisLabel: { color: colors.muted, fontSize: 11, hideOverlap: true },
    };
    const valueAxis = {
      type: (chart.logScale && !isBar ? 'log' : 'value') as 'log' | 'value',
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: colors.muted, fontSize: 11, formatter: (value: number) => formatNumber(value) },
      splitLine: { lineStyle: { color: colors.split } },
    };
    const series: NonNullable<EChartsOption['series']> = data.series.map((serie) => {
      if (isBar) {
        return {
          name: serie.name,
          type: 'bar' as const,
          data: serie.values,
          stack: chart.stacked ? 'total' : undefined,
          barMaxWidth: horizontal ? 28 : 44,
          itemStyle: { borderRadius: horizontal ? [0, 6, 6, 0] : [6, 6, 0, 0] },
          emphasis: { focus: 'series' as const },
          label: {
            show: chart.showLabels,
            position: horizontal ? ('right' as const) : ('top' as const),
            color: colors.muted,
            fontSize: 10,
            formatter: (params: { value: unknown }) => formatNumber(Number(params.value)),
          },
        };
      }
      return {
        name: serie.name,
        type: 'line' as const,
        data: serie.values,
        smooth: chart.smooth,
        symbol: 'circle',
        symbolSize: 6,
        showSymbol: data.categories.length <= 60,
        lineStyle: { width: 2.5 },
        areaStyle: chart.type === 'area' ? { opacity: 0.18 } : undefined,
        stack: chart.type === 'area' && chart.stacked ? 'total' : undefined,
        emphasis: { focus: 'series' as const },
      };
    });
    return {
      ...base,
      grid: { left: 16, right: 20, top: chart.title ? 52 : 24, bottom: chart.showLegend ? 42 : 16, containLabel: true },
      tooltip: { ...base.tooltip, trigger: 'axis', axisPointer: { type: isBar ? 'shadow' : 'line' } },
      xAxis: horizontal ? valueAxis : categoryAxis,
      yAxis: horizontal ? categoryAxis : valueAxis,
      series,
    };
  }

  if (data.kind === 'pie') {
    return {
      ...base,
      tooltip: {
        ...base.tooltip,
        trigger: 'item',
        formatter: (params) => {
          const item = (Array.isArray(params) ? params[0] : params) as { name?: string; value?: unknown; percent?: number };
          return `${item.name ?? ''}<br/><b>${formatNumber(Number(item.value ?? 0))}</b> (${item.percent ?? 0}%)`;
        },
      },
      series: [
        {
          type: 'pie',
          radius: ['42%', '72%'],
          center: ['50%', '52%'],
          itemStyle: { borderRadius: 8, borderWidth: 2, borderColor: colors.dark ? '#0f1117' : '#ffffff' },
          label: {
            show: chart.showLabels,
            color: colors.text,
            fontSize: 11,
            formatter: '{b}\n{d}%',
          },
          labelLine: { lineStyle: { color: colors.axis } },
          data: data.items,
          emphasis: { scale: true, scaleSize: 6 },
        },
      ],
    };
  }

  if (data.kind === 'scatter') {
    const valueAxis = (name: string) => ({
      type: 'value' as const,
      name,
      nameTextStyle: { color: colors.muted, fontSize: 11 },
      axisLine: { lineStyle: { color: colors.axis } },
      axisLabel: { color: colors.muted, fontSize: 11, formatter: (value: number) => formatNumber(value) },
      splitLine: { lineStyle: { color: colors.split } },
    });
    return {
      ...base,
      grid: { left: 16, right: 20, top: chart.title ? 52 : 28, bottom: chart.showLegend ? 42 : 24, containLabel: true },
      tooltip: { ...base.tooltip, trigger: 'item' },
      xAxis: valueAxis(chart.x ?? ''),
      yAxis: valueAxis(chart.y ?? ''),
      series: data.groups.map((group) => ({
        name: group.name,
        type: 'scatter' as const,
        data: group.points,
        symbolSize: 8,
        itemStyle: { opacity: 0.85 },
        emphasis: { focus: 'series' as const },
      })),
    };
  }

  if (data.kind === 'heatmap') {
    return {
      ...base,
      tooltip: {
        ...base.tooltip,
        position: 'top',
        formatter: (params) => {
          const item = (Array.isArray(params) ? params[0] : params) as { value?: unknown };
          const value = Array.isArray(item.value) ? (item.value as [number, number, number]) : [0, 0, 0];
          return `${data.xCats[value[0]] ?? ''} · ${data.yCats[value[1]] ?? ''}<br/><b>${formatNumber(value[2])}</b>`;
        },
      },
      grid: { left: 16, right: 24, top: chart.title ? 56 : 32, bottom: 64, containLabel: true },
      xAxis: {
        type: 'category',
        data: data.xCats,
        splitArea: { show: false },
        axisLine: { lineStyle: { color: colors.axis } },
        axisTick: { show: false },
        axisLabel: { color: colors.muted, fontSize: 11, hideOverlap: true },
      },
      yAxis: {
        type: 'category',
        data: data.yCats,
        splitArea: { show: false },
        axisLine: { lineStyle: { color: colors.axis } },
        axisTick: { show: false },
        axisLabel: { color: colors.muted, fontSize: 11 },
      },
      visualMap: {
        min: data.min,
        max: data.max,
        calculable: false,
        orient: 'horizontal',
        left: 'center',
        bottom: 4,
        itemHeight: 120,
        textStyle: { color: colors.muted, fontSize: 10 },
        inRange: {
          color: [withAlpha(theme.palette[0], 0.1), theme.palette[0], theme.palette[1] ?? theme.palette[0]],
        },
      },
      series: [
        {
          type: 'heatmap',
          data: data.values,
          label: { show: chart.showLabels, color: colors.text, fontSize: 10 },
          itemStyle: { borderRadius: 4, borderWidth: 1, borderColor: colors.dark ? '#0f1117' : '#ffffff' },
          emphasis: { itemStyle: { shadowBlur: 8, shadowColor: 'rgba(0,0,0,0.3)' } },
        },
      ],
    };
  }

  if (data.kind === 'treemap') {
    return {
      ...base,
      tooltip: { ...base.tooltip, trigger: 'item' },
      series: [
        {
          type: 'treemap',
          roam: false,
          nodeClick: false,
          breadcrumb: { show: false },
          data: data.nodes,
          upperLabel: { show: true, height: 24, color: colors.text, fontSize: 11 },
          itemStyle: { borderColor: 'transparent', gapWidth: 4, borderRadius: 6 },
          label: { color: '#ffffff', fontSize: 11, overflow: 'truncate' },
          levels: [
            { itemStyle: { borderWidth: 0, gapWidth: 4 } },
            { itemStyle: { gapWidth: 2 }, colorSaturation: [0.35, 0.65] },
          ],
        },
      ],
    };
  }

  return {
    ...base,
    tooltip: { ...base.tooltip, trigger: 'item' },
    radar: {
      indicator: data.indicators,
      center: ['50%', '52%'],
      radius: '68%',
      axisName: { color: colors.muted, fontSize: 11 },
      splitLine: { lineStyle: { color: colors.split } },
      splitArea: { show: false },
      axisLine: { lineStyle: { color: colors.axis } },
    },
    series: [
      {
        type: 'radar',
        data: data.series.map((serie) => ({
          name: serie.name,
          value: serie.values,
          areaStyle: { opacity: 0.15 },
        })),
        symbolSize: 4,
        lineStyle: { width: 2 },
        emphasis: { focus: 'series' },
      },
    ],
  };
}
