/**
 * FlavorTransition — coreografia de troca de sabor, portada de js/core/transition.js (Monster)
 * para TypeScript + palco único do PULSE. Uma timeline GSAP, um relógio t:
 *   · 970 ms de varredura com a curva de cobertura medida (recorte do slide que sai);
 *   · slide que sai deriva −dir · c · 0,14 · largura;
 *   · slide que entra assenta a partir de t = 0,5 com easeOutQuad em 0,42 e fatores por camada;
 *   · 3D: giro frontal parcial de saída, chegada girada pelo lado de entrada, assentamento de escala,
 *     luz acompanhando e reflexo atravessando o vidro quando a garrafa assenta.
 * Nunca há timelines concorrentes: durante a troca, a última intenção do usuário fica guardada
 * e é executada ao final.
 *
 * V2 · desempenho: o recorte da varredura não usa mais clip-path (que repinta dois slides de tela
 * cheia a cada quadro). Cada slide é uma janela: o contêiner externo translada e o interno
 * contra-translada, então a máscara é só transform composto na GPU, sem repintura.
 */
import gsap from 'gsap';
import { clamp01, cubicBezier, easeOutQuad, makeCover } from '../../lib/motion';
import { CHOREO, type ProductStage } from '../three/ProductStage';

export const MOTION = {
  duration: 970,
  coverT: [0, 0.031, 0.134, 0.206, 0.278, 0.34, 0.412, 0.485, 0.546, 0.583, 0.62, 0.69, 0.79, 0.85, 0.93, 1],
  coverC: [0, 0.006, 0.012, 0.023, 0.047, 0.07, 0.105, 0.158, 0.246, 0.55, 0.825, 0.9, 0.94, 0.956, 0.975, 1],
  drift: 0.14,
  arriveStart: 0.5,
  arriveSpan: 0.42,
  factors: { word: 0.4, shadow: 0.3, bottle: 0.15, fruit: 0.55, near: 0.62, foreground: 0.75 },
  intro: { duration: 900, ease: [0.22, 0.8, 0.3, 1] as const, uiDuration: 900, uiDelays: [250, 330, 410, 490, 570] },
} as const;

type Layer = keyof typeof MOTION.factors;
const BACK_LAYERS: Layer[] = ['word', 'shadow', 'bottle', 'fruit'];
const FRONT_LAYERS: Layer[] = ['near', 'foreground'];
const rad = (d: number) => (d * Math.PI) / 180;

export interface SlideEls {
  back: HTMLElement;
  front: HTMLElement;
}

export class FlavorTransition {
  private cover = makeCover(MOTION.coverT, MOTION.coverC);
  private tl: gsap.core.Timeline | null = null;
  private wiping = false;
  private pending: { to: number; dir: number } | null = null;
  current: number;
  reduce: boolean;
  onStart?: (to: number) => void;
  onSettled?: (to: number) => void;

  constructor(private slides: SlideEls[], private stage: () => ProductStage | null, first: number, reduce: boolean) {
    this.current = first;
    this.reduce = reduce;
    this.show(first);
  }

  get busy() { return this.wiping; }

  private width() { return this.slides[0]?.back.offsetWidth || window.innerWidth; }

  private offset(i: number, layer: Layer, px: number) {
    const el = BACK_LAYERS.includes(layer) ? this.slides[i].back : this.slides[i].front;
    el.style.setProperty(`--o-${layer}`, `${px.toFixed(2)}px`);
  }

  /** janela por transform: externo desloca `off` px, interno volta `-off` px (conteúdo parado) */
  private mask(i: number, off: number | null) {
    for (const el of [this.slides[i].back, this.slides[i].front]) {
      const inner = el.firstElementChild as HTMLElement | null;
      if (off === null) {
        el.style.transform = '';
        if (inner) inner.style.transform = '';
        el.classList.remove('is-wiping');
      } else {
        el.style.transform = `translate3d(${off.toFixed(2)}px,0,0)`;
        if (inner) inner.style.transform = `translate3d(${(-off).toFixed(2)}px,0,0)`;
      }
    }
  }

