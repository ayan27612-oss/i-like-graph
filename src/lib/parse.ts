import Papa from 'papaparse';
import type { Cell, ColumnType, Dataset, Field, Row } from './types';
import { isPlainObject, safeParseJson, uid } from './utils';

export const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_ROWS = 100_000;

const TRUE_VALUES = new Set(['true', 'yes', 'y']);
const FALSE_VALUES = new Set(['false', 'no', 'n']);

/** Parse a cell that may hold a formatted number: "1,234.5", "$1,200", "12%". */
export function parseNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string') return null;
  const cleaned = value.trim().replace(/[$€£¥%,\s]/g, '');
  if (cleaned === '' || !/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(cleaned)) return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

function looksLikeDate(value: string): boolean {
  const trimmed = value.trim();
  if (!/^\d{4}-\d{1,2}(-\d{1,2})?([T ]\d{1,2}:\d{2})?/.test(trimmed)) {
    return /^\d{1,2}[/.]\d{1,2}[/.]\d{2,4}$/.test(trimmed);
  }
  return !Number.isNaN(Date.parse(trimmed));
}

export function inferType(values: unknown[]): ColumnType {
  let seen = 0;
  let numbers = 0;
  let booleans = 0;
  let dates = 0;
  for (const value of values) {
    if (value === null || value === undefined || value === '') continue;
    seen += 1;
    if (parseNumber(value) !== null) numbers += 1;
    const lower = String(value).trim().toLowerCase();
    if (TRUE_VALUES.has(lower) || FALSE_VALUES.has(lower)) booleans += 1;
    if (typeof value === 'string' && looksLikeDate(value)) dates += 1;
  }
  if (seen === 0) return 'string';
  if (numbers === seen) return 'number';
  if (booleans === seen) return 'boolean';
  if (dates === seen) return 'date';
  return 'string';
}

function coerceCell(value: unknown, type: ColumnType): Cell {
  if (value === null || value === undefined) return null;
  if (typeof value === 'boolean') return value;
  if (type === 'number') {
    const num = parseNumber(value);
    return num === null ? (value === '' ? null : String(value)) : num;
  }
  if (type === 'boolean') {
    const lower = String(value).trim().toLowerCase();
    if (TRUE_VALUES.has(lower)) return true;
    if (FALSE_VALUES.has(lower)) return false;
    return String(value);
  }
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function buildDataset(name: string, source: Dataset['source'], rawRows: Record<string, unknown>[], truncated: boolean): Dataset {
  const capped = rawRows.slice(0, MAX_ROWS);
  const columnNames: string[] = [];
  const seen = new Set<string>();
  const probe = capped.length > 500 ? capped.slice(0, 500) : capped;
  for (const row of probe) {
    for (const key of Object.keys(row)) {
      if (!seen.has(key) && key !== '') {
        seen.add(key);
        columnNames.push(key);
      }
    }
  }
  const fields: Field[] = columnNames.map((column) => ({
    name: column,
    type: inferType(capped.slice(0, 1000).map((row) => row[column])),
  }));
  const typeByName = new Map(fields.map((field) => [field.name, field.type]));
  const rows: Row[] = capped.map((raw) => {
    const row: Row = {};
    for (const column of columnNames) row[column] = coerceCell(raw[column], typeByName.get(column) ?? 'string');
    return row;
  });
  return {
    id: uid('data'),
    name,
    fields,
    rows,
    rowCount: rows.length,
    source,
    truncated: truncated || rawRows.length > MAX_ROWS,
  };
}

export function parseDelimited(text: string, name: string, source: Dataset['source'] = 'csv'): Dataset {
  const result = Papa.parse<Record<string, unknown>>(text, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (header) => header.trim(),
  });
  const rows = result.data.filter((row) => isPlainObject(row));
  return buildDataset(name, source, rows, false);
}

export function parseJson(text: string, name: string): Dataset {
  const parsed = safeParseJson(text);
  let rows: Record<string, unknown>[] = [];
  if (Array.isArray(parsed)) {
    rows = parsed.filter(isPlainObject) as Record<string, unknown>[];
  } else if (isPlainObject(parsed)) {
    // Accept { data: [...] } / { rows: [...] } style payloads.
    const arrayValue = Object.values(parsed).find((value) => Array.isArray(value) && value.every(isPlainObject));
    if (Array.isArray(arrayValue)) rows = arrayValue as Record<string, unknown>[];
    else rows = [parsed];
  }
  return buildDataset(name, 'json', rows, false);
}

export function parseText(text: string, name: string): Dataset {
  const trimmed = text.trimStart();
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) return parseJson(text, name);
  return parseDelimited(text, name);
}

export async function parseFile(file: File): Promise<Dataset> {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error(`File is larger than ${MAX_FILE_BYTES / (1024 * 1024)} MB.`);
  }
  const text = await file.text();
  const name = file.name.replace(/\.[^.]+$/, '');
  if (file.name.toLowerCase().endsWith('.json')) return parseJson(text, name);
  return parseDelimited(text, name);
}
