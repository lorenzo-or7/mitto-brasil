import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { HERO_FLAVORS } from '../../data/heroFlavors';
import { STORY_ACTS } from '../../data/content';
import { byId } from '../../data/products';
import { useStore } from '../../lib/store';
import { journey } from '../../lib/journey';
import { pad2, smooth, useReducedMotion } from '../../lib/motion';
import { buildStorm, placeStorm, sizeStorm, type StormGeo } from './fruitStorm';
import { asset } from '../../lib/assets';
import { onStageReady } from '../three/ProductScene';

gsap.registerPlugin(ScrollTrigger);

/**
 * Da fruta à garrafa — quatro atos com pin, progresso contínuo e reversível (adaptação do
 * InsideSection/IngredientStorm do PULSE). A garrafa vem do palco persistente; as frutas do sabor
 * ativo orbitam em duas camadas (atrás e à frente do canvas) e se dispersam antes da aterrissagem
 * no catálogo. Com movimento reduzido: seções normais, sem pin, produto visível.
 */

function storyGeometry() {
  const w = window.innerWidth, h = window.innerHeight, mobile = w < 760;
  const bh = mobile ? Math.min(h * 0.44, w * 1.1) : Math.min(h * 0.72, 820);
  return { w, h, mobile, cx: mobile ? w / 2 : w / 2 + w * 0.2, cy: mobile ? h / 2 - h * 0.12 : h / 2, R: bh * 0.62, bh };
}

