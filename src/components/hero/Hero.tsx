import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from 'lucide-react';
import { HERO_FLAVORS, HERO_COUNT, type HeroFlavor, type Piece } from '../../data/heroFlavors';
import { byId } from '../../data/products';
import { BRAND } from '../../data/brand';
import { store, useStore } from '../../lib/store';
import { asset } from '../../lib/assets';
import { TIMING, mod, pad2, useReducedMotion } from '../../lib/motion';
import { journey } from '../../lib/journey';
import { href, navigate } from '../../lib/router';
import { onStageReady, stageRef } from '../three/ProductScene';
import { FlavorTransition, type SlideEls } from './FlavorTransition';
import { Star } from '../ui/Star';

const WORD_FONT = '600 100px "Playfair Display Variable", "Playfair Display", Georgia, serif';

/** Ajusta a palavra monumental de cada sabor: largura útil e altura máxima, por palavra. */
function fitWords(nodes: (HTMLElement | null)[]) {
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return;
  ctx.font = WORD_FONT;
  const w = window.innerWidth, h = window.innerHeight, mobile = w < 760;
  HERO_FLAVORS.forEach((f, i) => {
    const el = nodes[i];
    if (!el) return;
    const m = ctx.measureText(f.word.toLocaleUpperCase('pt-BR'));
    const target = mobile ? w * 0.94 : Math.min(w * 0.9, 1560);
    const maxH = mobile ? h * 0.2 : h * 0.4;
    // Playfair: altura de versal ≈ 0,71 em; a métrica do canvas mede a largura com o mesmo tracking negativo aplicado no CSS
    const size = Math.min((target / (m.width * 0.98)) * 100, maxH / 0.74) * f.wordScale;
    el.style.setProperty('--word-size', `${size.toFixed(1)}px`);
  });
}

function pieceStyle(p: Piece): CSSProperties {
  return {
    '--cx': p.cx, '--cy': p.cy, '--w': p.w,
    '--mcx': p.m?.[0] ?? 0, '--mcy': p.m?.[1] ?? 0, '--mw': p.m?.[2] ?? 0,
    '--rot': `${p.rot ?? 0}deg`, '--blur': `${p.blur ?? 0}px`,
    '--bob': `${4.2 + ((p.cx * 7 + p.cy) % 23) / 10}s`, '--bob-delay': `${-((p.cx + p.cy * 3) % 40) / 10}s`,
  } as CSSProperties;
}

/** prioridade de rede: a cena inicial primeiro, as vizinhas depois, sem bloquear a abertura */
const prio = (eager: boolean) => ({ fetchpriority: eager ? 'high' : 'low' }) as Record<string, string>;

function Pieces({ flavor, layer, eager }: { flavor: HeroFlavor; layer: Piece['layer']; eager: boolean }) {
  return (
    <>
      {flavor.pieces.filter((p) => p.layer === layer).map((p) => (
        <span key={p.file} className={`piece piece--${p.layer} ${p.m === null ? 'piece--desktop' : ''}`} style={pieceStyle(p)}>
          {/* primeiro plano: desfoque pré-calculado no arquivo (sem filter em tempo real) */}
          <img src={asset(p.blur ? p.file.replace('.webp', '-blur.webp') : p.file)} alt="" decoding="async" draggable={false} {...prio(eager)} />
        </span>
      ))}
    </>
  );
}

type SlideRefs = { back: (HTMLDivElement | null)[]; front: (HTMLDivElement | null)[]; word: (HTMLElement | null)[] };

/**
 * Os cinco slides são montados uma vez e nunca re-renderizados pela troca: a coreografia mexe só
 * em classes, variáveis CSS e transforms. Cada slide é uma janela (externo) com o conteúdo (interno).
 */
const Slides = memo(function Slides({ refs, first }: { refs: SlideRefs; first: number }) {
  return (
    <>
      <div className="hero-stage" aria-hidden="true">
        {HERO_FLAVORS.map((f, i) => (
          <div key={f.id} className="hero-slide" ref={(el) => (refs.back[i] = el)} style={flavorVars(f)}>
            <div className="hero-slide__in">
              <div className="hero-bg" />
              <p className="hero-word" ref={(el) => (refs.word[i] = el)}>{f.word}</p>
              <div className="hero-pieces"><Pieces flavor={f} layer="back" eager={i === first} /></div>
              <div className="hero-shadow" />
              <img className="hero-bottle-2d" src={asset(f.bottle.image)} alt="" decoding="async" draggable={false} {...prio(i === first)} />
            </div>
          </div>
        ))}
        <div className="hero-grain" />
      </div>

      <div className="hero-front" aria-hidden="true">
        {HERO_FLAVORS.map((f, i) => (
          <div key={f.id} className="hero-front-slide" ref={(el) => (refs.front[i] = el)}>
            <div className="hero-slide__in">
              <Pieces flavor={f} layer="near" eager={i === first} />
              <Pieces flavor={f} layer="fg" eager={i === first} />
            </div>
          </div>
        ))}
      </div>
    </>
  );
});

