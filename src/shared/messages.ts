export type PresetKey = 'ecommerce' | 'jobs' | 'leads' | 'custom';

export type ExtractSchema = Record<string, string>;

export type DataRow = Record<string, unknown>;

export interface ExtractionResult {
  headers: string[];
  rows: DataRow[];
}

export interface ExtractMessage {
  type: 'EXTRACT';
  url: string;
  content: string;
  preset: PresetKey;
}

export type ExtractResponse =
  | { ok: true; cached: boolean; result: ExtractionResult }
  | { ok: false; error: string };

export const PRESET_SCHEMAS: Record<PresetKey, ExtractSchema | undefined> = {
  ecommerce: { name: 'string', price: 'string', rating: 'string', url: 'string' },
  jobs: { title: 'string', company: 'string', location: 'string', salary: 'string' },
  leads: { name: 'string', company: 'string', email: 'string', phone: 'string', website: 'string' },
  custom: undefined,
};

export function isPresetKey(value: unknown): value is PresetKey {
  return typeof value === 'string' && Object.hasOwn(PRESET_SCHEMAS, value);
}

export function isExtractMessage(value: unknown): value is ExtractMessage {
  if (typeof value !== 'object' || value === null) return false;
  const msg = value as Record<string, unknown>;
  return (
    msg.type === 'EXTRACT' &&
    typeof msg.url === 'string' &&
    typeof msg.content === 'string' &&
    msg.content.trim().length > 0 &&
    isPresetKey(msg.preset)
  );
}

function isRow(value: unknown): value is DataRow {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Converts AI output `{ rows: [...] }` into ordered headers + rows. */
export function normalizeRows(data: unknown): ExtractionResult {
  const rawRows = isRow(data) ? data.rows : undefined;
  if (!Array.isArray(rawRows)) return { headers: [], rows: [] };

  const rows = rawRows.filter(isRow);
  const headers = [...new Set(rows.flatMap((row) => Object.keys(row)))];
  return headers.length === 0 ? { headers: [], rows: [] } : { headers, rows };
}
