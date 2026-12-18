import { build } from 'vite';
import { rm } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { outputDir, writeManifest } from './build.mjs';

process.env.PT_DEV = '1';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const configFile = resolve(root, 'vite.config.ts');
const target = process.argv[2] ?? 'chrome';
const dist = outputDir(target);
await rm(dist, { recursive: true, force: true });
await writeManifest(target);
await Promise.all(['content', 'background'].map((mode) => build({
  root, configFile, mode,
  build: { outDir: dist, emptyOutDir: false, target: target === 'firefox' ? 'firefox142' : 'chrome120', watch: {} },
  logLevel: 'info',
})));
console.log(`In ascolto. Carica dist/${target}/ nel browser e ricarica l'estensione dopo ogni modifica.`);
