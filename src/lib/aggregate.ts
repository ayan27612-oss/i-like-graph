import type { ChartConfig, Dataset, Filter, Row } from './types';
import { parseNumber } from './parse';

export interface SeriesData {
  kind: 'cartesian';
  categories: string[];
  series: { name: string; values: number[] }[];
}

export interface PieData {
  kind: 'pie';
  items: { name: string; value: number }[];
}

export interface ScatterData {
  kind: 'scatter';
  groups: { name: string; points: [number, number][] }[];
}

export interface HeatmapData {
  kind: 'heatmap';
  xCats: string[];
  yCats: string[];
  values: [number, number, number][];
  min: number;
  max: number;
}

export interface TreemapNode {
  name: string;
  value?: number;
  children?: TreemapNode[];
}

export interface TreemapData {
  kind: 'treemap';
  nodes: TreemapNode[];
}

export interface RadarData {
  kind: 'radar';
  indicators: { name: string; max: number }[];
  series: { name: string; values: number[] }[];
}

export type ChartData = SeriesData | PieData | ScatterData | HeatmapData | TreemapData | RadarData;

export function applyFilter(rows: Row[], filter: Filter | null): Row[] {
  if (!filter || !filter.field) return rows;
  const needle = filter.value.toLowerCase();
  return rows.filter((row) => {
    const cell = row[filter.field];
    const text = cell === null || cell === undefined ? '' : String(cell).toLowerCase();
    switch (filter.op) {
      case 'eq':
        return text === needle;
      case 'neq':
        return text !== needle;
      case 'contains':
        return text.includes(needle);
      case 'gt': {
        const left = parseNumber(cell);
        const right = parseNumber(filter.value);
        return left !== null && right !== null && left > right;
      }
      case 'lt': {
        const left = parseNumber(cell);
        const right = parseNumber(filter.value);
        return left !== null && right !== null && left < right;
      }
      default:
        return true;
    }
  });
}

function numeric(cell: Row[string]): number | null {
  return parseNumber(cell);
}

export function aggregateValues(values: number[], agg: 'sum' | 'avg' | 'count' | 'median' | 'min' | 'max'): number {
  if (agg === 'count') return values.length;
  if (values.length === 0) return 0;
  switch (agg) {
    case 'sum':
      return values.reduce((total, value) => total + value, 0);
    case 'avg':
      return values.reduce((total, value) => total + value, 0) / values.length;
    case 'median': {
      const sorted = [...values].sort((a, b) => a - b);
      const middle = Math.floor(sorted.length / 2);
      return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle];
    }
    case 'min':
      return Math.min(...values);
    case 'max':
      return Math.max(...values);
    default:
      return 0;
  }
}

function label(cell: Row[string]): string {
  if (cell === null || cell === undefined || cell === '') return '(empty)';
  return String(cell);
}

function groupRows(rows: Row[], keys: string[], valueField: string | undefined, agg: Parameters<typeof aggregateValues>[1]) {
  const groups = new Map<string, { keyParts: string[]; values: number[] }>();
  for (const row of rows) {
    const parts = keys.map((key) => label(row[key]));
    const mapKey = parts.join('\u0000');
    let group = groups.get(mapKey);
    if (!group) {
      group = { keyParts: parts, values: [] };
      groups.set(mapKey, group);
    }
    if (agg === 'count') {
      group.values.push(1);
    } else if (valueField) {
      const value = numeric(row[valueField]);
      if (value !== null) group.values.push(value);
    }
  }
  return [...groups.values()].map((group) => ({
    keyParts: group.keyParts,
    value: aggregateValues(group.values, agg),
  }));
}

function sortCategories(
  entries: { key: string; value: number }[],
  sort: 'none' | 'asc' | 'desc' | 'value-asc' | 'value-desc',
): { key: string; value: number }[] {
  const sorted = [...entries];
  switch (sort) {
    case 'asc':
      sorted.sort((a, b) => a.key.localeCompare(b.key, undefined, { numeric: true }));
      break;
    case 'desc':
      sorted.sort((a, b) => b.key.localeCompare(a.key, undefined, { numeric: true }));
      break;
    case 'value-asc':
      sorted.sort((a, b) => a.value - b.value);
      break;
    case 'value-desc':
      sorted.sort((a, b) => b.value - a.value);
      break;
    default:
      break;
  }
  return sorted;
}

