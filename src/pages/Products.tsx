import { Catalog } from '../components/catalog/Catalog';
import { LINES_TO_CONFIRM, CATEGORIES, type CategoryId } from '../data/products';
import { usePageMeta, useRoute } from '../lib/router';

export default function Products() {
  usePageMeta('Produtos', 'Sucos naturais, água de coco, sodas naturais, chá funcional e bebida proteica Mitto, em garrafas de vidro.');
  const { query } = useRoute();
  const cat = query.get('cat');
  const initialCat = CATEGORIES.some((c) => c.id === cat) ? (cat as CategoryId) : 'todos';
  return (
    <div className="page section--cream">
      <div className="container page-pad">
        <Catalog key={`${query.get('q') ?? ''}-${initialCat}`} initialQuery={query.get('q') ?? ''} initialCat={initialCat} headingLevel={1} />
        <aside className="lines-confirm" aria-labelledby="lines-title">
          <h2 id="lines-title" className="eyebrow">Outras linhas citadas pela Mitto</h2>
          <ul>
            {LINES_TO_CONFIRM.map((l) => (
              <li key={l.name}><strong>{l.name}</strong> <span>{l.note}</span></li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}