export function Storytelling() {
  const activeHero = useStore((s) => s.activeHero);
  const flavor = HERO_FLAVORS[activeHero];
  const product = byId(flavor.productId)!;
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const spriteRefs = useRef<(HTMLElement | null)[]>([]);
  const fadeRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const stRef = useRef<ScrollTrigger | null>(null);
  const [act, setAct] = useState(0);
  const [pinned, setPinned] = useState(false);
  const actRef = useRef(0);
  const [mobile, setMobile] = useState(() => window.innerWidth < 760);
  const pieces = useMemo(() => buildStorm(activeHero + 1, mobile), [activeHero, mobile]);
  const geo = useRef<StormGeo | null>(null);

  /** geometria e tamanhos: só em layout (refresh, resize, troca de sabor), nunca por quadro */
  const layout = () => {
    const g = storyGeometry();
    const copy = sectionRef.current?.querySelector('.story-copy')?.getBoundingClientRect() ?? null;
    const nav = (document.querySelector('.navbar') as HTMLElement | null)?.offsetHeight ?? 72;
    geo.current = { w: g.w, h: g.h, mobile: g.mobile, cx: g.cx, cy: g.cy, bh: g.bh, nav, copy };
    sizeStorm(pieces, spriteRefs.current, g.bh);
    if (g.mobile !== mobile) setMobile(g.mobile);
  };

  // posiciona as frutas a partir do progresso (sem estado React por quadro)
  const place = (p: number) => {
    if (!geo.current) layout();
    placeStorm(pieces, spriteRefs.current, p, geo.current!);
    const glow = sectionRef.current?.querySelector<HTMLElement>('.story-burst');
    if (glow) {
      // clarão curto atrás da garrafa no instante da explosão (opacity + scale apenas)
      const b = smooth(0.46, 0.53, p) * (1 - smooth(0.55, 0.68, p));
      glow.style.opacity = b.toFixed(3);
      glow.style.transform = `translate(-50%, -50%) scale(${(0.6 + smooth(0.46, 0.66, p) * 0.9).toFixed(3)})`;
    }
    if (fadeRef.current) fadeRef.current.style.opacity = smooth(0.8, 1, p).toFixed(3);
    if (progressRef.current) progressRef.current.style.transform = `scaleY(${p.toFixed(4)})`;
  };

  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section || reduced) {
      journey.storyReady = false;
      return;
    }
    const ctx = gsap.context(() => {
      const st = ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: () => `+=${window.innerHeight * (window.innerWidth < 760 ? 2.3 : 3.3)}`,
        pin: true,
        pinSpacing: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onRefresh: (self) => {
          layout();
          journey.storyStart = self.start;
          journey.storyEnd = self.end;
          journey.storyReady = true;
          // após medir de novo (imagens, fontes), ato e pin seguem o progresso real
          const act = Math.min(3, Math.floor(self.progress * 4 + 0.0001));
          if (act !== actRef.current) { actRef.current = act; journey.act = act; setAct(act); }
          setPinned(self.isActive);
          place(self.progress);
        },
        onUpdate: (self) => {
          const p = self.progress;
          journey.story = p;
          const a = Math.min(3, Math.floor(p * 4 + 0.0001));
          if (a !== actRef.current) { actRef.current = a; journey.act = a; setAct(a); }
          place(p);
        },
        onToggle: (self) => setPinned(self.isActive),
        onLeaveBack: () => { journey.story = 0; place(0); },
        onLeave: () => { journey.story = 1; place(1); },
      });
      stRef.current = st;
      journey.storyStart = st.start;
      journey.storyEnd = st.end;
      journey.storyReady = true;
    }, section);
    const off = onStageReady(() => ScrollTrigger.refresh());
    return () => {
      off();
      ctx.revert();
      stRef.current = null;
      journey.storyReady = false;
      journey.story = 0;
    };
  }, [reduced]);

  // troca de sabor / formato: novas peças medidas e posicionadas imediatamente
  useLayoutEffect(() => { if (!reduced) { layout(); place(journey.story); } }, [pieces, reduced]);
  useEffect(() => {
    if (reduced) return;
    const on = () => { layout(); place(journey.story); };
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, [pieces, reduced]);

  const gotoAct = (i: number) => {
    const st = stRef.current;
    if (!st) return;
    const y = st.start + ((i + 0.55) / 4) * (st.end - st.start);
    window.scrollTo({ top: y, behavior: 'smooth' });
  };

  const style = {
    '--f-bg': flavor.colors.bg, '--f-light': flavor.colors.light, '--f-deep': flavor.colors.deep,
    '--f-word-a': flavor.colors.word[0],
  } as CSSProperties;

  const sprites = (front: boolean) =>
    pieces.map((sp, i) =>
      (sp.layer === 'front') === front ? (
        <span key={`${flavor.id}-${i}`} className={`story-sprite is-${sp.layer}`} ref={(el) => (spriteRefs.current[i] = el)}>
          <img src={asset(`assets/fruits/${flavor.id}-${pad2(sp.k + 1)}${sp.layer === 'front' ? '-blur' : ''}.webp`)} alt="" decoding="async" />
        </span>
      ) : null,
    );

  if (reduced) {
    return (
      <section id="historia" className="story story--static" style={style} aria-labelledby="story-title">
        <div className="container story-static">
          <img className="story-static__bottle" src={asset(flavor.bottle.image)} alt={flavor.bottle.alt} loading="lazy" />
          <div>
            <h2 id="story-title" className="display-lg">{STORY_ACTS[0].title.join(' ')}</h2>
            <ol className="story-static__acts">
              {STORY_ACTS.map((a, i) => (
                <li key={a.label}>
                  <span className="eyebrow">{pad2(i + 1)} · {a.label}</span>
                  <p className="story-static__title">{a.title.join(' ')}</p>
                  <p>{a.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>
    );
  }

  const A = STORY_ACTS[act];
  return (
    <section id="historia" ref={sectionRef} className={`story act-${act} ${pinned ? "is-pinned" : ""}`} style={style} aria-labelledby="story-title">
      <div className="story-bg" aria-hidden="true" />
      <div className="story-glow" aria-hidden="true" />
      <div className="story-burst" aria-hidden="true" />
      <div className="story-sprites story-sprites--back" aria-hidden="true">{sprites(false)}</div>
      <img className="story-bottle-2d" src={asset(flavor.bottle.image)} alt="" aria-hidden="true" />
      <div className="story-fade" ref={fadeRef} aria-hidden="true" />

      <div className="story-copy">
        <p className="story-label" key={`l-${act}`}>
          <span>{pad2(act + 1)}</span> {A.label}
        </p>
        <h2 id="story-title" className="story-title" key={`t-${act}`}>
          {A.title.map((line) => (
            <span className="line" key={line}><span>{line}</span></span>
          ))}
        </h2>
        <p className="story-text" key={`x-${act}-${flavor.id}`}>
          {A.text}
          {act === 2 && product.origin && <span className="story-origin"> {product.short}: {product.origin}, segundo a Mitto.</span>}
        </p>
      </div>

      <ol className="story-steps" aria-label="Capítulos">
        {STORY_ACTS.map((s, i) => (
          <li key={s.label}>
            <button type="button" className={i === act ? 'is-active' : ''} aria-current={i === act ? 'step' : undefined} onClick={() => gotoAct(i)}>
              <span className="story-steps__num">{pad2(i + 1)}</span>
              <span className="story-steps__label">{s.label}</span>
            </button>
          </li>
        ))}
      </ol>
      <span className="story-progress" aria-hidden="true"><span ref={progressRef} /></span>

      {createPortal(
        <div className={`story-front ${pinned ? 'is-on' : ''}`} aria-hidden="true">{sprites(true)}</div>,
        document.body,
      )}
    </section>
  );
}

