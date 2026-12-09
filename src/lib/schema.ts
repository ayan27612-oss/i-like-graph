import { z } from 'zod';
import { MAX_ROWS } from './parse';

const cellSchema = z.union([z.string().max(20_000), z.number(), z.boolean(), z.null()]);

const fieldSchema = z.object({
  name: z.string().min(1).max(300),
  type: z.enum(['number', 'string', 'date', 'boolean', 'mixed']),
});

const datasetSchema = z.object({
  id: z.string().max(120),
  name: z.string().max(300),
  fields: z.array(fieldSchema).max(500),
  rows: z.array(z.record(z.string().max(300), cellSchema)).max(MAX_ROWS),
  rowCount: z.number().int().min(0),
  source: z.enum(['csv', 'json', 'sample', 'paste']),
  truncated: z.boolean().optional(),
});

const chartSchema = z.object({
  id: z.string().max(120),
  type: z.enum(['bar', 'line', 'area', 'scatter', 'pie', 'histogram', 'heatmap', 'treemap', 'radar']),
  dataId: z.string().max(120),
  title: z.string().max(300),
  x: z.string().max(300).optional(),
  y: z.string().max(300).optional(),
  series: z.string().max(300).optional(),
  agg: z.enum(['sum', 'avg', 'count', 'median', 'min', 'max']),
  sort: z.enum(['none', 'asc', 'desc', 'value-asc', 'value-desc']),
  filter: z
    .object({
      field: z.string().max(300),
      op: z.enum(['eq', 'neq', 'contains', 'gt', 'lt']),
      value: z.string().max(1000),
    })
    .nullable(),
  limit: z.number().int().min(0).max(10_000).nullable(),
  logScale: z.boolean(),
  stacked: z.boolean(),
  smooth: z.boolean(),
  horizontal: z.boolean(),
  showLegend: z.boolean(),
  showLabels: z.boolean(),
});

const slideSchema = z.object({
  id: z.string().max(120),
  kind: z.enum(['chart', 'text']),
  chartId: z.string().max(120).optional(),
  title: z.string().max(500),
  body: z.string().max(20_000).optional(),
});

const themeSchema = z.object({
  mode: z.enum(['dark', 'light']),
  paletteName: z.string().max(60),
  palette: z.array(z.string().max(30)).min(1).max(24),
});

export const projectSchema = z.object({
  id: z.string().max(120),
  name: z.string().min(1).max(300),
  createdAt: z.number(),
  updatedAt: z.number(),
  datasets: z.array(datasetSchema).max(20),
  charts: z.array(chartSchema).max(200),
  slides: z.array(slideSchema).max(200),
  theme: themeSchema,
});

export type SafeProject = z.infer<typeof projectSchema>;

/** Validate an untrusted project (share link or imported file) and normalise row counts. */
export function validateProject(input: unknown): { ok: true; project: SafeProject } | { ok: false; error: string } {
  const parsed = projectSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid project data.' };
  }
  const project = parsed.data;
  return {
    ok: true,
    project: {
      ...project,
      datasets: project.datasets.map((dataset) => ({ ...dataset, rowCount: dataset.rows.length })),
    },
  };
}
