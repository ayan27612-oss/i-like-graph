import { useMemo, type RefObject } from 'react';
import { Check, Download, FileJson, FileSpreadsheet, Image as ImageIcon, Link2, Moon, Share2, Sun } from 'lucide-react';
import { PALETTES } from '../lib/types';
import { useAppStore } from '../store/useAppStore';
import { buildChartOption } from '../lib/chart';
import { chartDataFor } from '../lib/aggregate';
import { exportPng, exportProjectFile, exportSvg, slugify } from '../lib/export';
import { download, toCsv } from '../lib/utils';
import { Button, Field, SectionTitle, Segmented } from './ui';

export function StylePanel({ chartHostRef }: { chartHostRef: RefObject<HTMLDivElement | null> }) {
  const project = useAppStore((state) => state.project);
  const selectedChartId = useAppStore((state) => state.selectedChartId);
  const setTheme = useAppStore((state) => state.setTheme);
  const setShareOpen = useAppStore((state) => state.setShareOpen);
  const showToast = useAppStore((state) => state.showToast);

  const chart = project?.charts.find((entry) => entry.id === selectedChartId) ?? project?.charts[0];
  const theme = project?.theme;
  const option = useMemo(
    () =>
      chart && project && theme
        ? buildChartOption(chart, chartDataFor(chart, project.datasets), { mode: theme.mode, palette: theme.palette })
        : null,
    [chart, project, theme],
  );

  if (!project || !theme) return null;

  const background = theme.mode === 'dark' ? '#0e1016' : '#ffffff';
  const fileBase = slugify(chart?.title || project.name);

  function exportPngFile() {
    if (!chartHostRef.current || !chart) {
      showToast('Open a chart first', 'info');
      return;
    }
    if (exportPng(chartHostRef.current, fileBase, background)) showToast('PNG exported');
    else showToast('Could not export the chart', 'error');
  }

  function exportSvgFile() {
    if (!option) return;
    exportSvg(option, fileBase, background);
    showToast('SVG exported');
  }

  function exportDataCsv() {
    const dataset = project?.datasets.find((entry) => entry.id === chart?.dataId) ?? project?.datasets[0];
    if (!dataset) return;
    const csv = toCsv(
      dataset.fields.map((field) => field.name),
      dataset.rows.map((row) => dataset.fields.map((field) => row[field.name])),
    );
    download(`${slugify(dataset.name)}.csv`, csv, 'text/csv');
    showToast('Data exported as CSV');
  }

  return (
    <div className="space-y-6 p-4">
      <div className="space-y-3">
        <SectionTitle>Appearance</SectionTitle>
        <Field label="Mode">
          <Segmented
            value={theme.mode}
            onChange={(mode) => setTheme({ mode })}
            options={[
              {
                value: 'dark',
                label: (
                  <span className="flex items-center justify-center gap-1.5">
                    <Moon className="h-3 w-3" /> Dark
                  </span>
                ),
              },
              {
                value: 'light',
                label: (
                  <span className="flex items-center justify-center gap-1.5">
                    <Sun className="h-3 w-3" /> Light
                  </span>
                ),
              },
            ]}
          />
        </Field>

        <div className="space-y-1.5">
          <span className="text-[11px] font-medium uppercase tracking-wide text-muted">Palette</span>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(PALETTES).map(([key, palette]) => {
              const active = theme.paletteName === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTheme({ paletteName: key, palette: [...palette.colors] })}
                  className={`focus-ring rounded-xl border p-2 text-left transition-all ${
                    active ? 'border-accent/60 bg-accent/5' : 'border-line bg-surface-2/40 hover:border-line-strong'
                  }`}
                >
                  <span className="flex items-center justify-between text-[11px] font-medium">
                    {palette.label}
                    {active ? <Check className="h-3 w-3 text-accent" /> : null}
                  </span>
                  <span className="mt-1.5 flex gap-1">
                    {palette.colors.slice(0, 6).map((color) => (
                      <span key={color} className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <SectionTitle>Export</SectionTitle>
        <div className="grid grid-cols-2 gap-2">
          <Button size="sm" variant="subtle" onClick={exportPngFile}>
            <ImageIcon className="h-3.5 w-3.5" /> PNG
          </Button>
          <Button size="sm" variant="subtle" onClick={exportSvgFile}>
            <Download className="h-3.5 w-3.5" /> SVG
          </Button>
          <Button size="sm" variant="subtle" onClick={() => exportProjectFile(project)}>
            <FileJson className="h-3.5 w-3.5" /> Project
          </Button>
          <Button size="sm" variant="subtle" onClick={exportDataCsv}>
            <FileSpreadsheet className="h-3.5 w-3.5" /> Data
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        <SectionTitle>Share</SectionTitle>
        <Button variant="primary" size="sm" className="w-full" onClick={() => setShareOpen(true)}>
          <Share2 className="h-3.5 w-3.5" /> Get share link &amp; embed
        </Button>
        <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-faint">
          <Link2 className="mt-0.5 h-3 w-3 shrink-0" />
          Links carry the whole project compressed in the URL - no server, no account.
        </p>
      </div>
    </div>
  );
}