  private visible(i: number, on: boolean) {
    for (const el of [this.slides[i].back, this.slides[i].front]) {
      el.classList.toggle('is-on', on);
      if (!on) for (const l of [...BACK_LAYERS, ...FRONT_LAYERS]) el.style.removeProperty(`--o-${l}`);
    }
    if (!on) this.mask(i, null);
  }

  private show(i: number) {
    this.slides.forEach((_, k) => this.visible(k, k === i));
  }

  /** Conclui na hora qualquer timeline pendente (a garrafa ainda assentando, por exemplo). */
  settle() {
    if (this.tl) { const tl = this.tl; this.tl = null; tl.progress(1); tl.kill(); }
  }

  go(to: number, dir: number): boolean {
    if (to === this.current && !this.wiping) return false;
    if (this.wiping) { this.pending = { to, dir }; return false; }
    this.settle();
    const from = this.current;
    const S = this.stage();
    this.onStart?.(to);

    if (this.reduce) {
      this.show(to);
      this.current = to;
      S?.setCurrent(to);
      this.onSettled?.(to);
      return true;
    }

    const W = this.width(), F = MOTION.factors;
    this.wiping = true;
    this.visible(to, true);
    for (const el of [this.slides[from].back, this.slides[from].front, this.slides[to].back, this.slides[to].front]) el.classList.add('is-wiping');
    for (const l of [...BACK_LAYERS, ...FRONT_LAYERS]) this.offset(to, l, dir * F[l] * W);
    this.clipPair(from, to, dir, 0);
    if (S) {
      S.beginWipe(from, to, dir);
      S.rigMotion(to).par = dir * F.bottle * W;
    }

    const P = { t: 0 };
    const tl = gsap.timeline({ onComplete: () => { if (this.tl === tl) this.tl = null; } });
    tl.to(P, {
      t: 1, duration: MOTION.duration / 1000, ease: 'none',
      onUpdate: () => this.frame(from, to, dir, P.t, W),
      onComplete: () => this.finish(from, to),
    }, 0);
    if (S) this.choreograph(tl, S, from, to, dir);
    this.tl = tl;
    return true;
  }

  private clipPair(from: number, to: number, dir: number, c: number) {
    const W = this.width();
    // dir > 0: o que sai fica à esquerda [0, (1−c)W]; o que entra ocupa [(1−c)W, W]
    if (dir > 0) { this.mask(from, -c * W); this.mask(to, (1 - c) * W); }
    else { this.mask(from, c * W); this.mask(to, -(1 - c) * W); }
  }

  private frame(from: number, to: number, dir: number, t: number, W: number) {
    const F = MOTION.factors, S = this.stage();
    const c = this.cover(t);
    this.clipPair(from, to, dir, c);
    const ax = -dir * c * MOTION.drift * W;
    const k = easeOutQuad(clamp01((t - MOTION.arriveStart) / MOTION.arriveSpan));
    for (const l of [...BACK_LAYERS, ...FRONT_LAYERS]) {
      this.offset(from, l, ax);
      this.offset(to, l, k >= 1 ? 0 : dir * (1 - k) * F[l] * W);
    }
    if (S) {
      S.setWipe(c);
      S.rigMotion(from).par = ax;
      S.rigMotion(to).par = dir * (1 - k) * F.bottle * W;
    }
  }

