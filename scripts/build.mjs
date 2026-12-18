import { build } from 'vite';
import { cp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const configFile = resolve(root, 'vite.config.ts');
const targets = ['chrome', 'firefox'];

export function outputDir(target) {
  if (!targets.includes(target)) throw new Error(`Browser non supportato: ${target}`);
  return resolve(root, 'dist', target);
}

export async function writeManifest(target) {
  const dist = outputDir(target);
  const brand = JSON.parse(await readFile(resolve(root, 'src/brand.json'), 'utf8'));
  const manifest = JSON.parse(await readFile(resolve(root, 'config/manifest.json'), 'utf8'));
  manifest.name = brand.name;
  manifest.short_name = brand.shortName;
  manifest.action.default_title = `${brand.name} — attiva la toolbar su questa scheda`;
  if (target === 'firefox') {
    delete manifest.minimum_chrome_version;
    manifest.background = { scripts: ['background.js'] };
    manifest.browser_specific_settings = {
      gecko: { id: 'pixel-toolkit@rulerdesign', strict_min_version: '142.0', data_collection_permissions: { required: ['none'] } },
    };
  } else {
    manifest.background = { service_worker: 'background.js', type: 'module' };
  }
  await mkdir(dist, { recursive: true });
  await writeFile(resolve(dist, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  await cp(resolve(root, 'public/icons'), resolve(dist, 'icons'), { recursive: true });
  return manifest;
}

export async function verifyDist(target, manifest) {
  const dist = outputDir(target);
  const files = new Set(['content.js', manifest.background?.service_worker, ...(manifest.background?.scripts ?? [])]);
  for (const icon of Object.values(manifest.icons ?? {})) files.add(icon);
  for (const icon of Object.values(manifest.action?.default_icon ?? {})) files.add(icon);
  const missing = [];
  for (const file of files) {
    if (!file) continue;
    try { await stat(resolve(dist, file)); } catch { missing.push(file); }
  }
  if (missing.length) throw new Error(`File mancanti in dist/${target}: ${missing.join(', ')}`);
  console.log(`✔ ${target}: file del manifest presenti`);
}

export async function buildTarget(target) {
  const dist = outputDir(target);
  await rm(dist, { recursive: true, force: true });
  for (const mode of ['content', 'background']) {
    await build({ root, configFile, mode, build: { outDir: dist, emptyOutDir: false, target: target === 'firefox' ? 'firefox142' : 'chrome120' }, logLevel: 'warn' });
  }
  const manifest = await writeManifest(target);
  await verifyDist(target, manifest);
  console.log(`✔ build completata → dist/${target}/`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const selected = process.argv[2] ? [process.argv[2]] : targets;
  for (const target of selected) await buildTarget(target);
}
