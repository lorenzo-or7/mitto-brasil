import { smooth } from '../../lib/motion';

/**
 * Explosão de frutas do ato 03 (V2, item 02) — porte do IngredientStorm do PULSE.
 *
 * Uma função determinística do progresso do storytelling (p ∈ 0..1, quatro atos de 0,25):
 *   02 → 03 (p ≈ 0,47–0,60)  as frutas nascem de dentro da garrafa e explodem para as órbitas;
 *   ato 03                    deriva lenta em órbita (giro + paralaxe por profundidade);
 *   03 → 04 (p ≈ 0,74–0,92)  dissipação: o primeiro plano avança para a câmera, o fundo recua, tudo some.
 * Rolar para trás refaz o mesmo caminho ao contrário. Só transform e opacity por quadro; o tamanho
 * de cada peça é definido no layout (troca de tamanho/sabor), nunca no quadro.
 *
 * Camadas: fundo (atrás do canvas, menor e mais apagado), meio (atrás do canvas, nítido) e frente
 * (acima do canvas, arquivo pré-desfocado = profundidade de campo sem filter em tempo real).
 * Zonas limpas: nada passa sobre o bloco de texto nem sob a navbar (opacidade cai a ~10%).
 */
export type Layer = 'back' | 'mid' | 'front';

export interface Piece {
  k: number; // arquivo 01..06 do sabor
  layer: Layer;
  angle: number;
  radius: number; // em alturas de garrafa
  size: number; // em alturas de garrafa
  rot0: number;
  rotSpeed: number;
  burstRot: number;
  spin: number;
  dist: number;
  delay: number;
  ambient?: [number, number];
}

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** 18 peças no desktop (8 fundo · 6 meio · 4 frente), 10 no celular */
export function buildStorm(seed: number, mobile: boolean): Piece[] {
  const rnd = seeded(seed * 131 + 7);
  const plan: Layer[] = mobile
    ? ['back', 'mid', 'back', 'front', 'mid', 'back', 'mid', 'back', 'front', 'mid']
    : ['back', 'mid', 'back', 'front', 'mid', 'back', 'back', 'mid', 'front', 'back', 'mid', 'back', 'front', 'mid', 'back', 'mid', 'front', 'back'];
  const n = plan.length;
  return plan.map((layer, i) => {
    const base = (i / n) * Math.PI * 2 + (rnd() - 0.5) * 0.5;
    const R = layer === 'back' ? 0.5 + rnd() * 0.22 : layer === 'mid' ? 0.68 + rnd() * 0.26 : 0.92 + rnd() * 0.3;
    const S = layer === 'back' ? 0.15 + rnd() * 0.07 : layer === 'mid' ? 0.21 + rnd() * 0.08 : 0.3 + rnd() * 0.1;
    return {
      k: i % 6,
      layer,
      angle: base,
      radius: R,
      size: S,
      rot0: (rnd() - 0.5) * 60,
      rotSpeed: (rnd() - 0.5) * 120,
      burstRot: (rnd() - 0.5) * 360,
      spin: 0.6 + rnd() * 0.8,
      dist: 0.5 + rnd() * 0.7,
      delay: rnd() * 0.035,
      // duas peças de fundo discretas acompanham o ato 01
      ambient: !mobile && i < 2 ? ([0.78 + rnd() * 0.1, 0.2 + rnd() * 0.5] as [number, number]) : undefined,
    };
  });
}

export interface StormGeo { w: number; h: number; mobile: boolean; cx: number; cy: number; bh: number; nav: number; copy: DOMRect | null }

const easeOut3 = (t: number) => 1 - (1 - t) ** 3;

/** escreve transform/opacity de cada peça; `els[i]` corresponde a `pieces[i]` */
export function placeStorm(pieces: Piece[], els: (HTMLElement | null)[], p: number, g: StormGeo) {
  const vmax = Math.max(g.w, g.h);
  const diss = smooth(0.74, 0.92, p);
  const orbitT = Math.max(0, p - 0.5);
  for (let i = 0; i < pieces.length; i++) {
    const it = pieces[i], el = els[i];
    if (!el) continue;
    const burst = easeOut3(smooth(0.47 + it.delay, 0.6 + it.delay, p));
    const theta = it.angle + orbitT * 0.9 * it.spin * (it.layer === 'back' ? -1 : 1) + diss * 0.5 * it.spin;
    const r = it.radius * g.bh * (0.08 + 0.92 * burst) + diss * it.dist * vmax * (it.layer === 'back' ? 0.25 : 0.55);
    const c = Math.cos(theta), s = Math.sin(theta);
    // desktop: lado do texto (esquerda) comprimido; elipse achatada para caber na altura útil
    const xs = g.mobile ? 0.9 : c < 0 ? 0.62 : 1.18;
    let x = g.cx + c * r * xs;
    let y = g.cy + s * r * (g.mobile ? 0.7 : 0.62) + (it.layer === 'front' ? 1 : it.layer === 'mid' ? 0.5 : 0.25) * (0.62 - p) * g.h * 0.18;
    const depthScale = it.layer === 'back' ? 0.78 : 1;
    let scale = (0.32 + 0.68 * burst) * depthScale * (1 + diss * (it.layer === 'front' ? 0.9 : it.layer === 'back' ? -0.35 : 0.2));
    let rot = it.rot0 + burst * it.burstRot * 0.35 + p * it.rotSpeed + diss * it.burstRot * 0.5;
    const base = it.layer === 'back' ? 0.62 : it.layer === 'mid' ? 0.95 : 1;
    let op = base * smooth(0.47 + it.delay, 0.52 + it.delay, p) * (1 - smooth(0.8, 0.95, p));

    if (it.ambient && p < 0.47) {
      // ato 01: fruta solitária ao fundo, longe do texto; some antes da explosão
      const a = 0.5 * (1 - smooth(0.2, 0.32, p));
      if (a > op) {
        x = it.ambient[0] * g.w; y = it.ambient[1] * g.h - p * g.h * 0.12;
        scale = 0.9; rot = it.rot0 + p * 40; op = a;
      }
    }
    // zonas limpas: texto e navbar
    const half = it.size * g.bh * scale * 0.5;
    if (g.copy && x + half > g.copy.left - 24 && x - half < g.copy.right + 24 && y + half > g.copy.top - 24 && y - half < g.copy.bottom + 24) op *= 0.1;
    if (y - half < g.nav) op *= 0.25;
    el.style.opacity = op < 0.004 ? '0' : op.toFixed(3);
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${rot.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
  }
}

/** tamanho em px de cada peça (layout, fora do quadro) */
export function sizeStorm(pieces: Piece[], els: (HTMLElement | null)[], bh: number) {
  pieces.forEach((it, i) => { const el = els[i]; if (el) el.style.width = `${Math.round(it.size * bh)}px`; });
}
