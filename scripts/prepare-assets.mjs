/**
 * prepare-assets.mjs — derivados de runtime da Mitto a partir de ../assets (originais preservados).
 *
 * Uso: npm run assets   (requer sharp; lê ../assets, escreve public/assets e src/data/assetMeta.json)
 *
 *  1. Marca: logo recortada (versão clara original + versão azul derivada por recoloração, mesma
 *     geometria), monograma para favicon.
 *  2. Packshots originais da loja: margem uniforme e tamanho comum (fonte de verdade do catálogo).
 *  3. Garrafas aprimoradas (hero): recorte, gargalo de vidro convertido em transparência real
 *     (a foto foi feita sobre fundo claro), perfil medido da silhueta e rótulo frontal desenrolado
 *     em textura cilíndrica (método de tools/label.js do Monster, adaptado a vidro). O verso não
 *     existe e não é inventado: fora de ±THETA_MAX a textura recebe a cor da própria linha.
 *  4. Pranchas de frutas: seis grupos separados por componentes conexos do alfa (não por grade
 *     fixa), halo branco removido por desmultiplicação, ruído isolado descartado.
 *  5. Campanhas em dois tamanhos.
 */
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.resolve(ROOT, '../assets');
const OUT = path.join(ROOT, 'public/assets');
const META = path.join(ROOT, 'src/data/assetMeta.json');
const HERO = ['laranja', 'uva', 'manga', 'maracuja', 'tangerina'];
const ORIGINAL_OF = {
  laranja: 'suco-de-laranja-mitto300ml-caixa-12-und.avif',
  uva: 'suco-natural-de-uva.avif',
  manga: 'suco-natural-de-manga.webp',
  maracuja: 'suco-natural-de-maracuja.avif',
  tangerina: 'suco-natural-de-tangerina.avif',
};
const mk = (d) => fs.mkdirSync(path.join(OUT, d), { recursive: true });
const meta = { generated: new Date().toISOString().slice(0, 10), brand: {}, products: {}, bottles: {}, fruits: {}, campaigns: {} };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const median = (arr) => { const a = arr.slice().sort((x, y) => x - y); return a.length ? a[a.length >> 1] : 0; };

/* ------------------------------------------------------------------ marca */
async function brand() {
  mk('brand');
  const logo = sharp(path.join(SRC, 'marca/logo-mitto.webp')).ensureAlpha().trim({ threshold: 1 });
  const { data, info } = await logo.raw().toBuffer({ resolveWithObject: true });
  await sharp(data, { raw: info }).webp({ quality: 92, alphaQuality: 100 }).toFile(path.join(OUT, 'brand/logo-light.webp'));
  // versão para fundos claros: o branco do logotipo vira azul profundo; o dourado é preservado
  const navy = [0x1b, 0x1a, 0x38];
  const d2 = Buffer.from(data);
  for (let i = 0; i < d2.length; i += 4) {
    const r = d2[i], g = d2[i + 1], b = d2[i + 2];
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    if (sat < 40 && r > 150) { d2[i] = navy[0]; d2[i + 1] = navy[1]; d2[i + 2] = navy[2]; }
  }
  await sharp(d2, { raw: info }).webp({ quality: 92, alphaQuality: 100 }).toFile(path.join(OUT, 'brand/logo-dark.webp'));
  meta.brand.logo = { width: info.width, height: info.height };
  const mono = path.join(SRC, 'marca/monograma-mitto.webp');
  await sharp(mono).resize(64, 64).png().toFile(path.join(OUT, 'brand/favicon-64.png'));
  await sharp(mono).resize(180, 180).png().toFile(path.join(OUT, 'brand/apple-touch-icon.png'));
  await sharp(mono).webp({ quality: 92 }).toFile(path.join(OUT, 'brand/monograma.webp'));
  // Open Graph: campanha laranja recortada 1200×630
  await sharp(path.join(SRC, 'campanhas/laranja.webp')).resize(1200, 630, { fit: 'cover', position: 'centre' }).jpeg({ quality: 84 }).toFile(path.join(OUT, 'brand/og-mitto.jpg'));
}