export interface TransformOptions {
  rows: Row[];
  x?: string;
  y?: string;
  series?: string;
  agg: 'sum' | 'avg' | 'count' | 'median' | 'min' | 'max';
  sort: 'none' | 'asc' | 'desc' | 'value-asc' | 'value-desc';
  filter: Filter | null;
  limit: number | null;
}

export function toCartesian(options: TransformOptions): SeriesData {
  const { rows, x, y, series, agg, sort, limit } = options;
  const filtered = applyFilter(rows, options.filter);
  if (!x) return { kind: 'cartesian', categories: [], series: [] };
  const groups = groupRows(filtered, series ? [x, series] : [x], y, agg);
  const totals = new Map<string, number>();
  for (const group of groups) {
    totals.set(group.keyParts[0], (totals.get(group.keyParts[0]) ?? 0) + group.value);
  }
  let categories = [...totals.keys()];
  const ordered = sortCategories(
    categories.map((key) => ({ key, value: totals.get(key) ?? 0 })),
    sort,
  );
  categories = ordered.map((entry) => entry.key);
  if (limit && limit > 0) categories = categories.slice(0, limit);
  const seriesNames = series
    ? [...new Set(groups.map((group) => group.keyParts[1]))]
    : ['Value'];
  const matrix = new Map<string, number>();
  for (const group of groups) {
    const name = series ? group.keyParts[1] : 'Value';
    matrix.set(`${group.keyParts[0]}\u0000${name}`, group.value);
  }
  return {
    kind: 'cartesian',
    categories,
    series: seriesNames.map((name) => ({
      name,
      values: categories.map((category) => matrix.get(`${category}\u0000${name}`) ?? 0),
    })),
  };
}

export function toPie(options: TransformOptions): PieData {
  const { rows, x, y, agg, sort, limit } = options;
  const filtered = applyFilter(rows, options.filter);
  if (!x) return { kind: 'pie', items: [] };
  const groups = groupRows(filtered, [x], y, agg);
  let items = groups.map((group) => ({ name: group.keyParts[0], value: group.value }));
  items = sortCategories(
    items.map((item) => ({ key: item.name, value: item.value })),
    sort === 'none' ? 'value-desc' : sort,
  ).map((entry) => ({ name: entry.key, value: entry.value }));
  if (limit && limit > 0) items = items.slice(0, limit);
  return { kind: 'pie', items };
}

export function toScatter(options: TransformOptions): ScatterData {
  const { rows, x, y, series } = options;
  const filtered = applyFilter(rows, options.filter);
  if (!x || !y) return { kind: 'scatter', groups: [] };
  const groups = new Map<string, [number, number][]>();
  for (const row of filtered) {
    const xv = numeric(row[x]);
    const yv = numeric(row[y]);
    if (xv === null || yv === null) continue;
    const name = series ? label(row[series]) : 'Points';
    const points = groups.get(name) ?? [];
    if (points.length < 5000) points.push([xv, yv]);
    groups.set(name, points);
  }
  return { kind: 'scatter', groups: [...groups.entries()].map(([name, points]) => ({ name, points })) };
}

export function toHeatmap(options: TransformOptions): HeatmapData {
  const { rows, x, y, series, agg } = options;
  const filtered = applyFilter(rows, options.filter);
  if (!x || !series) return { kind: 'heatmap', xCats: [], yCats: [], values: [], min: 0, max: 0 };
  const groups = groupRows(filtered, [x, series], y, agg);
  const xCats = [...new Set(groups.map((group) => group.keyParts[0]))];
  const yCats = [...new Set(groups.map((group) => group.keyParts[1]))];
  const xIndex = new Map(xCats.map((category, index) => [category, index]));
  const yIndex = new Map(yCats.map((category, index) => [category, index]));
  const values: [number, number, number][] = groups.map((group) => [
    xIndex.get(group.keyParts[0]) ?? 0,
    yIndex.get(group.keyParts[1]) ?? 0,
    group.value,
  ]);
  const numbers = values.map((entry) => entry[2]);
  return {
    kind: 'heatmap',
    xCats,
    yCats,
    values,
    min: numbers.length ? Math.min(...numbers) : 0,
    max: numbers.length ? Math.max(...numbers) : 0,
  };
}

