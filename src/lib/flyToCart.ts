import gsap from 'gsap';
import { prefersReducedMotion } from './motion';
import { store } from './store';

/**
 * Voo ao carrinho (V2, item 06), portado de PULSE/src/lib/flyToCart.ts.
 *
 *  · O clone é só a garrafa: lê a caixa da garrafa no quadro do packshot (data-box) e recorta a
 *    janela exata, sem o vazio transparente ao redor; vive numa camada fixa sem eventos de ponteiro.
 *  · Arco: x acelera (power2.in), y sobe e depois cai; escala até a altura do ícone, inclinação 3D
 *    moderada, fade curto no fim; o ícone recebe um bump elástico no impacto.
 *  · Estado: o carrinho é registrado UMA vez, antes do voo (commit). O contador fica segurado
 *    (store.hold via commit) e só sobe no impacto (store.release), então número e animação batem.
 *  · Sem voo possível (movimento reduzido, ícone oculto, imagem ausente): commit sem segurar e
 *    bump discreto imediato. Troca de rota cancela todos os voos e solta o contador.
 *  · Cliques repetidos na mesma origem em menos de 320 ms são ignorados (duplo clique acidental).
 */

const DURATION = 0.82;
const STAGGER = 0.07;
let layer: HTMLDivElement | null = null;
const active = new Set<{ tl: gsap.core.Timeline; nodes: HTMLElement[]; held: number }>();
const recent = new Map<string, number>();

function getLayer() {
  if (layer && layer.isConnected) return layer;
  layer = document.createElement('div');
  layer.className = 'fly-layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);
  return layer;
}

function cartEl() {
  const el = document.querySelector<HTMLElement>('[data-cart-target]');
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return r.width && r.bottom > 0 && getComputedStyle(el).visibility !== 'hidden' ? el : null;
}

/** retângulo da garrafa em tela (data-box em frações do quadro) */
function bottleRect(img: HTMLImageElement) {
  const r = img.getBoundingClientRect();
  const [x, y, w, h] = (img.dataset.box ?? '0,0,1,1').split(',').map(Number);
  return { r, box: { left: r.left + x * r.width, top: r.top + y * r.height, width: w * r.width, height: h * r.height } };
}

export function bumpCart() {
  const el = document.querySelector<HTMLElement>('[data-cart-target]');
  if (!el || prefersReducedMotion()) return;
  gsap.fromTo(el, { scale: 0.86 }, { scale: 1, duration: 0.7, ease: 'elastic.out(1, 0.42)', overwrite: true, clearProps: 'transform' });
}

function visibleImg(img: HTMLImageElement | null): img is HTMLImageElement {
  if (!img || !img.complete || !img.naturalWidth) return false;
  const r = img.getBoundingClientRect();
  return r.width > 4 && r.bottom > 0 && r.top < window.innerHeight;
}

/**
 * Registra no carrinho e voa. `commit(hold)` deve gravar o item uma única vez, segurando `hold`
 * caixas no contador. `sources` pode trazer várias garrafas (kit): voam em sequência.
 */
export function addToCart(opts: { key: string; boxes: number; sources: (HTMLImageElement | null)[]; commit: (hold: number) => void }) {
  const now = performance.now();
  const last = recent.get(opts.key) ?? 0;
  if (now - last < 320) return false;
  recent.set(opts.key, now);

  const imgs = opts.sources.filter(visibleImg).slice(0, 12);
  const cart = cartEl();
  if (!imgs.length || !cart || prefersReducedMotion()) {
    opts.commit(0);
    bumpCart();
    return true;
  }
  opts.commit(opts.boxes);

  const to = cart.getBoundingClientRect();
  const tx = to.left + to.width / 2, ty = to.top + to.height / 2;
  const L = getLayer();
  const nodes: HTMLElement[] = [];
  const flight = { tl: gsap.timeline(), nodes, held: opts.boxes };
  active.add(flight);

  imgs.forEach((img, n) => {
    const { r, box } = bottleRect(img);
    const node = document.createElement('div');
    node.className = 'fly-clone';
    Object.assign(node.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
    const inner = document.createElement('img');
    inner.src = img.currentSrc || img.src;
    inner.alt = '';
    Object.assign(inner.style, { width: `${r.width}px`, height: `${r.height}px`, left: `${r.left - box.left}px`, top: `${r.top - box.top}px` });
    node.appendChild(inner);
    L.appendChild(node);
    gsap.set(node, { transformPerspective: 700 });
    nodes.push(node);

    const dx = tx - (box.left + box.width / 2);
    const dy = ty - (box.top + box.height / 2);
    const end = Math.max(0.05, (to.height * 1.1) / box.height);
    const lift = Math.min(220, Math.abs(dy) * 0.28 + 90);
    const d = DURATION, at = n * STAGGER;
    const side = dx >= 0 ? 1 : -1;
    flight.tl
      .to(node, { x: dx, duration: d, ease: 'power2.in' }, at)
      .to(node, { y: -lift, duration: d * 0.4, ease: 'power2.out' }, at)
      .to(node, { y: dy, duration: d * 0.6, ease: 'power3.in' }, at + d * 0.4)
      .to(node, { scale: end, rotate: side * 12, rotateY: side * -24, duration: d, ease: 'power2.inOut' }, at)
      .to(node, { opacity: 0, duration: 0.12, ease: 'none' }, at + d - 0.1)
      .call(() => {
        node.remove();
        // primeiro impacto solta o contador; os demais (kit) só dão o pulso do ícone
        if (n === 0) { store.release(flight.held); flight.held = 0; }
        bumpCart();
      }, undefined, at + d);
  });
  flight.tl.eventCallback('onComplete', () => active.delete(flight));
  return true;
}

/** troca de rota / desmontagem: remove clones e devolve o contador ao valor real */
export function cancelAllFlights() {
  for (const f of active) {
    f.tl.kill();
    f.nodes.forEach((n) => n.remove());
    if (f.held) store.release(f.held);
  }
  active.clear();
}
