import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const rootDir = resolve(process.cwd());
const extDir = resolve(rootDir, 'extension');

interface ManifestV3 {
  manifest_version: number;
  name: string;
  version: string;
  description?: string;
  permissions?: string[];
  host_permissions?: string[];
  action?: {
    default_title?: string;
    default_popup?: string;
  };
  background?: {
    service_worker?: string;
    type?: string;
  };
  icons?: Record<string, string>;
}

describe('extension/manifest.json', () => {
  const manifestPath = resolve(extDir, 'manifest.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8')) as ManifestV3;

  it('has required MV3 metadata and permissions', () => {
    expect(manifest.manifest_version).toBe(3);
    expect(manifest.name).toBeTruthy();
    expect(manifest.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(manifest.permissions).toEqual(expect.arrayContaining(['activeTab', 'scripting', 'storage']));
    expect(manifest.host_permissions?.length).toBeGreaterThan(0);
  });

  it('configures action.default_popup and background.service_worker', () => {
    expect(manifest.action?.default_popup).toBe('popup/popup.html');
    expect(manifest.background?.service_worker).toBe('background/index.js');
    expect(manifest.background?.type).toBe('module');
  });

  it('declares 16, 48, and 128px icons that exist on disk', () => {
    expect(manifest.icons).toBeDefined();
    for (const size of ['16', '48', '128']) {
      const iconRelPath = manifest.icons?.[size];
      expect(iconRelPath).toBeTruthy();
      if (iconRelPath) {
        expect(existsSync(resolve(extDir, iconRelPath))).toBe(true);
      }
    }
  });

  it('references existing popup HTML and background TS source', () => {
    const defaultPopup = manifest.action?.default_popup;
    expect(defaultPopup).toBeTruthy();
    if (defaultPopup) {
      expect(existsSync(resolve(extDir, defaultPopup))).toBe(true);
    }
    expect(existsSync(resolve(extDir, 'background/index.ts'))).toBe(true);
    expect(existsSync(resolve(extDir, 'content/dom-cleaner.ts'))).toBe(true);
    expect(existsSync(resolve(extDir, 'popup/popup.ts'))).toBe(true);
  });
});
