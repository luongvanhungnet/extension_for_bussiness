import { formatCsv, formatTsv } from './export.js';
import { getSupportedLocales, t, type LocaleCode } from './i18n.js';
import { cleanDomText } from '../content/dom-cleaner.js';
import {
  isPresetKey,
  type ExtractMessage,
  type ExtractResponse,
  type ExtractionResult,
} from '../../src/shared/messages.js';

export type { ExtractionResult };

const RESTRICTED_URL = /^(chrome|chrome-extension|edge|about|devtools|view-source):/i;

let currentLocale: LocaleCode = 'en';
let currentResult: ExtractionResult = { headers: [], rows: [] };

function getElement<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`Missing popup element: #${id}`);
  }
  return el as T;
}

function applyTranslations(locale: LocaleCode): void {
  document.documentElement.lang = locale;
  getElement('app-title').textContent = t(locale, 'appTitle');
  getElement('language-label').textContent = t(locale, 'languageLabel');
  getElement('preset-label').textContent = t(locale, 'presetLabel');
  getElement('preset-ecommerce').textContent = t(locale, 'presetEcommerce');
  getElement('preset-jobs').textContent = t(locale, 'presetJobs');
  getElement('preset-leads').textContent = t(locale, 'presetLeads');
  getElement('preset-custom').textContent = t(locale, 'presetCustom');
  getElement('extract-btn').textContent = t(locale, 'extractButton');
  getElement('copy-tsv-btn').textContent = t(locale, 'copyTsvButton');
  getElement('download-csv-btn').textContent = t(locale, 'downloadCsvButton');

  if (currentResult.rows.length === 0) {
    getElement('status-text').textContent = t(locale, 'emptyState');
  }
}

function renderPreviewTable(result: ExtractionResult): void {
  const table = getElement<HTMLTableElement>('preview-table');
  const head = getElement<HTMLTableSectionElement>('preview-head');
  const body = getElement<HTMLTableSectionElement>('preview-body');
  const copyBtn = getElement<HTMLButtonElement>('copy-tsv-btn');
  const csvBtn = getElement<HTMLButtonElement>('download-csv-btn');

  head.innerHTML = '';
  body.innerHTML = '';

  if (result.headers.length === 0 || result.rows.length === 0) {
    table.hidden = true;
    copyBtn.disabled = true;
    csvBtn.disabled = true;
    return;
  }

  const headerRow = document.createElement('tr');
  for (const header of result.headers) {
    const th = document.createElement('th');
    th.textContent = header;
    headerRow.appendChild(th);
  }
  head.appendChild(headerRow);

  for (const row of result.rows) {
    const tr = document.createElement('tr');
    for (const header of result.headers) {
      const td = document.createElement('td');
      const val = row[header];
      td.textContent = val === null || val === undefined ? '' : String(val);
      tr.appendChild(td);
    }
    body.appendChild(tr);
  }

  table.hidden = false;
  copyBtn.disabled = false;
  csvBtn.disabled = false;
}

function populateLocaleSelect(): void {
  const select = getElement<HTMLSelectElement>('locale-select');
  select.innerHTML = '';
  for (const option of getSupportedLocales()) {
    const opt = document.createElement('option');
    opt.value = option.code;
    opt.textContent = option.label;
    select.appendChild(opt);
  }
  select.value = currentLocale;
}

export function initPopup(): void {
  populateLocaleSelect();
  applyTranslations(currentLocale);

  getElement<HTMLSelectElement>('locale-select').addEventListener('change', (event) => {
    const target = event.target as HTMLSelectElement;
    currentLocale = target.value as LocaleCode;
    applyTranslations(currentLocale);
  });

  getElement<HTMLButtonElement>('copy-tsv-btn').addEventListener('click', async () => {
    const tsv = formatTsv(currentResult.headers, currentResult.rows);
    await navigator.clipboard.writeText(tsv);
    getElement('status-text').textContent = t(currentLocale, 'copiedStatus');
  });

  getElement<HTMLButtonElement>('download-csv-btn').addEventListener('click', () => {
    const csv = formatCsv(currentResult.headers, currentResult.rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'extracted-data.csv';
    link.click();
    URL.revokeObjectURL(url);
  });

  getElement<HTMLButtonElement>('extract-btn').addEventListener('click', () => {
    void runExtraction();
  });

  renderPreviewTable(currentResult);
}

function setStatus(text: string): void {
  getElement('status-text').textContent = text;
}

async function readActiveTab(): Promise<{ url: string; content: string }> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url || RESTRICTED_URL.test(tab.url)) {
    throw new Error(t(currentLocale, 'restrictedPageError'));
  }
  const [injection] = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: cleanDomText,
  });
  const content = typeof injection?.result === 'string' ? injection.result : '';
  if (!content.trim()) {
    throw new Error(t(currentLocale, 'noReadableTextError'));
  }
  return { url: tab.url, content };
}

/** Runs the full extract flow: active tab -> DOM cleaner -> background/worker -> preview. */
export async function runExtraction(): Promise<void> {
  const extractBtn = getElement<HTMLButtonElement>('extract-btn');
  const presetValue = getElement<HTMLSelectElement>('preset-select').value;
  extractBtn.disabled = true;
  setStatus(t(currentLocale, 'extractingStatus'));

  try {
    const { url, content } = await readActiveTab();
    const message: ExtractMessage = {
      type: 'EXTRACT',
      url,
      content,
      preset: isPresetKey(presetValue) ? presetValue : 'custom',
    };
    const response = (await chrome.runtime.sendMessage(message)) as ExtractResponse | undefined;
    if (!response) throw new Error('No response from background.');
    if (!response.ok) throw new Error(response.error);

    setExtractionResult(response.result);
    setStatus(
      response.result.rows.length > 0 ? t(currentLocale, 'successStatus') : t(currentLocale, 'emptyState'),
    );
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    setStatus(`${t(currentLocale, 'errorPrefix')} ${reason}`);
  } finally {
    extractBtn.disabled = false;
  }
}

export function setExtractionResult(result: ExtractionResult): void {
  currentResult = result;
  renderPreviewTable(result);
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', initPopup);
}
