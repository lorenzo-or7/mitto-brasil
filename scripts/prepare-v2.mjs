/**
 * Assets V2: logos de clientes, assinatura OR7 e frutas pré-desfocadas.
 * Fonte: ../_v2pkg/MITTO_BRASIL_V2/novos-assets e public/assets/fruits.
 * Uso: node scripts/prepare-v2.mjs
 */
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const PKG = path.resolve(ROOT, '../_v2pkg/MITTO_BRASIL_V2/novos-assets');
const PUB = path.resolve(ROOT, 'public/assets');

/* ---------------------------------------------------------------- clientes
 * Nada é redesenhado nem recolorido. Logos sobre branco: o branco externo vira transparência
 * (unmatte sobre branco, bordas preservadas). Logos cujo fundo faz parte da marca (quadrados
 * do Bourbon e do Fasano, círculos do Ráscal e do Varanda's) mantêm esse fundo.
 */
const CLIENTS = [
  { id: 'bourbon', name: 'Bourbon Hotéis & Resorts', mode: 'keep' },
  { id: 'viena', name: 'Viena', mode: 'unmatte' },
  { id: 'rascal', name: 'Ráscal', mode: 'flood' },
  { id: 'hilton', name: 'Hilton Hotels & Resorts', mode: 'unmatte' },
  { id: 'q-maria', name: 'Q Maria', mode: 'unmatte' },
  { id: 'varandas', name: "Varanda's Restaurante Lounge", mode: 'flood' },
  { id: 'graal', name: 'Graal', mode: 'unmatte' },
  { id: 'fasano', name: 'Fasano', mode: 'keep' },
];

async function raw(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}

function unmatteWhite(img) {
  const { data } = img;
  for (let i = 0; i < data.length; i += 4) {
    const a = Math.max(255 - data[i], 255 - data[i + 1], 255 - data[i + 2]) / 255;
    if (a < 0.03) { data[i + 3] = 0; continue; }
    for (let c = 0; c < 3; c++) data[i + c] = Math.round(255 - (255 - data[i + c]) / a);
    data[i + 3] = Math.round(a * 255);
  }
}

/** só o branco conectado à borda vira transparente (o branco interno do logo fica) */
function floodWhite(img) {
  const { data, w, h } = img;
  const seen = new Uint8Array(w * h);
  const white = (k) => data[k * 4] > 232 && data[k * 4 + 1] > 232 && data[k * 4 + 2] > 232;
  const stack = [];
  for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
  while (stack.length) {
    const k = stack.pop();
    if (seen[k] || !white(k)) continue;
    seen[k] = 1;
    data[k * 4 + 3] = 0;
    const x = k % w, y = (k / w) | 0;
    if (x > 0) stack.push(k - 1);
    if (x < w - 1) stack.push(k + 1);
    if (y > 0) stack.push(k - w);
    if (y < h - 1) stack.push(k + w);
  }
  // anel de antisserrilhado: vizinhos do fundo removido recebem alpha pelo quanto são claros
  for (let k = 0; k < w * h; k++) {
    if (seen[k]) continue;
    const x = k % w, y = (k / w) | 0;
    const nb = (x > 0 && seen[k - 1]) || (x < w - 1 && seen[k + 1]) || (y > 0 && seen[k - w]) || (y < h - 1 && seen[k + w]);
    if (!nb) continue;
    const i = k * 4;
    const a = Math.max(255 - data[i], 255 - data[i + 1], 255 - data[i + 2]) / 255;
    if (a < 0.9) {
      const aa = Math.max(0.05, a);
      for (let c = 0; c < 3; c++) data[i + c] = Math.round(255 - (255 - data[i + c]) / aa);
      data[i + 3] = Math.round(aa * 255);
    }
  }
}

fs.mkdirSync(path.join(PUB, 'clients'), { recursive: true });
const clients = [];
for (const c of CLIENTS) {
  const src = path.join(PKG, 'clientes', `${c.id}.webp`);
  const img = await raw(src);
  if (c.mode === 'unmatte') unmatteWhite(img);
  if (c.mode === 'flood') floodWhite(img);
  let s = sharp(img.data, { raw: { width: img.w, height: img.h, channels: 4 } });
  // margens externas: recorta ao conteúdo (exceto marcas cujo quadro é o próprio fundo)
  if (c.mode !== 'keep') s = sharp(await s.png().toBuffer()).trim({ threshold: 1 });
  const buf = await s.png().toBuffer();
  const meta = await sharp(buf).metadata();
  const H = 220; // altura de trabalho; o CSS define a altura óptica final
  const out = await sharp(buf).resize({ height: Math.min(H, meta.height) }).webp({ quality: 90, alphaQuality: 100 }).toBuffer();
  const m2 = await sharp(out).metadata();
  fs.writeFileSync(path.join(PUB, 'clients', `${c.id}.webp`), out);
  clients.push({ id: c.id, name: c.name, src: `assets/clients/${c.id}.webp`, w: m2.width, h: m2.height, shape: c.mode === 'keep' ? 'square' : c.mode === 'flood' ? 'round' : 'mark' });
  console.log('cliente', c.id, `${m2.width}×${m2.height}`, c.mode);
}
fs.writeFileSync(path.resolve(ROOT, 'src/data/clients.json'), JSON.stringify(clients, null, 2));

/* ---------------------------------------------------------------- OR7 */
fs.mkdirSync(path.join(PUB, 'or7'), { recursive: true });
await sharp(path.join(PKG, 'or7', 'marca-dagua-or7.webp')).trim({ threshold: 1 }).resize({ width: 720 })
  .webp({ quality: 92, alphaQuality: 100 }).toFile(path.join(PUB, 'or7', 'marca-dagua-or7.webp'));
const or7 = await sharp(path.join(PUB, 'or7', 'marca-dagua-or7.webp')).metadata();
console.log('or7', `${or7.width}×${or7.height}`);

/* ------------------------------------------------- frutas pré-desfocadas
 * O primeiro plano desfocado era filter: blur() em tempo real sobre imagens grandes em movimento.
 * Agora o desfoque vem no arquivo: zero custo de filtro por quadro.
 */
const FR = path.join(PUB, 'fruits');
for (const f of fs.readdirSync(FR).filter((n) => /^[a-z]+-\d\d\.webp$/.test(n))) {
  await sharp(path.join(FR, f)).blur(9).webp({ quality: 82, alphaQuality: 90 }).toFile(path.join(FR, f.replace('.webp', '-blur.webp')));
}
console.log('frutas desfocadas ok');
