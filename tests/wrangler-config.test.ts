import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const rootDir = resolve(process.cwd());

describe('Cloudflare Worker deployment config (Slice 8)', () => {
  it('has a valid wrangler.toml targeting worker/index.ts', () => {
    const wranglerPath = resolve(rootDir, 'wrangler.toml');
    expect(existsSync(wranglerPath)).toBe(true);

    const content = readFileSync(wranglerPath, 'utf-8');
    expect(content).toMatch(/^name\s*=\s*"[^"]+"/m);
    expect(content).toMatch(/^main\s*=\s*"worker\/index\.ts"/m);
    expect(content).toMatch(/^compatibility_date\s*=\s*"\d{4}-\d{2}-\d{2}"/m);
  });

  it('defines dev:worker and deploy:worker scripts in package.json', () => {
    const pkgPath = resolve(rootDir, 'package.json');
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf-8')) as {
      scripts?: Record<string, string>;
    };

    expect(pkg.scripts?.['dev:worker']).toBe('wrangler dev');
    expect(pkg.scripts?.['deploy:worker']).toBe('wrangler deploy');
  });
});
