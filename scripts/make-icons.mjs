// Genera le icone PNG dell'estensione (originali) senza dipendenze esterne.
// Disegno: due elementi affacciati (cyan / violetto) e la quota lime che li misura, su fondo antracite.
import { deflateSync } from 'node:zlib';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SIZES = [16, 32, 48, 128];
const SS = 4; // supersampling per lato

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** Distanza con segno da un rettangolo arrotondato (negativa dentro). */
function sdRound(px, py, x0, y0, x1, y1, r) {
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const hx = (x1 - x0) / 2 - r;
  const hy = (y1 - y0) / 2 - r;
  const qx = Math.abs(px - cx) - hx;
  const qy = Math.abs(py - cy) - hy;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

/** Colore (RGBA 0..1) del disegno nel punto (x, y) dello spazio 128×128. */
function shade(x, y) {
  let col = [0, 0, 0, 0];
  const over = (rgb, a) => {
    const oa = a + col[3] * (1 - a);
    if (oa === 0) return;
    col = [
      (rgb[0] * a + col[0] * col[3] * (1 - a)) / oa,
      (rgb[1] * a + col[1] * col[3] * (1 - a)) / oa,
      (rgb[2] * a + col[2] * col[3] * (1 - a)) / oa,
      oa,
    ];
  };
  const diag = (x + y) / 256;

  if (sdRound(x, y, 2, 2, 126, 126, 28) <= 0) {
    over(mix(hex('#1a1f2c'), hex('#090b10'), y / 128), 1);
    // bordo sottile con gradiente cyan → violetto
    if (sdRound(x, y, 2, 2, 126, 126, 28) > -4) over(mix(hex('#22d3ee'), hex('#8b5cf6'), diag), 0.9);
  }
  // elemento A (cyan)
  if (sdRound(x, y, 18, 30, 50, 98, 8) <= 0) over(mix(hex('#22d3ee'), hex('#38bdf8'), (y - 30) / 68), 1);
  // elemento B (violetto)
  if (sdRound(x, y, 78, 30, 110, 98, 8) <= 0) over(mix(hex('#a78bfa'), hex('#7c3aed'), (y - 30) / 68), 1);
  // quota lime tra i due elementi
  const lime = hex('#a3e635');
  if (x >= 50 && x <= 78 && y >= 60 && y <= 68) over(lime, 1);
  if (x >= 51 && x <= 58 && y >= 48 && y <= 80) over(lime, 1);
  if (x >= 70 && x <= 77 && y >= 48 && y <= 80) over(lime, 1);
  return col;
}

function render(size) {
  const buf = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const c = shade(((px + (sx + 0.5) / SS) / size) * 128, ((py + (sy + 0.5) / SS) / size) * 128);
          r += c[0] * c[3];
          g += c[1] * c[3];
          b += c[2] * c[3];
          a += c[3];
        }
      }
      const n = SS * SS;
      const o = (py * size + px) * 4;
      if (a > 0) {
        buf[o] = Math.round(r / a);
        buf[o + 1] = Math.round(g / a);
        buf[o + 2] = Math.round(b / a);
      }
      buf[o + 3] = Math.round((a / n) * 255);
    }
  }
  return buf;
}

const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};

function encodePng(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const outDir = resolve(root, 'public/icons');
await mkdir(outDir, { recursive: true });
for (const size of SIZES) {
  await writeFile(resolve(outDir, `icon-${size}.png`), encodePng(size, render(size)));
  console.log(`icons/icon-${size}.png`);
}