export function toTreemap(options: TransformOptions): TreemapData {
  const { rows, x, y, series, agg, limit } = options;
  const filtered = applyFilter(rows, options.filter);
  if (!x) return { kind: 'treemap', nodes: [] };
  if (series) {
    const parents = groupRows(filtered, [series], y, agg);
    const children = groupRows(filtered, [series, x], y, agg);
    let nodes: TreemapNode[] = parents.map((parent) => ({
      name: parent.keyParts[0],
      children: children
        .filter((child) => child.keyParts[0] === parent.keyParts[0])
        .map((child) => ({ name: child.keyParts[1], value: Math.max(0, child.value) }))
        .sort((a, b) => (b.value ?? 0) - (a.value ?? 0))
        .slice(0, limit && limit > 0 ? limit : 20),
    }));
    nodes = nodes.sort((a, b) => {
      const sum = (node: TreemapNode) => (node.children ?? []).reduce((total, child) => total + (child.value ?? 0), 0);
      return sum(b) - sum(a);
    });
    return { kind: 'treemap', nodes };
  }
  let nodes: TreemapNode[] = groupRows(filtered, [x], y, agg).map((group) => ({
    name: group.keyParts[0],
    value: Math.max(0, group.value),
  }));
  nodes.sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
  if (limit && limit > 0) nodes = nodes.slice(0, limit);
  return { kind: 'treemap', nodes };
}

export function toRadar(options: TransformOptions): RadarData {
  const { rows, x, y, series, agg } = options;
  const filtered = applyFilter(rows, options.filter);
  if (!x) return { kind: 'radar', indicators: [], series: [] };
  const groups = groupRows(filtered, [x, series ?? ''], y, agg);
  const categories = [...new Set(groups.map((group) => group.keyParts[0]))].slice(0, 12);
  const hasSeries = Boolean(series);
  const seriesNames = hasSeries ? [...new Set(groups.map((group) => group.keyParts[1]))] : ['Value'];
  const matrix = new Map<string, number>();
  for (const group of groups) {
    const name = hasSeries ? group.keyParts[1] : 'Value';
    matrix.set(`${group.keyParts[0]}\u0000${name}`, group.value);
  }
  const maxByCategory = categories.map((category) =>
    Math.max(1, ...seriesNames.map((name) => matrix.get(`${category}\u0000${name}`) ?? 0)),
  );
  return {
    kind: 'radar',
    indicators: categories.map((category, index) => ({ name: category, max: maxByCategory[index] })),
    series: seriesNames.map((name) => ({
      name,
      values: categories.map((category) => matrix.get(`${category}\u0000${name}`) ?? 0),
    })),
  };
}

export function toHistogram(options: TransformOptions): SeriesData {
  const { rows, x, y } = options;
  const filtered = applyFilter(rows, options.filter);
  const field = x ?? y;
  if (!field) return { kind: 'cartesian', categories: [], series: [] };
  const values = filtered.map((row) => numeric(row[field])).filter((value): value is number => value !== null);
  if (values.length === 0) return { kind: 'cartesian', categories: [], series: [] };
  const min = Math.min(...values);
  const max = Math.max(...values);
  const binCount = Math.max(5, Math.min(20, Math.ceil(Math.sqrt(values.length))));
  const width = (max - min) / binCount || 1;
  const bins = new Array<number>(binCount).fill(0);
  for (const value of values) {
    const index = Math.min(binCount - 1, Math.floor((value - min) / width));
    bins[index] += 1;
  }
  const decimals = width < 1 ? 2 : width < 10 ? 1 : 0;
  return {
    kind: 'cartesian',
    categories: bins.map((_, index) => `${(min + index * width).toFixed(decimals)}-${(min + (index + 1) * width).toFixed(decimals)}`),
    series: [{ name: 'Count', values: bins }],
  };
}

export function datasetToChartData(chartType: string, options: TransformOptions): ChartData {
  switch (chartType) {
    case 'pie':
      return toPie(options);
    case 'scatter':
      return toScatter(options);
    case 'heatmap':
      return toHeatmap(options);
    case 'treemap':
      return toTreemap(options);
    case 'radar':
      return toRadar(options);
    case 'histogram':
      return toHistogram(options);
    default:
      return toCartesian(options);
  }
}

export function rowsForDataset(dataset: Dataset | undefined): Row[] {
  return dataset?.rows ?? [];
}

/** Resolve a chart against the project's datasets and produce its rendering data. */
export function chartDataFor(chart: ChartConfig, datasets: Dataset[]): ChartData {
  const dataset = datasets.find((entry) => entry.id === chart.dataId) ?? datasets[0];
  return datasetToChartData(chart.type, {
    rows: dataset?.rows ?? [],
    x: chart.x,
    y: chart.y,
    series: chart.series,
    agg: chart.agg,
    sort: chart.sort,
    filter: chart.filter,
    limit: chart.limit,
  });
}
