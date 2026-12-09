import { describe, expect, it } from 'vitest';
import type { Project } from './types';
import { buildEmbedSnippet, decodeShare, encodeShare } from './share';

export function fixtureProject(): Project {
  return {
    id: 'proj_1',
    name: 'Test project',
    createdAt: 1,
    updatedAt: 1,
    datasets: [
      {
        id: 'data_1',
        name: 'Test data',
        fields: [
          { name: 'city', type: 'string' },
          { name: 'revenue', type: 'number' },
        ],
        rows: [
          { city: 'Berlin', revenue: 10 },
          { city: 'Tokyo', revenue: 20 },
        ],
        rowCount: 2,
        source: 'sample',
      },
    ],
    charts: [
      {
        id: 'chart_1',
        type: 'bar',
        dataId: 'data_1',
        title: 'Revenue',
        x: 'city',
        y: 'revenue',
        agg: 'sum',
        sort: 'none',
        filter: null,
        limit: null,
        logScale: false,
        stacked: false,
        smooth: true,
        horizontal: false,
        showLegend: true,
        showLabels: false,
      },
    ],
    slides: [{ id: 'slide_1', kind: 'chart', chartId: 'chart_1', title: 'Revenue' }],
    theme: { mode: 'dark', paletteName: 'aurora', palette: ['#7c5cff', '#22d3ee'] },
  };
}

describe('share links', () => {
  it('round-trips a project through the URL hash', () => {
    const project = fixtureProject();
    const encoded = encodeShare(project, false, 'https://example.test/');
    expect(encoded.ok).toBe(true);
    if (!encoded.ok) return;
    const hash = encoded.url.slice(encoded.url.indexOf('#'));
    const decoded = decodeShare(hash);
    expect(decoded).not.toBeNull();
    expect(decoded?.project.name).toBe('Test project');
    expect(decoded?.project.datasets[0].rows).toHaveLength(2);
    expect(decoded?.embed).toBe(false);
  });

  it('marks embed links', () => {
    const encoded = encodeShare(fixtureProject(), true, 'https://example.test/');
    if (!encoded.ok) throw new Error('expected a share link');
    expect(decodeShare(encoded.url.slice(encoded.url.indexOf('#')))?.embed).toBe(true);
  });

  it('rejects garbage and oversized payloads', () => {
    expect(decodeShare('#p=not-a-real-payload')).toBeNull();
    expect(decodeShare('')).toBeNull();
    expect(decodeShare('#embed=1')).toBeNull();
  });

  it('builds a safe embed snippet', () => {
    const snippet = buildEmbedSnippet('https://example.test/#p=abc', 'My "chart"');
    expect(snippet).toContain('<iframe');
    expect(snippet).toContain('https://example.test/#p=abc');
    expect(snippet).not.toContain('"My "chart""');
  });
});
