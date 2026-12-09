import { useMemo, useRef, useState, type DragEvent } from 'react';
import {
  CalendarDays,
  Database,
  FileUp,
  Hash,
  Blend,
  TableProperties,
  ToggleLeft,
  Type as TypeIcon,
  ClipboardPaste,
  Sparkles,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import type { ColumnType, Dataset, Field } from '../lib/types';
import { parseFile, parseText } from '../lib/parse';
import { SAMPLES } from '../lib/samples';
import { useAppStore } from '../store/useAppStore';
import { cn, pluralize } from '../lib/utils';
import { Badge, Button, Dialog, EmptyState, Field as FieldRow, SectionTitle, TextArea } from './ui';

const TYPE_META: Record<ColumnType, { icon: typeof Hash; label: string }> = {
  number: { icon: Hash, label: 'number' },
  string: { icon: TypeIcon, label: 'text' },
  date: { icon: CalendarDays, label: 'date' },
  boolean: { icon: ToggleLeft, label: 'boolean' },
  mixed: { icon: Blend, label: 'mixed' },
};

function FieldIcon({ field }: { field: Field }) {
  const meta = TYPE_META[field.type];
  const Icon = meta.icon;
  return (
    <span className="flex items-center gap-2 text-xs text-fg" title={meta.label}>
      <Icon className="h-3.5 w-3.5 shrink-0 text-faint" />
      <span className="truncate">{field.name}</span>
      <span className="ml-auto shrink-0 text-[10px] uppercase tracking-wide text-faint">{meta.label}</span>
    </span>
  );
}

function PreviewTable({ dataset }: { dataset: Dataset }) {
  const rows = dataset.rows.slice(0, 100);
  return (
    <div className="overflow-auto rounded-xl border border-line">
      <table className="w-max min-w-full border-collapse text-left text-[11px]">
        <thead className="sticky top-0 bg-surface-2">
          <tr>
            {dataset.fields.map((field) => (
              <th key={field.name} className="whitespace-nowrap border-b border-line px-2.5 py-2 font-medium text-muted">
                {field.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="font-mono">
          {rows.map((row, index) => (
            <tr key={index} className="border-b border-line/60 last:border-0 hover:bg-surface-2/50">
              {dataset.fields.map((field) => (
                <td key={field.name} className="max-w-[220px] truncate whitespace-nowrap px-2.5 py-1.5 text-fg/90">
                  {row[field.name] === null || row[field.name] === undefined ? (
                    <span className="text-faint">null</span>
                  ) : (
                    String(row[field.name])
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {dataset.rows.length > rows.length ? (
        <p className="border-t border-line px-3 py-2 text-[10px] text-faint">
          Showing {rows.length} of {dataset.rows.length.toLocaleString()} rows
        </p>
      ) : null}
    </div>
  );
}

export function DataPanel() {
  const project = useAppStore((state) => state.project);
  const selectedDatasetId = useAppStore((state) => state.selectedDatasetId);
  const selectDataset = useAppStore((state) => state.selectDataset);
  const addDataset = useAppStore((state) => state.addDataset);
  const showToast = useAppStore((state) => state.showToast);

  const [previewOpen, setPreviewOpen] = useState(true);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const datasets = project?.datasets ?? [];
  const dataset = datasets.find((entry) => entry.id === selectedDatasetId) ?? datasets[0];

  const fieldCounts = useMemo(() => {
    if (!dataset) return [];
    return dataset.fields.map((field) => {
      const nonEmpty = dataset.rows.reduce((total, row) => {
        const value = row[field.name];
        return total + (value === null || value === undefined || value === '' ? 0 : 1);
      }, 0);
      return { field, filled: nonEmpty };
    });
  }, [dataset]);

  async function importFiles(files: FileList | File[]) {
    for (const file of Array.from(files).slice(0, 5)) {
      try {
        const parsed = await parseFile(file);
        addDataset(parsed);
      } catch (error) {
        showToast(error instanceof Error ? error.message : 'Could not read that file', 'error');
      }
    }
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer.files.length > 0) void importFiles(event.dataTransfer.files);
  }

  function importPasted() {
    if (!pasteText.trim()) return;
    try {
      const parsed = parseText(pasteText, 'Pasted data');
      addDataset(parsed);
      setPasteOpen(false);
      setPasteText('');
    } catch {
      showToast('Could not parse the pasted data', 'error');
    }
  }

  return (
    <div
      className={cn('flex h-full flex-col gap-4 overflow-y-auto p-4 transition-colors', dragging && 'bg-accent/5')}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
    >
      <input
        ref={fileRef}
        type="file"
        accept=".csv,.tsv,.txt,.json"
        multiple
        className="hidden"
        onChange={(event) => {
          if (event.target.files) void importFiles(event.target.files);
          event.target.value = '';
        }}
      />

      <div>
        <SectionTitle>Data</SectionTitle>
        {datasets.length === 0 ? (
          <EmptyState
            icon={<Database className="h-6 w-6" />}
            title="Bring your data"
            description="Drop a CSV, TSV or JSON file here, or start from a sample dataset."
            className="rounded-2xl border border-dashed border-line"
          />
        ) : (
          <div className="space-y-2">
            {datasets.length > 1 ? (
              <div className="relative">
                <select
                  value={dataset?.id ?? ''}
                  onChange={(event) => selectDataset(event.target.value)}
                  className="focus-ring h-9 w-full appearance-none rounded-xl border border-line bg-surface-2/60 px-3 pr-8 text-xs font-medium text-fg"
                >
                  {datasets.map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {entry.name} ({entry.rowCount.toLocaleString()} rows)
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
              </div>
            ) : dataset ? (
              <div className="flex items-center gap-2 rounded-xl border border-line bg-surface-2/50 px-3 py-2">
                <Database className="h-3.5 w-3.5 text-accent" />
                <span className="truncate text-xs font-medium">{dataset.name}</span>
                <Badge className="ml-auto shrink-0">{pluralize(dataset.rowCount, 'row')}</Badge>
              </div>
            ) : null}
            {dataset?.truncated ? (
              <p className="text-[10px] leading-relaxed text-warning">
                Large file - only the first {dataset.rowCount.toLocaleString()} rows were imported.
              </p>
            ) : null}
          </div>
        )}

        <div className="mt-2 grid grid-cols-2 gap-2">
          <Button size="sm" variant="subtle" onClick={() => fileRef.current?.click()}>
            <FileUp className="h-3.5 w-3.5" /> Upload
          </Button>
          <Button size="sm" variant="subtle" onClick={() => setPasteOpen(true)}>
            <ClipboardPaste className="h-3.5 w-3.5" /> Paste
          </Button>
        </div>
      </div>

      {datasets.length === 0 ? (
        <div>
          <SectionTitle>Try a sample</SectionTitle>
          <div className="space-y-2">
            {SAMPLES.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => addDataset(sample.build())}
                className="focus-ring group flex w-full items-center gap-3 rounded-xl border border-line bg-surface-2/40 px-3 py-2.5 text-left transition-colors hover:border-accent/40 hover:bg-surface-2"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-accent" />
                <span className="min-w-0">
                  <span className="block truncate text-xs font-medium text-fg">{sample.name}</span>
                  <span className="block truncate text-[10px] text-faint">{sample.description}</span>
                </span>
                <ChevronRight className="ml-auto h-3.5 w-3.5 shrink-0 text-faint transition-transform group-hover:translate-x-0.5" />
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {dataset ? (
        <>
          <div>
            <SectionTitle>Fields</SectionTitle>
            <div className="space-y-1">
              {fieldCounts.map(({ field, filled }) => (
                <div key={field.name} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-surface-2/60">
                  <FieldIcon field={field} />
                  <span className="shrink-0 font-mono text-[10px] text-faint">{filled.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <SectionTitle
              action={
                <button
                  type="button"
                  onClick={() => setPreviewOpen((open) => !open)}
                  className="focus-ring flex items-center gap-1 rounded-md text-[10px] text-faint hover:text-fg"
                >
                  <TableProperties className="h-3 w-3" />
                  {previewOpen ? 'Hide' : 'Preview'}
                </button>
              }
            >
              Rows
            </SectionTitle>
            {previewOpen ? <PreviewTable dataset={dataset} /> : null}
          </div>
        </>
      ) : null}

      <Dialog open={pasteOpen} onClose={() => setPasteOpen(false)} title="Paste data">
        <div className="space-y-3">
          <FieldRow label="CSV, TSV or JSON" hint="first row = headers">
            <TextArea
              rows={8}
              value={pasteText}
              onChange={(event) => setPasteText(event.target.value)}
              placeholder={'city,revenue\nBerlin,4200\nTokyo,5100'}
              className="font-mono text-xs"
            />
          </FieldRow>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setPasteOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={importPasted} disabled={!pasteText.trim()}>
              Import
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
