import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { Check, Info, Minus, Plus, RotateCcw, ShoppingBag, X } from 'lucide-react';
import { PACK_RULES, kitOptions, type PackRule } from '../../data/packRules';
import { byId } from '../../data/products';
import { formatBRL, plural } from '../../lib/format';
import { store } from '../../lib/store';
import { addToCart } from '../../lib/flyToCart';
import { prefersReducedMotion } from '../../lib/motion';
import { Packshot } from '../catalog/Packshot';

/**
 * Monte do seu jeito (V2, itens 07–09) — animações portadas do PackBuilder do PULSE, com as regras
 * da Mitto (6 × 1 L e 12 × 300 ml; nada da regra de 3 unidades do PULSE).
 *
 *  · Caixa física: posições fixas. Adicionar ocupa o primeiro vão livre; remover libera aquele vão.
 *  · Entrada: a garrafa desce no vão (y, escala, giro → expo.out); preencher em lote cai em cascata.
 *  · Saída: a garrafa sobe e some antes de o estado mudar.
 *  · Completa: varredura dourada curta na caixa e no medidor.
 *  · Carrinho: o kit é registrado primeiro (uma vez); só então as garrafas voam em sequência
 *    (stagger curto, até 12) e a caixa esvazia depois que os clones já saíram dela.
 */
type Slot = { uid: number; id: string } | null;
let UID = 1;

