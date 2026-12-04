import { useRef } from 'react';
import { ArrowUpRight, Plus } from 'lucide-react';
import { categoryOf, defaultVariant, type Product } from '../../data/products';
import { formatBRL } from '../../lib/format';
import { href } from '../../lib/router';
import { store } from '../../lib/store';
import { canHover, prefersReducedMotion } from '../../lib/motion';
import { addToCart } from '../../lib/flyToCart';
import { Packshot } from './Packshot';

/** Card editorial: superfície neutra única, packshot com alpha real e sombra de contato em CSS.
 *  Só a garrafa inclina no desktop (a moldura e as áreas de clique ficam paradas). */
export function ProductCard({ product, featured = false, eager = false }: { product: Product; featured?: boolean; eager?: boolean }) {
  const imgRef = useRef<HTMLImageElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const v = defaultVariant(product);
  const price = v.boxPriceCents;
  const canAdd = price !== null && v.status === 'disponivel';
  const soldOut = product.variants.every((x) => x.status === 'sem-estoque');

  const onMove = (e: React.PointerEvent) => {
    const el = tiltRef.current, img = imgRef.current;
    if (!el || !img || !canHover() || prefersReducedMotion() || e.pointerType !== 'mouse') return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    img.style.transform = `perspective(900px) rotateY(${(x * 8).toFixed(2)}deg) rotateX(${(-y * 6).toFixed(2)}deg)`;
  };
  const onLeave = () => { if (imgRef.current) imgRef.current.style.transform = ''; };

  const add = () => addToCart({
    key: `card:${product.id}:${v.id}`, boxes: 1, sources: [imgRef.current],
    commit: (hold) => store.addBox(product.id, v.id, 1, hold),
  });

  return (
    <article className={`card ${featured ? 'is-featured' : ''}`} style={{ '--tone': product.tone } as React.CSSProperties} aria-labelledby={`card-${product.id}`}>
      <a className="card-media" href={href(`/produto/${product.slug}`)} tabIndex={-1} aria-hidden="true" onPointerMove={onMove} onPointerLeave={onLeave} data-card-slot={product.id}>
        <div className="card-tilt" ref={tiltRef}>
          <Packshot ref={imgRef} id={product.id} eager={eager} sizes="(max-width: 760px) 40vw, 240px" />
        </div>
        {featured && <span className="card-flag">Em destaque</span>}
        {soldOut && <span className="card-flag card-flag--muted">Sem estoque</span>}
      </a>
      <div className="card-body">
        <p className="card-cat">{categoryOf(product.category).label}</p>
        <h3 className="card-title" id={`card-${product.id}`}>
          <a href={href(`/produto/${product.slug}`)}>{product.name}</a>
        </h3>
        <p className="card-sizes">{product.variants.map((x) => x.label).join(' · ')}</p>
        <div className="card-foot">
          {price !== null ? (
            <p className="card-price">
              <strong>{formatBRL(price)}</strong>
              <span>caixa {v.label} · {v.unitsPerBox} un.</span>
            </p>
          ) : (
            <p className="card-price card-price--ask">Consulte valor e disponibilidade</p>
          )}
          {canAdd ? (
            <button type="button" className="icon-btn" onClick={add} aria-label={`Adicionar 1 caixa de ${product.name} ${v.label} ao carrinho`}>
              <Plus size={18} strokeWidth={1.8} aria-hidden="true" />
            </button>
          ) : (
            <a className="icon-btn" href={href(`/produto/${product.slug}`)} aria-label={`Ver ${product.name}`}>
              <ArrowUpRight size={18} strokeWidth={1.8} aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
