import { describe, expect, it } from 'vitest';
import type { Row } from './types';
import {
  aggregateValues,
  applyFilter,
  toCartesian,
  toHeatmap,
  toHistogram,
  toPie,
  toScatter,
  type TransformOptions,
} from './aggregate';

const rows: Row[] = [
  { city: 'Berlin', product: 'Espresso', revenue: 10 },
  { city: 'Berlin', product: 'Latte', revenue: 30 },
  { city: 'Tokyo', product: 'Espresso', revenue: 20 },
  { city: 'Tokyo', product: 'Latte', revenue: 40 },
  { city: 'Lisbon', product: 'Espresso', revenue: 5 },
];

function options(overrides: Partial<TransformOptions> = {}): TransformOptions {
  return {
    rows,
    x: 'city',
    y: 'revenue',
    agg: 'sum',
    sort: 'none',
    filter: null,
    limit: null,
    ...overrides,
  };
}

describe('aggregateValues', () => {
  it('computes every aggregation', () => {
    expect(aggregateValues([1, 2, 3], 'sum')).toBe(6);
    expect(aggregateValues([1, 2, 3], 'avg')).toBe(2);
    expect(aggregateValues([1, 2, 3], 'count')).toBe(3);
    expect(aggregateValues([1, 2, 3, 10], 'median')).toBe(2.5);
    expect(aggregateValues([4, 2, 9], 'min')).toBe(2);
    expect(aggregateValues([4, 2, 9], 'max')).toBe(9);
    expect(aggregateValues([], 'sum')).toBe(0);
  });
});

describe('applyFilter', () => {
  it('filters by contains / comparison', () => {
    expect(applyFilter(rows, { field: 'city', op: 'contains', value: 'lis' })).toHaveLength(1);
    expect(applyFilter(rows, { field: 'revenue', op: 'gt', value: '15' })).toHaveLength(3);
    expect(applyFilter(rows, null)).toHaveLength(5);
  });
});

describe('toCartesian', () => {
  it('groups by category and sums', () => {
    const data = toCartesian(options());
    expect(data.kind).toBe('cartesian');
    if (data.kind !== 'cartesian') return;
    expect(data.categories).toEqual(['Berlin', 'Tokyo', 'Lisbon']);
    expect(data.series[0].values).toEqual([40, 60, 5]);
  });

  it('splits by series, sorts by value and limits', () => {
    const data = toCartesian(options({ series: 'product', sort: 'value-desc', limit: 2 }));
    if (data.kind !== 'cartesian') throw new Error('expected cartesian');
    expect(data.categories).toEqual(['Tokyo', 'Berlin']);
    expect(data.series.map((serie) => serie.name)).toEqual(['Espresso', 'Latte']);
    expect(data.series[0].values).toEqual([20, 10]);
    expect(data.series[1].values).toEqual([40, 30]);
  });

  it('counts rows when aggregating by count', () => {
    const data = toCartesian(options({ agg: 'count', x: 'product' }));
    if (data.kind !== 'cartesian') throw new Error('expected cartesian');
    expect(data.categories).toEqual(['Espresso', 'Latte']);
    expect(data.series[0].values).toEqual([3, 2]);
  });
});

describe('toPie', () => {
  it('returns items sorted by value descending by default', () => {
    const data = toPie(options());
    expect(data.items).toEqual([
      { name: 'Tokyo', value: 60 },
      { name: 'Berlin', value: 40 },
      { name: 'Lisbon', value: 5 },
    ]);
  });
});

describe('toScatter', () => {
  it('keeps only numeric pairs and groups by series', () => {
    const data = toScatter(options({ x: 'revenue', y: 'revenue', series: 'city' }));
    expect(data.groups).toHaveLength(3);
    expect(data.groups[0].points).toEqual([[10, 10], [30, 30]]);
  });
});

describe('toHeatmap', () => {
  it('builds a category matrix', () => {
    const data = toHeatmap(options({ series: 'product' }));
    expect(data.xCats).toEqual(['Berlin', 'Tokyo', 'Lisbon']);
    expect(data.yCats).toEqual(['Espresso', 'Latte']);
    expect(data.values).toHaveLength(5);
    expect(data.max).toBe(40);
  });
});

describe('toHistogram', () => {
  it('bins all numeric values', () => {
    const data = toHistogram(options({ x: 'revenue' }));
    if (data.kind !== 'cartesian') throw new Error('expected cartesian');
    const total = data.series[0].values.reduce((sum, value) => sum + value, 0);
    expect(total).toBe(5);
    expect(data.categories.length).toBeGreaterThanOrEqual(5);
  });
});
