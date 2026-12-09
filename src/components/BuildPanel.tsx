import { useMemo } from 'react';
import {
  AreaChart,
  Activity,
  BarChart3,
  Boxes,
  Grid3x3,
  LineChart,
  PieChart,
  Plus,
  Radar,
  ScatterChart,
  Trash2,
  X,
} from 'lucide-react';
import { AGG_TYPES, CHART_TYPES, type ChartType, type FilterOp } from '../lib/types';
import { useAppStore } from '../store/useAppStore';
import { cn } from '../lib/utils';
import { Button, EmptyState, Field, Select, SectionTitle, Switch } from './ui';

export const CHART_ICONS: Record<ChartType, typeof BarChart3> = {
  bar: BarChart3,
  line: LineChart,
  area: AreaChart,
  scatter: ScatterChart,
  pie: PieChart,
  histogram: Activity,
  heatmap: Grid3x3,
  treemap: Boxes,
  radar: Radar,
};

const FILTER_OPS: { value: FilterOp; label: string }[] = [
  { value: 'eq', label: 'equals' },
  { value: 'neq', label: 'not equals' },
  { value: 'contains', label: 'contains' },
  { value: 'gt', label: 'greater than' },
  { value: 'lt', label: 'less than' },
];

export function BuildPanel() {
  const project = useAppStore((state) => state.project);
  const selectedChartId = useAppStore((state) => state.selectedChartId);
  const updateChart = useAppStore((state) => state.updateChart);
  const deleteChart = useAppStore((state) => state.deleteChart);
  const addChart = useAppStore((state) => state.addChart);

  const chart = project?.charts.find((entry) => entry.id === selectedChartId) ?? project?.charts[0];
  const dataset = useMemo(
    () => project?.datasets.find((entry) => entry.id === chart?.dataId) ?? project?.datasets[0],
    [project, chart],
  );

  if (!chart || !project) {
    return (
      <EmptyState
        icon={<BarChart3 className="h-6 w-6" />}
        title="No charts yet"
        description="Create your first chart to start exploring your data."
        action={<Button onClick={() => addChart()}>Create chart</Button>}
      />
    );
  }

  const fields = dataset?.fields ?? [];
  const numericFields = fields.filter((field) => field.type === 'number');
  const categoryFields = fields.filter((field) => field.type === 'string' || field.type === 'date');
  const isScatter = chart.type === 'scatter';
  const isHeatmap = chart.type === 'heatmap';
  const isHistogram = chart.type === 'histogram';
  const isRadar = chart.type === 'radar';

  const xLabel = isScatter ? 'X (numeric)' : isHistogram ? 'Value field' : isHeatmap ? 'X category' : isRadar ? 'Axis category' : 'X axis';
  const yLabel = isScatter ? 'Y (numeric)' : chart.type === 'pie' ? 'Value' : isHeatmap ? 'Value' : 'Y axis';
  const seriesLabel = isHeatmap ? 'Split by (rows)' : isRadar ? 'Series' : 'Split by';

  function onTypeChange(type: ChartType) {
    if (!chart) return;
    const patch: Partial<typeof chart> = { type };
    if (type === 'scatter') {
      patch.x = numericFields[0]?.name;
      patch.y = numericFields[1]?.name ?? numericFields[0]?.name;
      patch.series = undefined;
    } else if (type === 'histogram') {
      patch.x = numericFields[0]?.name ?? chart.x;
    } else if (!isScatter && chart.x && !categoryFields.some((field) => field.name === chart.x) && type !== 'heatmap') {
      patch.x = categoryFields[0]?.name ?? chart.x;
    }
    updateChart(chart.id, patch);
  }

  function onDatasetChange(dataId: string) {
    if (!chart) return;
    const next = project?.datasets.find((entry) => entry.id === dataId);
    const has = (name?: string) => (name ? next?.fields.some((field) => field.name === name) : false);
    updateChart(chart.id, {
      dataId,
      x: has(chart.x) ? chart.x : next?.fields.find((field) => field.type === 'string' || field.type === 'date')?.name,
      y: has(chart.y) ? chart.y : next?.fields.find((field) => field.type === 'number')?.name,
      series: has(chart.series) ? chart.series : undefined,
      filter: chart.filter && has(chart.filter.field) ? chart.filter : null,
    });
  }

  return (
    <div className="space-y-5 p-4">
      <div>
        <SectionTitle>Chart type</SectionTitle>
        <div className="grid grid-cols-3 gap-1.5">
          {CHART_TYPES.map((type) => {
            const Icon = CHART_ICONS[type.value];
            const active = chart.type === type.value;
            return (
              <button
                key={type.value}
                type="button"
                onClick={() => onTypeChange(type.value)}
                className={cn(
                  'focus-ring flex flex-col items-center gap-1.5 rounded-xl border px-1 py-2.5 text-[10px] font-medium transition-all',
                  active
                    ? 'border-accent/60 bg-accent/10 text-fg shadow-[inset_0_0_0_1px_var(--ilg-accent)]'
                    : 'border-line bg-surface-2/40 text-muted hover:border-line-strong hover:text-fg',
                )}
              >
                <Icon className={cn('h-4 w-4', active ? 'text-accent' : 'text-faint')} />
                {type.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        <SectionTitle>Data</SectionTitle>
        {project.datasets.length > 1 ? (
          <Field label="Dataset">
            <Select value={chart.dataId} onChange={(event) => onDatasetChange(event.target.value)}>
              {project.datasets.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.name}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}
        <Field label="Title">
          <input
            value={chart.title}
            onChange={(event) => updateChart(chart.id, { title: event.target.value })}
            placeholder="Chart title"
            className="focus-ring h-9 w-full rounded-xl border border-line bg-surface-2/60 px-3 text-sm text-fg placeholder:text-faint focus:border-accent/60"
          />
        </Field>
      </div>

      <div className="space-y-3">
        <SectionTitle>Encoding</SectionTitle>
        <Field label={xLabel}>
          <Select value={chart.x ?? ''} onChange={(event) => updateChart(chart.id, { x: event.target.value || undefined })}>
            <option value="">None</option>
            {fields.map((field) => (
              <option key={field.name} value={field.name}>
                {field.name} · {field.type}
              </option>
            ))}
          </Select>
        </Field>
        {!isHistogram ? (
          <Field label={yLabel}>
            <Select value={chart.y ?? ''} onChange={(event) => updateChart(chart.id, { y: event.target.value || undefined })}>
              <option value="">None</option>
              {fields.map((field) => (
                <option key={field.name} value={field.name}>
                  {field.name} · {field.type}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}
        {!isScatter && !isHistogram ? (
          <Field label={seriesLabel} hint="optional">
            <Select
              value={chart.series ?? ''}
              onChange={(event) => updateChart(chart.id, { series: event.target.value || undefined })}
            >
              <option value="">None</option>
              {fields.map((field) => (
                <option key={field.name} value={field.name}>
                  {field.name} · {field.type}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}
        {!isScatter ? (
          <Field label="Aggregate">
            <Select value={chart.agg} onChange={(event) => updateChart(chart.id, { agg: event.target.value as typeof chart.agg })}>
              {AGG_TYPES.map((agg) => (
                <option key={agg.value} value={agg.value}>
                  {agg.label}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}
      </div>

      <div className="space-y-3">
        <SectionTitle>Order & filter</SectionTitle>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Sort">
            <Select value={chart.sort} onChange={(event) => updateChart(chart.id, { sort: event.target.value as typeof chart.sort })}>
              <option value="none">Original</option>
              <option value="asc">A → Z</option>
              <option value="desc">Z → A</option>
              <option value="value-asc">Value ↑</option>
              <option value="value-desc">Value ↓</option>
            </Select>
          </Field>
          <Field label="Top N">
            <input
              type="number"
              min={1}
              max={10000}
              value={chart.limit ?? ''}
              placeholder="All"
              onChange={(event) => {
                const value = event.target.value === '' ? null : Math.max(1, Number(event.target.value));
                updateChart(chart.id, { limit: value });
              }}
              className="focus-ring h-9 w-full rounded-xl border border-line bg-surface-2/60 px-3 text-sm text-fg placeholder:text-faint focus:border-accent/60"
            />
          </Field>
        </div>

        {chart.filter ? (
          <div className="space-y-2 rounded-xl border border-line bg-surface-2/40 p-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium uppercase tracking-wide text-faint">Filter</span>
              <button
                type="button"
                className="focus-ring rounded-md text-faint hover:text-danger"
                onClick={() => updateChart(chart.id, { filter: null })}
                aria-label="Remove filter"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <Select
              value={chart.filter.field}
              onChange={(event) => updateChart(chart.id, { filter: { ...chart.filter!, field: event.target.value } })}
            >
              {fields.map((field) => (
                <option key={field.name} value={field.name}>
                  {field.name}
                </option>
              ))}
            </Select>
            <div className="grid grid-cols-2 gap-2">
              <Select
                value={chart.filter.op}
                onChange={(event) => updateChart(chart.id, { filter: { ...chart.filter!, op: event.target.value as FilterOp } })}
              >
                {FILTER_OPS.map((op) => (
                  <option key={op.value} value={op.value}>
                    {op.label}
                  </option>
                ))}
              </Select>
              <input
                value={chart.filter.value}
                onChange={(event) => updateChart(chart.id, { filter: { ...chart.filter!, value: event.target.value } })}
                placeholder="value"
                className="focus-ring h-9 w-full rounded-xl border border-line bg-surface-2/60 px-3 text-sm text-fg placeholder:text-faint focus:border-accent/60"
              />
            </div>
          </div>
        ) : (
          <Button
            size="sm"
            variant="ghost"
            className="w-full border border-dashed border-line"
            onClick={() =>
              updateChart(chart.id, {
                filter: { field: fields[0]?.name ?? '', op: 'contains', value: '' },
              })
            }
          >
            <Plus className="h-3.5 w-3.5" /> Add filter
          </Button>
        )}
      </div>

      <div className="space-y-2.5">
        <SectionTitle>Display</SectionTitle>
        {chart.type === 'bar' || chart.type === 'area' ? (
          <Switch checked={chart.stacked} onChange={(value) => updateChart(chart.id, { stacked: value })} label="Stacked" />
        ) : null}
        {(chart.type === 'bar' || chart.type === 'line' || chart.type === 'area') && (
          <Switch checked={chart.horizontal} onChange={(value) => updateChart(chart.id, { horizontal: value })} label="Horizontal bars" />
        )}
        {(chart.type === 'line' || chart.type === 'area') && (
          <Switch checked={chart.smooth} onChange={(value) => updateChart(chart.id, { smooth: value })} label="Smooth curve" />
        )}
        {chart.type !== 'pie' && chart.type !== 'radar' && chart.type !== 'treemap' ? (
          <Switch checked={chart.logScale} onChange={(value) => updateChart(chart.id, { logScale: value })} label="Log scale" />
        ) : null}
        <Switch checked={chart.showLegend} onChange={(value) => updateChart(chart.id, { showLegend: value })} label="Legend" />
        <Switch checked={chart.showLabels} onChange={(value) => updateChart(chart.id, { showLabels: value })} label="Data labels" />
      </div>

      <Button
        variant="danger"
        size="sm"
        className="w-full"
        onClick={() => {
          if (window.confirm('Delete this chart and its slides?')) deleteChart(chart.id);
        }}
      >
        <Trash2 className="h-3.5 w-3.5" /> Delete chart
      </Button>
    </div>
  );
}