/* --------------------------------------------------------------- produtos */
async function products() {
  mk('products');
  const dir = path.join(SRC, 'produtos-originais');
  for (const f of fs.readdirSync(dir)) {
    const slug = f.replace(/\.(avif|webp|jpe?g)$/i, '');
    const src = sharp(path.join(dir, f));
    const m = await src.metadata();
    const hasAlpha = !!m.hasAlpha;
    // recorta a margem branca (ou transparente) e recompõe em quadro 4:5 com o produto a 90% da altura
    const trimmed = await sharp(path.join(dir, f)).ensureAlpha()
      .trim(hasAlpha ? { threshold: 1 } : { background: '#ffffff', threshold: 14 })
      .toBuffer({ resolveWithObject: true });
    const tw = trimmed.info.width, th = trimmed.info.height;
    const W = 800, H = 1000;
    const k = Math.min((H * 0.9) / th, (W * 0.86) / tw);
    const rw = Math.round(tw * k), rh = Math.round(th * k);
    const body = await sharp(trimmed.data).resize(rw, rh).toBuffer();
    const bg = hasAlpha ? { r: 255, g: 255, b: 255, alpha: 0 } : { r: 255, g: 255, b: 255, alpha: 1 };
    const canvas = sharp({ create: { width: W, height: H, channels: 4, background: bg } })
      .composite([{ input: body, left: Math.round((W - rw) / 2), top: Math.round((H - rh) / 2 + H * 0.01) }]);
    const full = await canvas.webp({ quality: 88, alphaQuality: 100 }).toBuffer();
    fs.writeFileSync(path.join(OUT, `products/${slug}.webp`), full);
    await sharp(full).resize(420).webp({ quality: 84 }).toFile(path.join(OUT, `products/${slug}-sm.webp`));
    meta.products[slug] = { src: `produtos-originais/${f}`, width: W, height: H, transparent: hasAlpha, sourceSize: [m.width, m.height] };
  }
}

/* ------------------------------------------------- garrafas: perfil + rótulo */
const THETA_MAX = (70 * Math.PI) / 180;
const BLEND = (16 * Math.PI) / 180;
const DELIGHT = 0.55;

