import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';

const rootDir = resolve(process.cwd());
const extDir = resolve(rootDir, 'extension');
const outDir = resolve(rootDir, 'dist/extension');

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

await build({
  entryPoints: {
    'background/index': resolve(extDir, 'background/index.ts'),
    'content/dom-cleaner': resolve(extDir, 'content/dom-cleaner.ts'),
    'popup/popup': resolve(extDir, 'popup/popup.ts'),
  },
  outdir: outDir,
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: 'chrome120',
  sourcemap: true,
});

cpSync(resolve(extDir, 'manifest.json'), resolve(outDir, 'manifest.json'));
cpSync(resolve(extDir, 'popup/popup.html'), resolve(outDir, 'popup/popup.html'));
cpSync(resolve(extDir, 'popup/popup.css'), resolve(outDir, 'popup/popup.css'));

const iconsDir = resolve(extDir, 'icons');
if (existsSync(iconsDir)) {
  cpSync(iconsDir, resolve(outDir, 'icons'), { recursive: true });
}

console.log('Extension built to dist/extension');
