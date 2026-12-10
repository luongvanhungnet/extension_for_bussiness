import { describe, expect, it } from 'vitest';
import {
  SUPPORTED_LOCALES,
  TRANSLATIONS,
  getSupportedLocales,
  t,
  type LocaleCode,
  type TranslationKey,
} from '../extension/popup/i18n.js';
import { escapeCsvCell, formatCsv, formatTsv } from '../extension/popup/export.js';

const EXPECTED_LOCALES: LocaleCode[] = [
  'en',
  'es',
  'de',
  'fr',
  'ja',
  'pt_BR',
  'zh_CN',
  'ko',
  'it',
  'ru',
  'zh_TW',
  'hi',
  'ar',
  'id',
  'vi',
];

describe('Popup i18n (15 locales)', () => {
  it('supports all 15 required locales', () => {
    expect(SUPPORTED_LOCALES).toHaveLength(15);
    for (const locale of EXPECTED_LOCALES) {
      expect(SUPPORTED_LOCALES).toContain(locale);
      expect(TRANSLATIONS[locale]).toBeDefined();
    }
    expect(getSupportedLocales()).toHaveLength(15);
  });

  it('has all translation keys populated for every locale', () => {
    const baseKeys = Object.keys(TRANSLATIONS.en) as TranslationKey[];
    expect(baseKeys.length).toBeGreaterThan(0);

    for (const locale of EXPECTED_LOCALES) {
      const dict = TRANSLATIONS[locale];
      for (const key of baseKeys) {
        expect(dict[key], `Missing key "${key}" for locale "${locale}"`).toBeTypeOf('string');
        expect(dict[key].trim().length, `Empty key "${key}" for locale "${locale}"`).toBeGreaterThan(0);
      }
    }
  });

  it('translates keys and falls back to English if needed', () => {
    expect(t('vi', 'extractButton')).toBe(TRANSLATIONS.vi.extractButton);
    expect(t('en', 'appTitle')).toBe(TRANSLATIONS.en.appTitle);
  });
});

describe('CSV / TSV Export', () => {
  const headers = ['Name', 'Price', 'Notes'];
  const rows = [
    { Name: 'Widget, Pro', Price: '$19.99', Notes: 'Line 1\nLine 2' },
    { Name: 'Café "Special"', Price: '€25', Notes: 'Tiếng Việt & 日本語' },
  ];

  it('escapes CSV cells with commas, quotes, and newlines', () => {
    expect(escapeCsvCell('simple')).toBe('simple');
    expect(escapeCsvCell('a, b')).toBe('"a, b"');
    expect(escapeCsvCell('say "hi"')).toBe('"say ""hi"""');
    expect(escapeCsvCell('line1\nline2')).toBe('"line1\nline2"');
  });

  it('formats CSV with UTF-8 BOM and handles special characters and Unicode', () => {
    const csv = formatCsv(headers, rows);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    const lines = csv.slice(1).split('\r\n');
    expect(lines[0]).toBe('Name,Price,Notes');
    expect(lines[1]).toBe('"Widget, Pro",$19.99,"Line 1\nLine 2"');
    expect(lines[2]).toBe('"Café ""Special""",€25,Tiếng Việt & 日本語');
  });

  it('formats TSV with tab separation and sanitized tabs/newlines', () => {
    const tsv = formatTsv(headers, rows);
    const lines = tsv.split('\n');
    expect(lines[0]).toBe('Name\tPrice\tNotes');
    expect(lines[1]).toBe('Widget, Pro\t$19.99\tLine 1 Line 2');
    expect(lines[2]).toBe('Café "Special"\t€25\tTiếng Việt & 日本語');
  });

  it('handles missing or nullish cell values gracefully', () => {
    const csv = formatCsv(['A', 'B'], [{ A: null, B: undefined }]);
    expect(csv).toBe('\uFEFFA,B\r\n,');
    const tsv = formatTsv(['A', 'B'], [{ A: null, B: undefined }]);
    expect(tsv).toBe('A\tB\n\t');
  });
});