  /** world.choreograph do Monster, com ângulos reduzidos para o rótulo documentado. */
  private choreograph(tl: gsap.core.Timeline, S: ProductStage, from: number, to: number, dir: number) {
    const A = S.rigMotion(from), B = S.rigMotion(to), C = CHOREO;
    const u = S.heroBottleH() / 630;
    tl.to(A, { yaw: dir * rad(2.5), duration: 0.14, ease: 'sine.out' }, 0);
    tl.to(A, { yaw: -dir * rad(C.exitTurn), duration: C.exitDuration, ease: 'power2.inOut' }, 0.12);
    tl.to(A, { shift: -dir * C.exitShift * u, lean: -dir * rad(2), duration: C.exitDuration + 0.1, ease: 'power2.in' }, 0.06);
    tl.to(B, { yaw: 0, duration: C.enterDuration, ease: 'power3.out' }, C.enterDelay);
    tl.to(B, { lean: 0, duration: C.enterDuration * 1.1, ease: 'power2.out' }, C.enterDelay + 0.1);
    tl.to(B, { scale: 1, duration: C.enterDuration * 0.9, ease: 'power2.out' }, C.enterDelay + 0.22);
    // reflexo de estúdio atravessando o vidro no assentamento, no sentido da navegação
    tl.fromTo(B, { sweep: -dir * 1.15, sweepAmt: 0 }, { sweep: dir * 1.15, duration: C.sweepDuration, ease: 'power1.inOut' }, C.sweepDelay);
    tl.to(B, { sweepAmt: 0.55, duration: C.sweepDuration * 0.35, ease: 'sine.out' }, C.sweepDelay);
    tl.to(B, { sweepAmt: 0, duration: C.sweepDuration * 0.45, ease: 'sine.in' }, C.sweepDelay + C.sweepDuration * 0.55);
  }

  private finish(from: number, to: number) {
    this.wiping = false;
    this.visible(from, false);
    this.mask(to, null);
    for (const l of [...BACK_LAYERS, ...FRONT_LAYERS]) this.offset(to, l, 0);
    this.current = to;
    this.stage()?.endWipe(to);
    this.onSettled?.(to);
    const next = this.pending;
    this.pending = null;
    if (next && next.to !== to) requestAnimationFrame(() => this.go(next.to, next.dir));
  }

  /** Abertura: camadas entram pela direita, garrafa gira até a frente, interface escalonada. */
  intro(uiNodes: (HTMLElement | null)[]) {
    if (this.reduce) return;
    const i = this.current, W = this.width(), F = MOTION.factors, I = MOTION.intro;
    const ease = cubicBezier(...I.ease);
    const S = this.stage();
    const P = { k: 0 };
    const apply = () => {
      const e = ease(P.k);
      for (const l of [...BACK_LAYERS, ...FRONT_LAYERS]) this.offset(i, l, (1 - e) * F[l] * W * 0.6);
      if (S) S.rigMotion(i).par = (1 - e) * F.bottle * W * 0.6;
    };
    apply();
    const tl = gsap.timeline({ onComplete: () => { if (this.tl === tl) this.tl = null; } });
    tl.to(P, { k: 1, duration: I.duration / 1000, ease: 'none', onUpdate: apply }, 0);
    if (S) {
      const m = S.rigMotion(i);
      m.yaw = rad(CHOREO.enterTurn); m.scale = 1.04; m.lean = rad(2.5);
      tl.to(m, { yaw: 0, duration: 1.6, ease: 'power3.out' }, 0.05);
      tl.to(m, { scale: 1, lean: 0, duration: 1.4, ease: 'power2.out' }, 0.2);
      tl.fromTo(m, { sweep: -1.15, sweepAmt: 0 }, { sweep: 1.15, duration: 1.2, ease: 'power1.inOut' }, 0.7);
      tl.to(m, { sweepAmt: 0.5, duration: 0.4 }, 0.7);
      tl.to(m, { sweepAmt: 0, duration: 0.5 }, 1.35);
    }
    uiNodes.forEach((node, n) => {
      if (!node) return;
      tl.fromTo(node, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: I.uiDuration / 1000, ease, clearProps: 'opacity,transform' }, I.uiDelays[Math.min(n, I.uiDelays.length - 1)] / 1000);
    });
    this.tl = tl;
  }

  dispose() {
    this.settle();
    this.pending = null;
  }
}
