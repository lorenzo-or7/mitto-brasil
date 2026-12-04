/**
 * Packshots uniformes do catálogo (V2, item 04).
 *
 * Fonte: fotos originais da loja (../assets/produtos-originais). Saída: garrafa isolada com canal
 * alpha real, sem o fundo branco e sem os grafismos EXTERNOS (círculos atrás de laranja e manga),
 * em um quadro único 400×625, centralizada, com escala por volume real da embalagem.
 *
 * Método: as garrafas são sólidos de revolução fotografados de frente, então a silhueta é simétrica.
 * O eixo vem da tampa (linhas limpas no topo); a meia-largura de cada linha é medida pela borda do
 * lado sem grafismo (esquerdo) e espelhada. O interior da garrafa fica intacto: nada do rótulo é
 * alterado. Sombra de contato é desenhada pelo CSS, não embutida na imagem.
 *
 * Uso: node scripts/prepare-packshots.mjs
 */
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SRC = path.resolve(ROOT, '../assets/produtos-originais');
const OUT = path.resolve(ROOT, 'public/assets/packshots');
const META = path.resolve(ROOT, 'src/data/packshots.json');
fs.mkdirSync(OUT, { recursive: true });

/** id do produto → arquivo original e volume da embalagem fotografada */
const SOURCES = {
  laranja: ['suco-de-laranja-mitto300ml-caixa-12-und.avif', '300ml'],
  uva: ['suco-natural-de-uva.avif', '1l'],
  manga: ['suco-natural-de-manga.webp', '1l'],
  maracuja: ['suco-natural-de-maracuja.avif', '1l'],
  tangerina: ['suco-natural-de-tangerina.avif', '1l'],
  banana: ['suco-natural-de-banana.avif', '1l'],
  caju: ['suco-natural-de-caju.avif', '1l'],
  maca: ['suco-natural-de-maca.avif', '1l'], // products.ts: a foto documenta a variante de 1 L
  pessego: ['suco-natural-de-pessego.avif', '1l'],
  tomate: ['suco-natural-de-tomate.avif', '1l'],
  'agua-de-coco': ['agua-de-coco-integral.avif', '1l'],
  'soda-detox': ['soda-natural-mitto-detox-300ml-12-und.avif', '300ml'],
  'soda-frutas-vermelhas': ['soda-natural-mitto-frutas-vermelhas-300ml-12-und.avif', '300ml'],
  'soda-tropical': ['soda-natural-mitto-tropical-300ml-caixa-12-und.avif', '300ml'],
  'cha-energia': ['cha-para-ter-energia.jpg', '1l'],
  'juice-protein': ['mitto-juice-protein.jpeg', '300ml'],
};

const FRAME = { w: 400, h: 625 }; // fontes de ~600 px: escala máxima ≈ 1,1× (sem inflar)
/** altura da garrafa no quadro: 1 L ocupa mais altura que 300 ml (proporção física aproximada, sem igualar) */
const HEIGHT = { '1l': 0.9, '300ml': 0.7 };