export function KitBuilder({ headingLevel = 2 }: { headingLevel?: 1 | 2 }) {
  const [ruleId, setRuleId] = useState<PackRule['id']>('1l');
  const rule = PACK_RULES.find((r) => r.id === ruleId)!;
  const options = useMemo(() => kitOptions(rule), [rule]);
  const [boxes, setBoxes] = useState<Record<string, Slot[]>>({});
  const slots: Slot[] = boxes[ruleId] ?? Array.from({ length: rule.capacity }, () => null);
  const items = useMemo(() => {
    const o: Record<string, number> = {};
    for (const s of slots) if (s) o[s.id] = (o[s.id] ?? 0) + 1;
    return o;
  }, [slots]);
  const total = slots.filter(Boolean).length;
  const left = rule.capacity - total;
  const complete = left === 0;
  const boxRef = useRef<HTMLDivElement>(null);
  const seen = useRef<Set<number>>(new Set());
  const leaving = useRef(false);
  const vol: '1l' | '300ml' = rule.id;

  const commit = (next: Slot[]) => setBoxes((b) => ({ ...b, [ruleId]: next }));

  const add = (id: string, n: number) => {
    const next = [...slots];
    let k = 0;
    for (let i = 0; i < next.length && k < n; i++) if (!next[i]) { next[i] = { uid: UID++, id }; k++; }
    if (k) commit(next);
  };

  /** anima a saída das garrafas e só então muda o estado */
  const removeAt = (idx: number[]) => {
    const els = idx.map((i) => boxRef.current?.querySelector<HTMLElement>(`[data-slot="${i}"] .kslot__bottle`)).filter(Boolean) as HTMLElement[];
    const apply = () => { const next = [...slots]; idx.forEach((i) => (next[i] = null)); commit(next); };
    if (!els.length || prefersReducedMotion()) return apply();
    gsap.to(els, { y: -36, opacity: 0, scale: 0.9, duration: 0.26, ease: 'power2.in', stagger: 0.03, onComplete: apply });
  };

  const change = (id: string, d: number) => {
    const cur = items[id] ?? 0;
    if (d > 0) { if (left > 0 && cur < rule.maxPerFlavor) add(id, 1); return; }
    if (cur === 0) return;
    let last = -1;
    slots.forEach((s, i) => { if (s?.id === id) last = i; });
    if (last >= 0) removeAt([last]);
  };
  const fillWith = (id: string) => add(id, Math.min(left, rule.maxPerFlavor - (items[id] ?? 0)));
  const reset = () => removeAt(slots.map((s, i) => (s ? i : -1)).filter((i) => i >= 0));

  // entrada das garrafas novas (cascata pela ordem dos vãos) e feedback de caixa completa
  useLayoutEffect(() => {
    const root = boxRef.current;
    if (!root) return;
    const fresh: HTMLElement[] = [];
    slots.forEach((s, i) => {
      if (s && !seen.current.has(s.uid)) {
        seen.current.add(s.uid);
        const el = root.querySelector<HTMLElement>(`[data-slot="${i}"] .kslot__bottle`);
        if (el) fresh.push(el);
      }
    });
    if (!fresh.length || prefersReducedMotion()) return;
    gsap.fromTo(fresh,
      { y: -70, opacity: 0, scale: 0.86, rotate: -7 },
      { y: 0, opacity: 1, scale: 1, rotate: 0, duration: 0.85, ease: 'expo.out', stagger: fresh.length > 1 ? 0.06 : 0, clearProps: 'transform,opacity' });
  }, [slots]);

  useLayoutEffect(() => {
    const root = boxRef.current;
    if (!root || !complete || prefersReducedMotion()) return;
    root.classList.remove('is-done');
    void root.offsetWidth;
    root.classList.add('is-done');
  }, [complete, ruleId]);

  const toCart = () => {
    if (!complete || leaving.current) return;
    const imgs = [...(boxRef.current?.querySelectorAll<HTMLImageElement>('.kslot__bottle img') ?? [])];
    const started = addToCart({
      key: `kit:${rule.id}:${slots.map((s) => s?.id).join(',')}`, boxes: 1, sources: imgs,
      commit: (hold) => store.addKit(rule.id, items, hold),
    });
    if (!started) return;
    // a caixa só esvazia depois do registro e com os clones já fora dela
    leaving.current = true;
    const done = () => { leaving.current = false; commit(Array.from({ length: rule.capacity }, () => null)); };
    if (prefersReducedMotion()) return done();
    const els = [...(boxRef.current?.querySelectorAll<HTMLElement>('.kslot__bottle') ?? [])];
    gsap.to(els, { opacity: 0, duration: 0.2, delay: 0.12, stagger: 0.02, onComplete: done });
  };
  const H = headingLevel === 1 ? 'h1' : 'h2';

  return (
    <div className="kit">
      <div className="kit-grid">
        <div className="kit-config">
          <div className="kit-head">
            <p className="eyebrow">Monte seu kit</p>
            <H className="display-lg">Monte do seu jeito.</H>
            <p className="lead">Uma caixa, os sabores que você escolhe.</p>
          </div>

          <fieldset className="kit-step">
            <legend><span className="kit-step__n">1</span> Formato da caixa</legend>
            <div className="segmented" role="radiogroup" aria-label="Formato da caixa">
              {PACK_RULES.map((r) => (
                <button key={r.id} type="button" role="radio" aria-checked={r.id === ruleId} className={r.id === ruleId ? 'is-active' : ''} onClick={() => setRuleId(r.id)}>
                  <strong>{r.capacity} × {r.label}</strong>
                  <span>{r.boxPriceCents !== null ? `${formatBRL(r.boxPriceCents)} a caixa` : 'Sob consulta'}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="kit-step kit-step--flavors">
            <legend><span className="kit-step__n">2</span> Sabores <span className="kit-step__hint">{options.length} disponíveis em {rule.label}</span></legend>
            <ul className="kit-options">
              {options.map(({ product }) => {
                const q = items[product.id] ?? 0;
                return (
                  <li key={product.id} className={q ? 'is-picked' : ''}>
                    <span className="kit-option__img"><Packshot id={product.id} volume={vol} className="ps--thumb" /></span>
                    <div className="kit-option__name">
                      <span>{product.short}</span>
                      {left > 0 && q < rule.maxPerFlavor && (
                        <button type="button" className="link-btn" onClick={() => fillWith(product.id)}>Completar com {product.short.toLowerCase()}</button>
                      )}
                    </div>
                    <div className="stepper stepper--sm" role="group" aria-label={`Quantidade de ${product.short}`}>
                      <button type="button" onClick={() => change(product.id, -1)} disabled={q === 0} aria-label={`Remover uma garrafa de ${product.short}`}>
                        <Minus size={15} aria-hidden="true" />
                      </button>
                      <output aria-live="polite">{q}</output>
                      <button type="button" onClick={() => change(product.id, 1)} disabled={left === 0 || q >= rule.maxPerFlavor} aria-label={`Adicionar uma garrafa de ${product.short}`}>
                        <Plus size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        </div>

        <aside className="kit-summary" aria-label="Sua caixa">
          <div className="kit-summary__head">
            <p className="kit-step__title"><span className="kit-step__n">3</span> Sua caixa</p>
            <p className="kit-summary__count" aria-hidden="true"><strong>{total}</strong>/{rule.capacity}</p>
          </div>

          <div className={`kbox kbox--${rule.capacity} ${complete ? 'is-complete' : ''}`} ref={boxRef}>
            <div className="kbox__inner">
              {[0, 1].map((row) => (
                <div className="kbox__row" key={row} style={{ '--row': row } as React.CSSProperties}>
                  {slots.slice(row * (rule.capacity / 2), (row + 1) * (rule.capacity / 2)).map((s, c) => {
                    const i = row * (rule.capacity / 2) + c;
                    const p = s ? byId(s.id) : null;
                    return (
                      <div key={i} className={`kslot ${s ? 'is-full' : ''}`} data-slot={i}>
                        <span className="kslot__ghost" aria-hidden="true" />
                        {s && p && (
                          <>
                            <span className="kslot__bottle" key={s.uid}><Packshot id={p.id} volume={vol} /></span>
                            <button type="button" className="kslot__remove" onClick={() => removeAt([i])} aria-label={`Tirar ${p.short} da posição ${i + 1}`}>
                              <X size={12} strokeWidth={2.2} aria-hidden="true" />
                            </button>
                          </>
                        )}
                      </div>
                    );
                  })}
                  <span className="kbox__divider" aria-hidden="true" />
                </div>
              ))}
            </div>
            <span className="kbox__front" aria-hidden="true"><span>Mitto</span></span>
          </div>

          <div className="kit-meter">
            <span className="kit-meter__bar"><span style={{ transform: `scaleX(${total / rule.capacity})` }} /></span>
            <p role="status">
              {complete
                ? <strong className="kit-meter__done"><Check size={15} aria-hidden="true" /> Caixa completa.</strong>
                : <>{plural(total, 'garrafa', 'garrafas')} de {rule.capacity} · faltam {left}</>}
            </p>
          </div>
          <div className="kit-total">
            <span>Caixa {rule.capacity} × {rule.label}</span>
            <strong>{rule.boxPriceCents !== null ? formatBRL(rule.boxPriceCents) : 'Sob consulta'}</strong>
          </div>
          <div className="kit-actions">
            <button type="button" className="btn btn--primary btn--block" onClick={toCart} disabled={!complete}>
              <ShoppingBag size={18} strokeWidth={1.7} aria-hidden="true" />
              {complete ? 'Adicionar caixa ao carrinho' : `Escolha mais ${plural(left, 'garrafa', 'garrafas')}`}
            </button>
            <button type="button" className="icon-btn" onClick={reset} disabled={total === 0} aria-label="Esvaziar a caixa e recomeçar">
              <RotateCcw size={17} strokeWidth={1.7} aria-hidden="true" />
            </button>
          </div>
          <p className="fine"><Info size={14} aria-hidden="true" /> {rule.note} Silhuetas indicam sabores ainda sem foto desta embalagem.</p>
        </aside>
      </div>
    </div>
  );
}
