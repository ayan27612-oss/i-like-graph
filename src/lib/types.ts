export type ColumnType = 'number' | 'string' | 'date' | 'boolean' | 'mixed';

export interface Field {
  name: string;
  type: ColumnType;
}

export type Cell = string | number | boolean | null;
export type Row = Record<string, Cell>;

export interface Dataset {
  id: string;
  name: string;
  fields: Field[];
  rows: Row[];
  rowCount: number;
  source: 'csv' | 'json' | 'sample' | 'paste';
  truncated?: boolean;
}

export type ChartType =
  | 'bar'
  | 'line'
  | 'area'
  | 'scatter'
  | 'pie'
  | 'histogram'
  | 'heatmap'
  | 'treemap'
  | 'radar';

export type AggType = 'sum' | 'avg' | 'count' | 'median' | 'min' | 'max';

export type SortType = 'none' | 'asc' | 'desc' | 'value-asc' | 'value-desc';

export type FilterOp = 'eq' | 'neq' | 'contains' | 'gt' | 'lt';

export interface Filter {
  field: string;
  op: FilterOp;
  value: string;
}

export interface ChartConfig {
  id: string;
  type: ChartType;
  dataId: string;
  title: string;
  x?: string;
  y?: string;
  series?: string;
  agg: AggType;
  sort: SortType;
  filter: Filter | null;
  limit: number | null;
  logScale: boolean;
  stacked: boolean;
  smooth: boolean;
  horizontal: boolean;
  showLegend: boolean;
  showLabels: boolean;
}

export type SlideKind = 'chart' | 'text';

export interface Slide {
  id: string;
  kind: SlideKind;
  chartId?: string;
  title: string;
  body?: string;
}

export interface ThemeConfig {
  mode: 'dark' | 'light';
  paletteName: string;
  palette: string[];
}

export interface Project {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  datasets: Dataset[];
  charts: ChartConfig[];
  slides: Slide[];
  theme: ThemeConfig;
}

export const CHART_TYPES: { value: ChartType; label: string }[] = [
  { value: 'bar', label: 'Bar' },
  { value: 'line', label: 'Line' },
  { value: 'area', label: 'Area' },
  { value: 'scatter', label: 'Scatter' },
  { value: 'pie', label: 'Pie / Donut' },
  { value: 'histogram', label: 'Histogram' },
  { value: 'heatmap', label: 'Heatmap' },
  { value: 'treemap', label: 'Treemap' },
  { value: 'radar', label: 'Radar' },
];

export const AGG_TYPES: { value: AggType; label: string }[] = [
  { value: 'sum', label: 'Sum' },
  { value: 'avg', label: 'Average' },
  { value: 'count', label: 'Count' },
  { value: 'median', label: 'Median' },
  { value: 'min', label: 'Min' },
  { value: 'max', label: 'Max' },
];

export const PALETTES: Record<string, { label: string; colors: string[] }> = {
  aurora: {
    label: 'Aurora',
    colors: ['#7c5cff', '#22d3ee', '#f472b6', '#34d399', '#fbbf24', '#60a5fa', '#fb923c', '#a3e635'],
  },
  ocean: {
    label: 'Ocean',
    colors: ['#38bdf8', '#818cf8', '#2dd4bf', '#a78bfa', '#facc15', '#fb7185', '#4ade80', '#f97316'],
  },
  ember: {
    label: 'Ember',
    colors: ['#fb923c', '#f43f5e', '#fbbf24', '#a78bfa', '#34d399', '#38bdf8', '#e879f9', '#facc15'],
  },
  mono: {
    label: 'Graphite',
    colors: ['#e5e7eb', '#a1a1aa', '#71717a', '#d4d4d8', '#52525b', '#f4f4f5', '#3f3f46', '#27272a'],
  },
};
