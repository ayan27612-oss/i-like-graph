import { describe, expect, it } from 'vitest';
import { inferType, parseDelimited, parseJson, parseNumber, parseText } from './parse';

describe('parseNumber', () => {
  it('parses plain and formatted numbers', () => {
    expect(parseNumber('42')).toBe(42);
    expect(parseNumber('1,234.5')).toBe(1234.5);
    expect(parseNumber('$1,200')).toBe(1200);
    expect(parseNumber('12%')).toBe(12);
    expect(parseNumber(-3.5)).toBe(-3.5);
  });

  it('rejects non-numbers', () => {
    expect(parseNumber('Berlin')).toBeNull();
    expect(parseNumber('12abc')).toBeNull();
    expect(parseNumber('')).toBeNull();
    expect(parseNumber(null)).toBeNull();
  });
});

describe('inferType', () => {
  it('detects numbers, booleans, dates and strings', () => {
    expect(inferType(['1', '2', '3.5'])).toBe('number');
    expect(inferType(['true', 'no', 'YES'])).toBe('boolean');
    expect(inferType(['2024-01-02', '2024-03-04'])).toBe('date');
    expect(inferType(['Berlin', 'Tokyo'])).toBe('string');
    expect(inferType(['1', 'Berlin'])).toBe('string');
    expect(inferType([])).toBe('string');
  });
});

describe('parseDelimited', () => {
  it('parses CSV with headers and coerces values', () => {
    const dataset = parseDelimited('city,revenue,active\nBerlin,1200,true\nTokyo,980,false\n', 'Sales');
    expect(dataset.fields).toEqual([
      { name: 'city', type: 'string' },
      { name: 'revenue', type: 'number' },
      { name: 'active', type: 'boolean' },
    ]);
    expect(dataset.rows).toEqual([
      { city: 'Berlin', revenue: 1200, active: true },
      { city: 'Tokyo', revenue: 980, active: false },
    ]);
    expect(dataset.rowCount).toBe(2);
  });

  it('keeps empty cells as null', () => {
    const dataset = parseDelimited('name,score\nA,\nB,3\n', 'Scores');
    expect(dataset.rows[0].score).toBeNull();
    expect(dataset.rows[1].score).toBe(3);
  });
});

describe('parseJson', () => {
  it('accepts an array of objects', () => {
    const dataset = parseJson('[{"city":"Berlin","n":1},{"city":"Tokyo","n":2}]', 'Cities');
    expect(dataset.rowCount).toBe(2);
    expect(dataset.fields.map((field) => field.name)).toEqual(['city', 'n']);
  });

  it('finds an array inside an object payload', () => {
    const dataset = parseJson('{"data":[{"a":1},{"a":2}]}', 'Wrapped');
    expect(dataset.rowCount).toBe(2);
  });
});

describe('parseText', () => {
  it('sniffs JSON vs delimited text', () => {
    expect(parseText('[{"a":1}]', 'Json').source).toBe('json');
    expect(parseText('a,b\n1,2', 'Csv').source).toBe('csv');
  });
});