async function bottle(name) {
  mk('hero');
  const { data, info } = await sharp(path.join(SRC, `garrafas-aprimoradas/${name}.webp`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  const at = (x, y) => (y * W + x) * 4;
  const left = new Int32Array(H).fill(-1), right = new Int32Array(H).fill(-1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (data[at(x, y) + 3] > 128) { if (left[y] < 0) left[y] = x; right[y] = x; }
  const rows = [...Array(H).keys()].filter((y) => left[y] >= 0 && right[y] - left[y] > 20);
  const yTop = rows[0], yBot = rows[rows.length - 1], HS = yBot - yTop;
  const cx = median(rows.filter((y) => y > yTop + HS * 0.3 && y < yTop + HS * 0.85).map((y) => (left[y] + right[y]) / 2));
  const hw = (y) => { const yy = clamp(Math.round(y), yTop, yBot); return left[yy] < 0 ? 0 : (right[yy] - left[yy] + 1) / 2; };

  // classificação das linhas: tampa / vidro vazio / líquido / rótulo (amostra lateral do corpo)
  const navyAt = (i) => { const r = data[i], g = data[i + 1], b = data[i + 2]; return b > r + 12 && b > g + 8 && r + g + b < 360; };
  const satAt = (i) => Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]);
  const rowStat = (y) => {
    const l = left[y], w = right[y] - left[y];
    let navy = 0, sat = 0, n = 0;
    for (let x = Math.round(l + w * 0.1); x < l + w * 0.32; x++) { const i = at(x, y); if (navyAt(i)) navy++; sat += satAt(i); n++; }
    return { navy: navy / n, sat: sat / n };
  };
  // tampa: mais larga que o gargalo; termina quando a silhueta estreita
  const capW = Math.max(...rows.filter((y) => y < yTop + HS * 0.06).map(hw));
  let capEnd = yTop;
  while (capEnd < yTop + HS * 0.1 && hw(capEnd) < capW * 0.94) capEnd++;
  while (capEnd < yTop + HS * 0.2 && hw(capEnd) > capW * 0.94) capEnd++;
  // vidro do gargalo: pouca saturação; termina na linha do líquido
  const liquidRow = (y) => { const l = left[y], w = right[y] - left[y]; let s = 0, L = 0, n = 0; for (let x = Math.round(l + w * 0.25); x < l + w * 0.75; x++) { const i = at(x, y); s += satAt(i); L += (data[i] + data[i + 1] + data[i + 2]) / 3; n++; } s /= n; L /= n; return s > 60 || L < 85; };
  let fill = capEnd + 4;
  while (fill < yTop + HS * 0.4) { let ok = true; for (let k = 0; k < 8; k++) if (!liquidRow(fill + k)) { ok = false; break; } if (ok) break; fill++; }
  function luminanceRow(y) { const l = left[y], w = right[y] - left[y]; let s = 0, n = 0; for (let x = Math.round(l + w * 0.35); x < l + w * 0.65; x++) { const i = at(x, y); s += (data[i] + data[i + 1] + data[i + 2]) / 3; n++; } return s / n; }
  let labTop = fill + 10; while (labTop < yBot && rowStat(labTop).navy < 0.7) labTop++;
  let labBot = yBot - 10; while (labBot > labTop && rowStat(labBot).navy < 0.7) labBot--;
  // base de vidro: últimas linhas claras/pouco saturadas
  let base = yBot - 2; while (base > yBot - 60 && !liquidRow(base)) base--;

  // gargalo e base: vidro fotografado sobre fundo claro → transparência real (desmultiplica contra o branco)
  const out = Buffer.from(data);
  const glassRow = (y) => (y >= capEnd - 1 && y < fill + 2) || y > base + 1;
  for (let y = yTop; y <= yBot; y++) {
    if (!glassRow(y)) continue;
    for (let x = left[y]; x <= right[y]; x++) {
      const i = at(x, y);
      const a0 = out[i + 3] / 255;
      if (a0 < 0.02) continue;
      const L = (out[i] + out[i + 1] + out[i + 2]) / 3, s = satAt(i);
      if (s > 90) continue; // gotas coloridas / líquido residual permanecem
      const a = clamp((250 - L) / 150, 0, 1) * 0.92 + 0.05;
      for (let c = 0; c < 3; c++) out[i + c] = Math.round(clamp((out[i + c] - (1 - a) * 250) / a, 0, 255));
      out[i + 3] = Math.round(255 * a * a0);
    }
  }
  // 2D (fallback e cards da hero): recortado com margem
  const pad = 8;
  const crop = { left: Math.max(0, Math.round(cx - hw((yTop + yBot) / 2) * 1.1) - pad), top: Math.max(0, yTop - pad) };
  crop.width = Math.min(W - crop.left, Math.round(2 * (cx - crop.left)));
  crop.height = Math.min(H - crop.top, yBot - yTop + pad * 2);
  await sharp(out, { raw: info }).extract(crop).webp({ quality: 90, alphaQuality: 95 }).toFile(path.join(OUT, `hero/${name}-bottle.webp`));
  await sharp(out, { raw: info }).extract(crop).resize({ height: 560 }).webp({ quality: 86, alphaQuality: 90 }).toFile(path.join(OUT, `hero/${name}-bottle-sm.webp`));

  // perfil: raio relativo à altura total (unidade = altura da garrafa)
  const N = 160;
  const profile = [];
  for (let k = 0; k <= N; k++) { const y = yBot - (k / N) * HS; profile.push(+(hw(y) / HS).toFixed(5)); }
  const f = (y) => +((yBot - y) / HS).toFixed(4); // fração da altura a partir da base

  // textura desenrolada: corpo (abaixo da tampa) e tampa
  const unwrap = async (y0, y1, TW, TH, file, kind) => {
    const tex = new Float32Array(TW * TH * 4), valid = new Uint8Array(TW * TH);
    const sample = (x, y) => {
      const x0 = Math.floor(x), y0i = Math.floor(y), fx = x - x0, fy = y - y0i, o = [0, 0, 0, 0];
      for (const [dx, dy, w] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) {
        const i = at(clamp(x0 + dx, 0, W - 1), clamp(y0i + dy, 0, H - 1));
        for (let c = 0; c < 4; c++) o[c] += out[i + c] * w;
      }
      return o;
    };
    for (let ty = 0; ty < TH; ty++) {
      const y = y0 + ((ty + 0.5) / TH) * (y1 - y0);
      const rr = Math.max(1, hw(y) - 1.5);
      for (let tx = 0; tx < TW; tx++) {
        const th = ((tx + 0.5) / TW) * 2 * Math.PI - Math.PI;
        if (Math.abs(th) > THETA_MAX) continue;
        const s = sample(cx + rr * Math.sin(th), y);
        const i = ty * TW + tx;
        for (let c = 0; c < 4; c++) tex[i * 4 + c] = s[c];
        valid[i] = 1;
      }
    }
    // luz assada: L(θ) ≈ a + b·cosθ + c·cos²θ, medida nas linhas opacas
    const colL = [];
    for (let tx = 0; tx < TW; tx++) {
      let sum = 0, n = 0;
      for (let ty = 0; ty < TH; ty++) { const i = ty * TW + tx; if (!valid[i] || tex[i * 4 + 3] < 240) continue; sum += 0.2126 * tex[i * 4] + 0.7152 * tex[i * 4 + 1] + 0.0722 * tex[i * 4 + 2]; n++; }
      if (n > TH * 0.3) colL.push([((tx + 0.5) / TW) * 2 * Math.PI - Math.PI, sum / n]);
    }
    let gainAt = () => 1;
    if (colL.length > 40) {
      const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], bv = [0, 0, 0];
      for (const [th, L] of colL) { const c = Math.cos(th), bs = [1, c, c * c]; for (let a = 0; a < 3; a++) { bv[a] += bs[a] * L; for (let b = 0; b < 3; b++) M[a][b] += bs[a] * bs[b]; } }
      const sol = solve3(M, bv);
      const Lf = (th) => { const c = Math.cos(th); return Math.max(1, sol[0] + sol[1] * c + sol[2] * c * c); };
      const L0 = Lf(0);
      gainAt = (th) => Math.min(1.5, Math.max(1, Math.pow(L0 / Lf(th), DELIGHT)));
    }
    // cor de preenchimento por linha (faixa lateral conhecida), suavizada na vertical
    const fills = [];
    for (let ty = 0; ty < TH; ty++) {
      const ch = [[], [], [], []];
      for (let tx = 0; tx < TW; tx++) {
        const th = Math.abs(((tx + 0.5) / TW) * 2 * Math.PI - Math.PI), i = ty * TW + tx;
        if (valid[i] && th > (48 * Math.PI) / 180 && th < (66 * Math.PI) / 180) for (let c = 0; c < 4; c++) ch[c].push(tex[i * 4 + c] * (c < 3 ? gainAt(th) : 1));
      }
      fills.push(ch.map(median));
    }
    const sm = fills.map((_, ty) => { const acc = [0, 0, 0, 0]; let n = 0; for (let k = -4; k <= 4; k++) { const r = fills[clamp(ty + k, 0, TH - 1)]; for (let c = 0; c < 4; c++) acc[c] += r[c]; n++; } return acc.map((v) => v / n); });
    const buf = Buffer.alloc(TW * TH * 4);
    for (let ty = 0; ty < TH; ty++) for (let tx = 0; tx < TW; tx++) {
      const thS = ((tx + 0.5) / TW) * 2 * Math.PI - Math.PI, th = Math.abs(thS), i = ty * TW + tx;
      let w = valid[i] ? clamp((th - (THETA_MAX - BLEND)) / BLEND) : 1;
      w = w * w * (3 - 2 * w);
      const g = gainAt(thS);
      for (let c = 0; c < 4; c++) {
        const v = valid[i] ? tex[i * 4 + c] * (c < 3 ? g : 1) : sm[ty][c];
        buf[i * 4 + c] = Math.round(clamp(v * (1 - w) + sm[ty][c] * w, 0, 255));
      }
    }
    await sharp(buf, { raw: { width: TW, height: TH, channels: 4 } }).webp({ quality: 90, alphaQuality: 100, effort: 5 }).toFile(path.join(OUT, `hero/${file}`));
    return sm;
  };
  const bodyFills = await unwrap(capEnd, yBot, 1024, 1024, `${name}-body.webp`, 'body');
  await unwrap(yTop, capEnd + 1, 512, 96, `${name}-cap.webp`, 'cap');
  const liquidFill = bodyFills[Math.round(((fill - capEnd + (labTop - fill) * 0.5) / (yBot - capEnd)) * 1023)];
  const labelRow = bodyFills[Math.round((((labTop + labBot) / 2 - capEnd) / (yBot - capEnd)) * 1023)];
  const hex = (c) => '#' + c.slice(0, 3).map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  meta.bottles[name] = {
    source: `garrafas-aprimoradas/${name}.webp`,
    compareWith: `produtos-originais/${ORIGINAL_OF[name]}`,
    crop: { ...crop, imageW: W, imageH: H },
    aspect: +((2 * hw((yTop + yBot) / 2)) / HS).toFixed(4),
    heightPx: HS,
    // frações da altura medidas a partir da base
    cap: f(capEnd), fill: f(fill), labelTop: f(labTop), labelBottom: f(labBot), base: f(base),
    profile,
    liquid: hex(liquidFill), label: hex(labelRow),
    thetaMaxDeg: 70,
    // centro da garrafa no recorte 2D (fração), para o fallback coincidir com o 3D
    anchor2d: { x: +((cx - crop.left) / crop.width).toFixed(4), yTop: +((yTop - crop.top) / crop.height).toFixed(4), yBot: +((yBot - crop.top) / crop.height).toFixed(4) },
  };
  console.log(name.padEnd(10), 'tampa', meta.bottles[name].cap, 'líquido', meta.bottles[name].fill, 'rótulo', meta.bottles[name].labelTop, meta.bottles[name].labelBottom, 'base', meta.bottles[name].base, 'líquido', meta.bottles[name].liquid, 'rótulo', meta.bottles[name].label);
}