/** fora do caminho da animação: deixa o navegador respirar antes de atualizar o resto da página */
const idle = (fn: () => void) => {
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
  if (w.requestIdleCallback) w.requestIdleCallback(fn, { timeout: 400 });
  else window.setTimeout(fn, 120);
};

function flavorVars(f: HeroFlavor): CSSProperties {
  return {
    '--f-bg': f.colors.bg, '--f-light': f.colors.light, '--f-deep': f.colors.deep,
    '--f-word-a': f.colors.word[0], '--f-word-b': f.colors.word[1],
    '--f-ink': f.colors.ink, '--f-ink-soft': f.colors.inkSoft, '--f-accent': f.colors.accent,
    '--bottle-scale': f.bottle.scale, '--bottle-aspect': f.bottle.meta.aspect,
  } as CSSProperties;
}

export function Hero() {
  // sabor exibido: muda no início da varredura; o restante da página segue depois (store.setHero)
  const active = useStore((s) => s.heroShown);
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const refs = useRef<SlideRefs>({ back: [], front: [], word: [] }).current;
  const first = useRef(store.get().heroShown).current;
  const uiRefs = useRef<(HTMLElement | null)[]>([]);
  const trRef = useRef<FlavorTransition | null>(null);
  const [paused, setPaused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [autoKey, setAutoKey] = useState(0);
  const lastInteraction = useRef(0);
  const inView = useRef(true);

  const flavor = HERO_FLAVORS[active];
  const product = byId(flavor.productId)!;

  // transição única
  useLayoutEffect(() => {
    const slides: SlideEls[] = HERO_FLAVORS.map((_, i) => ({ back: refs.back[i]!, front: refs.front[i]! }));
    const tr = new FlavorTransition(slides, () => stageRef.current, store.get().heroShown, reduced);
    tr.onStart = (to) => { setBusy(true); store.previewHero(to); };
    tr.onSettled = (to) => {
      setBusy(false);
      setAutoKey((k) => k + 1);
      // só propaga se nenhuma outra troca começou nesse meio-tempo
      idle(() => { if (trRef.current === tr && tr.current === to && !tr.busy) store.setHero(to, 'ui'); });
    };
    trRef.current = tr;
    const off = onStageReady(() => {
      if (stageRef.current) stageRef.current.setCurrent(tr.current);
      tr.intro(uiRefs.current);
    });
    return () => { off(); tr.dispose(); trRef.current = null; };
  }, [reduced]);

  // palavra monumental: ajusta após as fontes e no resize
  useEffect(() => {
    const run = () => fitWords(refs.word);
    run();
    document.fonts?.ready.then(run);
    let raf = 0;
    const onResize = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(run); };
    window.addEventListener('resize', onResize);
    return () => { window.removeEventListener('resize', onResize); cancelAnimationFrame(raf); };
  }, []);

  const go = useCallback((to: number, dir: number, auto = false) => {
    const tr = trRef.current;
    if (!tr) return;
    if (!auto) lastInteraction.current = performance.now();
    tr.go(mod(to, HERO_COUNT), dir);
  }, []);
  const step = useCallback((dir: 1 | -1) => {
    const tr = trRef.current;
    if (!tr) return;
    go(tr.current + dir, dir);
  }, [go]);
  const jump = (i: number) => {
    const cur = trRef.current?.current ?? active;
    if (i === cur) return;
    go(i, i > cur ? 1 : -1);
  };

  // teclado: setas quando a hero está em vista e o foco não está em campo de texto
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!inView.current || e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target as HTMLElement;
      if (t && (t.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(t.tagName))) return;
      if (store.get().cartOpen || store.get().menuOpen) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step]);

  // visibilidade: pausa autoplay fora da tela
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([en]) => { inView.current = en.intersectionRatio > 0.55; setAutoKey((k) => k + 1); }, { threshold: [0, 0.55, 1] });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // autoplay discreto: 7 s após estabilizar; pausa visível, após interação, fora da tela,
  // com aba oculta, drawer/menu aberto, durante o storytelling e com movimento reduzido
  useEffect(() => {
    if (reduced || paused) return;
    const id = window.setTimeout(function tick() {
      const s = store.get();
      const idle = performance.now() - lastInteraction.current > TIMING.resumeAfterInteraction;
      const ok = inView.current && !document.hidden && !s.cartOpen && !s.menuOpen && !s.searchOpen && !journey.overlayOpen && window.scrollY < window.innerHeight * 0.25 && idle;
      if (ok && !trRef.current?.busy) go((trRef.current?.current ?? 0) + 1, 1, true);
      else setAutoKey((k) => k + 1);
    }, TIMING.autoplay);
    return () => window.clearTimeout(id);
  }, [autoKey, paused, reduced, go]);

  // swipe horizontal sem sequestrar o scroll vertical (touch-action: pan-y no CSS)
  const swipe = useRef<{ x: number; y: number; id: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') return;
    swipe.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) step(dx < 0 ? 1 : -1);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    stageRef.current?.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
  };
  const onClick = (e: React.MouseEvent) => {
    // clicar na própria garrafa abre o produto
    if ((e.target as HTMLElement).closest('button, a')) return;
    if (stageRef.current?.pick(e.clientX, e.clientY)) navigate(`/produto/${product.slug}`);
  };

  const scrollNext = () => {
    const el = document.getElementById('beneficios');
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY, behavior: reduced ? 'auto' : 'smooth' });
  };

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="hero"
      style={flavorVars(flavor)}
      data-flavor={flavor.id}
      aria-roledescription="carrossel"
      aria-label="Sabores em destaque"
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (swipe.current = null)}
      onPointerMove={onPointerMove}
      onClick={onClick}
    >
      <Slides refs={refs} first={first} />

      <div className="hero-ui">
        <p className="hero-signature" ref={(el) => (uiRefs.current[0] = el)}>
          <span>Mitto Brasil</span>
          <Star size={9} className="hero-signature__star" />
          <span>Desde {BRAND.since}</span>
        </p>

        <div className="hero-info" ref={(el) => (uiRefs.current[1] = el)} aria-live="polite">
          <div className="hero-info__inner" key={flavor.id}>
            <h1 className="hero-title">
              <span className="sr-only">Mitto Brasil — </span>
              {product.name}
            </h1>
            <p className="hero-note">
              {flavor.note} <span className="hero-volume">Garrafa de {flavor.bottle.volume}</span>
            </p>
            <a className="btn btn--hero" href={href(`/produto/${product.slug}`)}>
              Conheça o sabor <ArrowUpRight size={18} strokeWidth={1.7} aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="hero-controls" ref={(el) => (uiRefs.current[2] = el)}>
          <div className="hero-counter" aria-hidden="true">
            <span className="hero-counter__now">{pad2(active + 1)}</span>
            <span className="hero-counter__line">
              <span key={`${autoKey}-${active}`} className={`hero-counter__fill ${!paused && !reduced && !busy ? 'is-running' : ''}`} />
            </span>
            <span className="hero-counter__all">{pad2(HERO_COUNT)}</span>
          </div>

          <nav className="hero-tabs" aria-label="Escolha o sabor">
            {HERO_FLAVORS.map((f, i) => (
              <button key={f.id} type="button" className={`hero-tab ${i === active ? 'is-active' : ''}`} aria-current={i === active ? 'true' : undefined} onClick={() => jump(i)}>
                {f.word}
              </button>
            ))}
          </nav>

          <div className="hero-arrows">
            {!reduced && (
              <button type="button" className="round-btn round-btn--ghost" onClick={() => { setPaused((p) => !p); lastInteraction.current = 0; }} aria-label={paused ? 'Retomar troca automática de sabores' : 'Pausar troca automática de sabores'} aria-pressed={paused}>
                {paused ? <Play size={16} strokeWidth={1.8} aria-hidden="true" /> : <Pause size={16} strokeWidth={1.8} aria-hidden="true" />}
              </button>
            )}
            <button type="button" className="round-btn" onClick={() => step(-1)} aria-label={`Sabor anterior: ${HERO_FLAVORS[mod(active - 1, HERO_COUNT)].word}`}>
              <ArrowLeft size={18} strokeWidth={1.7} aria-hidden="true" />
            </button>
            <button type="button" className="round-btn" onClick={() => step(1)} aria-label={`Próximo sabor: ${HERO_FLAVORS[mod(active + 1, HERO_COUNT)].word}`}>
              <ArrowRight size={18} strokeWidth={1.7} aria-hidden="true" />
            </button>
          </div>
        </div>

        <button type="button" className="hero-scroll" onClick={scrollNext} ref={(el) => (uiRefs.current[3] = el)}>
          <span>Role para descobrir</span>
          <ArrowDown size={15} strokeWidth={1.6} aria-hidden="true" />
        </button>
      </div>
      <p className="sr-only" aria-live="polite">Sabor {active + 1} de {HERO_COUNT}: {flavor.word}</p>
    </section>
  );
}
