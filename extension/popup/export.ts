export type ExportRow = Record<string, unknown>;

const UTF8_BOM = '\uFEFF';

function stringifyCell(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }
  return String(value);
}

/**
 * Escape a single CSV cell according to RFC 4180.
 */
export function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Format headers and rows as a UTF-8 BOM CSV string for Excel compatibility.
 */
export function formatCsv(headers: string[], rows: ExportRow[]): string {
  const headerLine = headers.map((header) => escapeCsvCell(header)).join(',');
  const dataLines = rows.map((row) =>
    headers.map((header) => escapeCsvCell(stringifyCell(row[header]))).join(','),
  );
  return `${UTF8_BOM}${[headerLine, ...dataLines].join('\r\n')}`;
}

/**
 * Format headers and rows as a TSV string for direct clipboard paste into spreadsheets.
 */
export function formatTsv(headers: string[], rows: ExportRow[]): string {
  const sanitizeTsv = (text: string): string => text.replace(/[\t\r\n]+/g, ' ');
  const headerLine = headers.map(sanitizeTsv).join('\t');
  const dataLines = rows.map((row) =>
    headers.map((header) => sanitizeTsv(stringifyCell(row[header]))).join('\t'),
  );
  return [headerLine, ...dataLines].join('\n');
}