function solve3(m, b) {
  const n = 3, a = m.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i++) {
    let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(a[k][i]) > Math.abs(a[p][i])) p = k;
    [a[i], a[p]] = [a[p], a[i]];
    for (let k = i + 1; k < n; k++) { const t = a[k][i] / a[i][i]; for (let j = i; j <= n; j++) a[k][j] -= t * a[i][j]; }
  }
  const x = [0, 0, 0];
  for (let i = n - 1; i >= 0; i--) { let s = a[i][n]; for (let j = i + 1; j < n; j++) s -= a[i][j] * x[j]; x[i] = s / a[i][i]; }
  return x;
}

/* ---------------------------------------------------------- frutas */
async function fruits(name) {
  mk('fruits');
  const { data, info } = await sharp(path.join(SRC, `pranchas-frutas/${name}.webp`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, S = 4, w = Math.ceil(W / S), h = Math.ceil(H / S);
  // máscara reduzida (alfa significativo) + dilatação para unir folhas e gotas à fruta
  const small = new Uint8Array(w * h);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (data[(y * W + x) * 4 + 3] > 60) small[((y / S) | 0) * w + ((x / S) | 0)] = 1;
  const R = 2, dil = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!small[y * w + x]) continue;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < w && yy < h && dx * dx + dy * dy <= R * R) dil[yy * w + xx] = 1; }
  }
  const lab = new Int32Array(w * h).fill(-1), comps = [];
  for (let i = 0; i < w * h; i++) {
    if (!dil[i] || lab[i] >= 0) continue;
    const id = comps.length, st = [i], c = { id, n: 0, x0: w, y0: h, x1: 0, y1: 0, sx: 0, sy: 0 };
    lab[i] = id;
    while (st.length) {
      const j = st.pop(), x = j % w, y = (j / w) | 0;
      c.n++; c.sx += x; c.sy += y; c.x0 = Math.min(c.x0, x); c.y0 = Math.min(c.y0, y); c.x1 = Math.max(c.x1, x); c.y1 = Math.max(c.y1, y);
      for (const k of [j - 1, j + 1, j - w, j + w]) if (k >= 0 && k < w * h && dil[k] && lab[k] < 0 && Math.abs((k % w) - x) <= 1) { lab[k] = id; st.push(k); }
    }
    comps.push(c);
  }
  // componentes pequenos (gotas soltas, ruído) somem; grandes viram grupos
  const total = comps.reduce((s, c) => s + c.n, 0);
  let groups = comps.filter((c) => c.n > total * 0.025);
  // une o excedente ao grupo mais próximo (alguns grupos têm várias frutas separadas)
  while (groups.length > 6) {
    groups.sort((a, b) => a.n - b.n);
    const g = groups.shift();
    const gx = g.sx / g.n, gy = g.sy / g.n;
    let best = null, bd = Infinity;
    for (const o of groups) { const d = Math.hypot(o.sx / o.n - gx, o.sy / o.n - gy); if (d < bd) { bd = d; best = o; } }
    best.merged = [...(best.merged || []), g.id, ...(g.merged || [])];
    best.n += g.n; best.sx += g.sx; best.sy += g.sy;
    best.x0 = Math.min(best.x0, g.x0); best.y0 = Math.min(best.y0, g.y0); best.x1 = Math.max(best.x1, g.x1); best.y1 = Math.max(best.y1, g.y1);
  }
  // ordem de leitura (linha, coluna)
  groups.sort((a, b) => { const ra = Math.round((a.sy / a.n) / (h / 2.2)), rb = Math.round((b.sy / b.n) / (h / 2.2)); return ra - rb || a.sx / a.n - b.sx / b.n; });
  meta.fruits[name] = [];
  let k = 0;
  for (const g of groups) {
    k++;
    const ids = new Set([g.id, ...(g.merged || [])]);
    const m = 3;
    const x0 = Math.max(0, (g.x0 - m) * S), y0 = Math.max(0, (g.y0 - m) * S), x1 = Math.min(W, (g.x1 + m + 1) * S), y1 = Math.min(H, (g.y1 + m + 1) * S);
    const cw = x1 - x0, ch = y1 - y0, buf = Buffer.alloc(cw * ch * 4);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const X = x + x0, Y = y + y0, i = (Y * W + X) * 4, o = (y * cw + x) * 4;
      const owner = lab[((Y / S) | 0) * w + ((X / S) | 0)];
      let a = data[i + 3] / 255;
      if (!ids.has(owner)) a = 0;
      // halo: borda semitransparente composta sobre branco → desmultiplica e aperta o alfa
      if (a > 0 && a < 0.985) {
        for (let c = 0; c < 3; c++) buf[o + c] = Math.round(clamp((data[i + c] - (1 - a) * 255) / Math.max(a, 0.2), 0, 255));
        const t = clamp((a - 0.18) / 0.74);
        a = t * t * (3 - 2 * t);
      } else for (let c = 0; c < 3; c++) buf[o + c] = data[i + c];
      buf[o + 3] = Math.round(a * 255);
    }
    const file = `${name}-${String(k).padStart(2, '0')}.webp`;
    const img = sharp(buf, { raw: { width: cw, height: ch, channels: 4 } }).trim({ threshold: 1 });
    const res = await img.toBuffer({ resolveWithObject: true });
    const maxSide = 640;
    const sc = Math.min(1, maxSide / Math.max(res.info.width, res.info.height));
    const fw = Math.round(res.info.width * sc), fh = Math.round(res.info.height * sc);
    await sharp(res.data, { raw: res.info }).resize(fw, fh).webp({ quality: 86, alphaQuality: 92 }).toFile(path.join(OUT, `fruits/${file}`));
    meta.fruits[name].push({ file, width: fw, height: fh, sourceBox: [x0, y0, cw, ch], anchor: [0.5, 0.5], parts: ids.size });
  }
  console.log(name.padEnd(10), 'grupos', groups.length, 'de', comps.length, 'componentes');
}

/* ------------------------------------------------------------ campanhas */
async function campaigns() {
  mk('campaigns');
  for (const f of fs.readdirSync(path.join(SRC, 'campanhas'))) {
    const n = f.replace('.webp', '');
    const src = path.join(SRC, 'campanhas', f);
    await sharp(src).resize(1600).webp({ quality: 82 }).toFile(path.join(OUT, `campaigns/${n}.webp`));
    await sharp(src).resize(820).webp({ quality: 80 }).toFile(path.join(OUT, `campaigns/${n}-md.webp`));
    const m = await sharp(src).metadata();
    meta.campaigns[n] = { width: m.width, height: m.height };
  }
}

await brand();
await products();
for (const n of HERO) await bottle(n);
for (const n of HERO) await fruits(n);
await campaigns();
fs.writeFileSync(META, JSON.stringify(meta, null, 1));
console.log('ok →', path.relative(ROOT, META));
