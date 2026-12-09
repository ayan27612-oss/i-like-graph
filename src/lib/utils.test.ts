import { describe, expect, it } from 'vitest';
import { escapeCsvCell, formatNumber, toCsv } from './utils';

describe('escapeCsvCell', () => {
  it('guards spreadsheet formula injection', () => {
    expect(escapeCsvCell('=1+2')).toBe("'=1+2");
    expect(escapeCsvCell('+SUM(A1)')).toBe("'+SUM(A1)");
    expect(escapeCsvCell('-2')).toBe("'-2");
    expect(escapeCsvCell('@cmd')).toBe("'@cmd");
    expect(escapeCsvCell(-2)).toBe('-2');
  });

  it('quotes cells with separators and quotes', () => {
    expect(escapeCsvCell('a,b')).toBe('"a,b"');
    expect(escapeCsvCell('say "hi"')).toBe('"say ""hi"""');
    expect(escapeCsvCell('plain')).toBe('plain');
    expect(escapeCsvCell(null)).toBe('');
  });

  it('serialises rows to CSV', () => {
    const csv = toCsv(['name', 'value'], [['A', 1], ['B,2', '=x']]);
    expect(csv).toBe('name,value\nA,1\n"B,2",\'=x');
  });
});

describe('formatNumber', () => {
  it('formats compactly', () => {
    expect(formatNumber(0)).toBe('0');
    expect(formatNumber(1500)).toBe('1.5K');
    expect(formatNumber(2_500_000)).toBe('2.5M');
    expect(formatNumber(12.34)).toBe('12.3');
    expect(formatNumber(Number.NaN)).toBe('-');
  });
});