async function load(file) {
  const { data, info } = await sharp(path.join(SRC, file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}

function cut(img) {
  const { data, w, h } = img;
  const px = (x, y) => (y * w + x) * 4;
  // fundo: média dos cantos; com alpha, o próprio alpha resolve
  const hasAlpha = data[3] < 250;
  const bg = [0, 1, 2].map((c) => (data[c] + data[px(w - 1, 0) + c] + data[px(0, h - 1) + c] + data[px(w - 1, h - 1) + c]) / 4);
  const diff = (x, y) => {
    const i = px(x, y);
    if (hasAlpha) return data[i + 3];
    return Math.max(Math.abs(data[i] - bg[0]), Math.abs(data[i + 1] - bg[1]), Math.abs(data[i + 2] - bg[2]));
  };
  const T = hasAlpha ? 60 : 8;
  const solid = (x, y) => diff(x, y) > T;

  // linhas ocupadas
  let top = -1, bot = -1;
  for (let y = 0; y < h; y++) {
    let any = false;
    for (let x = 0; x < w; x++) if (solid(x, y)) { any = true; break; }
    if (any) { if (top < 0) top = y; bot = y; }
  }
  // borda esquerda e direita por linha
  const L = new Array(h).fill(-1), R = new Array(h).fill(-1);
  for (let y = top; y <= bot; y++) {
    for (let x = 0; x < w; x++) if (solid(x, y)) { L[y] = x; break; }
    for (let x = w - 1; x >= 0; x--) if (solid(x, y)) { R[y] = x; break; }
  }
  // eixo pela tampa: primeiros 5% da altura, onde só existe a garrafa
  const capRows = [];
  for (let y = top + 2; y < top + (bot - top) * 0.05; y++) if (L[y] >= 0) capRows.push((L[y] + R[y]) / 2);
  capRows.sort((a, b) => a - b);
  const cx = capRows[Math.floor(capRows.length / 2)];

  // meia-largura pelo lado esquerdo (limpo); mediana móvel para eliminar ruídos
  const hw0 = L.map((l) => (l < 0 ? 0 : cx - l));
  const med = hw0.map((_, y) => {
    const win = [];
    for (let k = -3; k <= 3; k++) { const v = hw0[y + k]; if (v !== undefined) win.push(v); }
    win.sort((a, b) => a - b);
    return win[Math.floor(win.length / 2)];
  });
  // média móvel sobre a mediana: contorno subpixel, sem degraus; recuo de 0,8 px contra franjas
  const hw = med.map((_, y) => {
    let sum = 0, n = 0;
    for (let k = -2; k <= 2; k++) { const v = med[y + k]; if (v !== undefined && v > 0) { sum += v; n++; } }
    return n ? Math.max(0, sum / n - 0.8) : 0;
  });
  // base: a sombra do chão aparece como linhas largas e fracas abaixo da garrafa → corta onde a
  // meia-largura salta mais de 12% em relação à mediana das linhas logo acima
  let base = bot;
  for (let y = Math.floor(top + (bot - top) * 0.9); y <= bot; y++) {
    const ref = hw[y - 6];
    if (hw[y] > ref * 1.12 || hw[y] < 2) { base = y - 1; break; }
  }

  // máscara simétrica com borda suave (1,2 px)
  const x0 = Math.max(0, Math.floor(cx - Math.max(...hw.slice(top, base + 1)) - 2));
  const x1 = Math.min(w - 1, Math.ceil(cx + Math.max(...hw.slice(top, base + 1)) + 2));
  const cw = x1 - x0 + 1, ch = base - top + 1;
  const out = Buffer.alloc(cw * ch * 4);
  for (let y = top; y <= base; y++) {
    const half = hw[y];
    // linha de vidro claro (gargalo/ombro sem líquido): a maior parte do vão parece o fundo
    let near = 0, span = 0;
    if (!hasAlpha) for (let x = Math.ceil(cx - half); x <= Math.floor(cx + half); x++) { span++; if (diff(x, y) < 26) near++; }
    const glass = span > 4 && near / span > 0.35;
    for (let x = x0; x <= x1; x++) {
      const d = Math.abs(x + 0.5 - cx) - half;
      let a = d <= -0.6 ? 1 : d >= 0.6 ? 0 : 0.5 - d / 1.2;
      const si = px(x, y), oi = ((y - top) * cw + (x - x0)) * 4;
      let r = data[si], g = data[si + 1], b = data[si + 2];
      if (hasAlpha) a = Math.min(a, data[si + 3] / 255);
      else if (glass && a > 0) {
        // unmatte do vidro sobre fundo claro: c = α·f + (1−α)·bg → recupera transparência real
        const ga = Math.min(1, Math.max(0.16, (diff(x, y) - 3) / 70));
        r = Math.max(0, Math.min(255, (r - (1 - ga) * bg[0]) / ga));
        g = Math.max(0, Math.min(255, (g - (1 - ga) * bg[1]) / ga));
        b = Math.max(0, Math.min(255, (b - (1 - ga) * bg[2]) / ga));
        // vidro nunca vira preto chapado: mistura com um tom frio claro
        const k = 0.55; r = r * (1 - k) + 236 * k; g = g * (1 - k) + 238 * k; b = b * (1 - k) + 240 * k;
        a *= ga;
      }
      out[oi] = r; out[oi + 1] = g; out[oi + 2] = b;
      out[oi + 3] = Math.round(a * 255);
    }
  }
  return { buf: out, w: cw, h: ch, cx: cx - x0 };
}

const meta = {};
for (const [id, [file, vol]] of Object.entries(SOURCES)) {
  const img = await load(file);
  const c = cut(img);
  const targetH = Math.round(FRAME.h * HEIGHT[vol]);
  const scale = targetH / c.h;
  const tw = Math.round(c.w * scale);
  const bottle = await sharp(c.buf, { raw: { width: c.w, height: c.h, channels: 4 } })
    .resize(tw, targetH, { kernel: 'lanczos3' })
    .png()
    .toBuffer();
  // base alinhada a 5% do rodapé do quadro: todas as garrafas pousam na mesma linha
  const left = Math.round(FRAME.w / 2 - tw / 2), topY = Math.round(FRAME.h * 0.95 - targetH);
  const framed = sharp({ create: { width: FRAME.w, height: FRAME.h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: bottle, left, top: topY }]);
  const full = await framed.webp({ quality: 88, alphaQuality: 100, effort: 6 }).toBuffer();
  fs.writeFileSync(path.join(OUT, `${id}.webp`), full);
  await sharp(full).resize(220).webp({ quality: 86, alphaQuality: 100 }).toFile(path.join(OUT, `${id}-sm.webp`));
  meta[id] = {
    volume: vol,
    sourcePx: img.h,
    // caixa da garrafa no quadro, em frações (para sombra, voo e caixa do kit)
    box: { x: +(left / FRAME.w).toFixed(4), y: +(topY / FRAME.h).toFixed(4), w: +(tw / FRAME.w).toFixed(4), h: +(targetH / FRAME.h).toFixed(4) },
    upscale: +scale.toFixed(2),
  };
  console.log(id.padEnd(22), vol.padEnd(6), `${c.w}×${c.h} → ${tw}×${targetH}`, `×${scale.toFixed(2)}`);
}
fs.writeFileSync(META, JSON.stringify({ frame: FRAME, items: meta }, null, 2));

/**
 * Detalhe da embalagem (galeria, foto 2): recorte legítimo da garrafa aprimorada em resolução nativa,
 * só para os cinco protagonistas. Nada é reconstruído; os outros produtos ficam com o slot pendente.
 */
const assetMeta = JSON.parse(fs.readFileSync(path.resolve(ROOT, 'src/data/assetMeta.json'), 'utf8'));
for (const id of ['laranja', 'uva', 'manga', 'maracuja', 'tangerina']) {
  const b = assetMeta.bottles[id];
  const { left, top, width, height } = b.crop;
  const labelTopY = top + height * (1 - b.labelTop);
  const labelBottomY = top + height * (1 - b.labelBottom);
  // rótulo inteiro com uma margem de vidro acima e abaixo, nunca cortando o texto impresso
  const w = width, y = Math.max(0, Math.round(labelTopY - 70));
  const h = Math.round(labelBottomY + 40 - y);
  const file = path.resolve(ROOT, '..', 'assets', b.source);
  await sharp(file).extract({ left, top: y, width: w, height: Math.min(h, b.crop.imageH - y) })
    .flatten({ background: '#1B1A38' })
    .webp({ quality: 90 }).toFile(path.join(OUT, `${id}-detalhe.webp`));
  meta[id].detail = { w, h: Math.min(h, b.crop.imageH - y) };
}
fs.writeFileSync(META, JSON.stringify({ frame: FRAME, items: meta }, null, 2));
console.log('detalhes ok');
