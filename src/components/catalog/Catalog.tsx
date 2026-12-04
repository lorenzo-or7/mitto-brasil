import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { CATEGORIES, PRODUCTS, type CategoryId } from '../../data/products';
import { HERO_FLAVORS } from '../../data/heroFlavors';
import { normalize } from '../../lib/format';
import { useStore } from '../../lib/store';
import { ProductCard } from './ProductCard';

/** Catálogo com filtros por categoria e busca tolerante a acentos. */
export function Catalog({ initialQuery = '', initialCat = 'todos', syncFeatured = false, headingLevel = 2, id }: {
  initialQuery?: string;
  initialCat?: CategoryId | 'todos';
  syncFeatured?: boolean;
  headingLevel?: 2 | 1;
  id?: string;
}) {
  const [cat, setCat] = useState<CategoryId | 'todos'>(initialCat);
  const [q, setQ] = useState(initialQuery);
  const activeHero = useStore((s) => s.activeHero);
  const featuredId = syncFeatured ? HERO_FLAVORS[activeHero].productId : null;

  const searched = useMemo(() => {
    const nq = normalize(q);
    return nq ? PRODUCTS.filter((p) => normalize(`${p.name} ${p.short} ${p.description}`).includes(nq)) : PRODUCTS;
  }, [q]);
  const counts = useMemo(() => {
    const c: Record<string, number> = { todos: searched.length };
    for (const p of searched) c[p.category] = (c[p.category] ?? 0) + 1;
    return c;
  }, [searched]);
  const list = cat === 'todos' ? searched : searched.filter((p) => p.category === cat);
  const H = headingLevel === 1 ? 'h1' : 'h2';

  return (
    <div className="catalog" id={id}>
      <div className="catalog-head">
        <div>
          <p className="eyebrow">Catálogo</p>
          <H className="display-lg">Escolha pelo sabor.</H>
        </div>
        <label className="search-field">
          <span className="sr-only">Buscar produto</span>
          <Search size={18} strokeWidth={1.6} aria-hidden="true" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar: maracujá, coco, soda…" autoComplete="off" />
          {q && (
            <button type="button" className="search-clear" onClick={() => setQ('')} aria-label="Limpar busca">
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </label>
      </div>

      <div className="filters" role="group" aria-label="Filtrar por categoria">
        {[{ id: 'todos' as const, plural: 'Todos' }, ...CATEGORIES].map((c) => (
          <button key={c.id} type="button" className={`chip ${cat === c.id ? 'is-active' : ''}`} aria-pressed={cat === c.id} onClick={() => setCat(c.id)} disabled={!counts[c.id] && cat !== c.id}>
            {c.plural}
            <span className="chip-count">{counts[c.id] ?? 0}</span>
          </button>
        ))}
      </div>

      <p className="sr-only" aria-live="polite">{list.length} produtos encontrados.</p>
      {list.length ? (
        <div className="grid-products">
          {list.map((p, i) => (
            <ProductCard key={p.id} product={p} featured={p.id === featuredId} eager={i < 4} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <p className="empty-title">Nenhum produto para “{q}”.</p>
          <p>Tente outro sabor ou limpe os filtros.</p>
          <button type="button" className="btn btn--ghost" onClick={() => { setQ(''); setCat('todos'); }}>Ver todos os produtos</button>
        </div>
      )}
    </div>
  );
}
