import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, BadgePercent, Check, Info, Minus, Plus, ShoppingBag, Truck } from 'lucide-react';
import { PRODUCTS, bySlug, categoryOf, defaultVariant } from '../data/products';
import { whatsappUrl } from '../data/brand';
import { formatBRL, plural } from '../lib/format';
import { href, usePageMeta } from '../lib/router';
import { store } from '../lib/store';
import { MAX_BOXES } from '../lib/commerce';
import { addToCart } from '../lib/flyToCart';
import { ProductGallery, type GalleryHandle } from '../components/catalog/ProductGallery';
import { ProductCard } from '../components/catalog/ProductCard';
import { Rule } from '../components/ui/Star';
import NotFound from './NotFound';

const STATUS = { disponivel: 'Disponível', 'sem-estoque': 'Sem estoque no momento', consulte: 'Consulte disponibilidade' } as const;

export default function ProductDetail({ slug }: { slug: string }) {
  const product = bySlug(slug);
  usePageMeta(product?.name ?? 'Produto não encontrado', product?.description);
  const [variantId, setVariantId] = useState(product ? defaultVariant(product).id : '');
  const [boxes, setBoxes] = useState(1);
  const gallery = useRef<GalleryHandle>(null);

  useEffect(() => {
    if (!product) return;
    setVariantId(defaultVariant(product).id);
    setBoxes(1);
    store.selectProduct(product.id);
    return () => store.selectProduct(null);
  }, [product]);

  if (!product) return <NotFound />;
  const v = product.variants.find((x) => x.id === variantId) ?? product.variants[0];
  const price = v.boxPriceCents;
  const buyable = price !== null && v.status === 'disponivel';
  const related = PRODUCTS.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4);

  const add = () => addToCart({
    key: `pdp:${product.id}:${v.id}`, boxes, sources: [gallery.current?.flightSource() ?? null],
    commit: (hold) => store.addBox(product.id, v.id, boxes, hold),
  });

  return (
    <div className="page pdp">
      <div className="container pdp-grid">
        <div className="pdp-gallery">
          <ProductGallery ref={gallery} id={product.id} name={product.name} />
          {!v.photoDocumented && <p className="fine"><Info size={14} aria-hidden="true" /> Imagem ilustrativa: a foto pode representar outro tamanho da mesma bebida.</p>}
        </div>

        <div className="pdp-info">
          <p className="pdp-brand"><Rule /> <span>Mitto</span></p>
          <p className="eyebrow">{categoryOf(product.category).label}</p>
          <h1 className="display-lg pdp-title">{product.name}</h1>
          <p className="lead">{product.description}</p>
          {product.origin && <p className="pdp-origin">Origem: {product.origin}, segundo a Mitto.</p>}
          <hr className="hairline" />

          <fieldset className="pdp-field">
            <legend>Escolha o tamanho</legend>
            <div className="size-options">
              {product.variants.map((x) => (
                <button key={x.id} type="button" className={`size-btn ${x.id === v.id ? 'is-active' : ''}`} aria-pressed={x.id === v.id} onClick={() => { setVariantId(x.id); setBoxes(1); }}>
                  {x.label}
                  {x.status === 'sem-estoque' && <span className="size-btn__note">sem estoque</span>}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="pdp-price">
            {price !== null ? (
              <>
                <div>
                  <p className="pdp-price__value">{formatBRL(price)}</p>
                  <p className="pdp-price__per">por caixa</p>
                </div>
                <p className="pdp-price__box">Caixa com {v.unitsPerBox} unidades{v.unitsPerBox ? ` · ${formatBRL(Math.round(price / v.unitsPerBox))} por unidade` : ''}</p>
              </>
            ) : (
              <div>
                <p className="pdp-price__value pdp-price__value--ask">Consulte valor</p>
                <p className="pdp-price__per">Caixa com {v.unitsPerBox} unidades · {STATUS[v.status]}</p>
              </div>
            )}
          </div>
          <p className={`pdp-status is-${v.status}`}><Check size={14} aria-hidden="true" /> {STATUS[v.status]}</p>

          {buyable ? (
            <>
              <div className="stepper stepper--lg" role="group" aria-label="Quantidade de caixas">
                <button type="button" onClick={() => setBoxes((b) => Math.max(1, b - 1))} disabled={boxes <= 1} aria-label="Menos uma caixa"><Minus size={18} aria-hidden="true" /></button>
                <output aria-live="polite">{plural(boxes, 'caixa', 'caixas')} · {boxes * (v.unitsPerBox ?? 0)} unidades</output>
                <button type="button" onClick={() => setBoxes((b) => Math.min(MAX_BOXES, b + 1))} disabled={boxes >= MAX_BOXES} aria-label="Mais uma caixa"><Plus size={18} aria-hidden="true" /></button>
              </div>
              <p className="fine">Venda por caixa fechada de {v.unitsPerBox} unidades de {v.label}.</p>
              <button type="button" className="btn btn--primary btn--block btn--lg" onClick={add}>
                <ShoppingBag size={18} strokeWidth={1.7} aria-hidden="true" /> Adicionar {boxes * (v.unitsPerBox ?? 0)} unidades · {formatBRL(price * boxes)}
              </button>
            </>
          ) : (
            <a className="btn btn--primary btn--block btn--lg" href={whatsappUrl(`Olá! Gostaria de consultar valor e disponibilidade de ${product.name} ${v.label}.`)} target="_blank" rel="noopener noreferrer">
              Consultar pelo WhatsApp <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          )}
          <a className="btn btn--ghost btn--block btn--lg" href={href('/monte-seu-kit')}>Montar meu kit <ArrowUpRight size={16} aria-hidden="true" /></a>

          <ul className="pdp-facts">
            <li><BadgePercent size={16} aria-hidden="true" /> <span><strong>5% OFF no PIX</strong>: desconto aplicado no pagamento via PIX, na finalização da loja oficial. O valor acima não inclui o desconto.</span></li>
            <li><Truck size={16} aria-hidden="true" /> <span><strong>Frete grátis em SP Capital</strong> (cidade de São Paulo). Demais regiões: entrega conforme a <a href={href('/politicas/entrega')}>política de entrega</a>, frete calculado na loja oficial.</span></li>
            {product.officialUrl && <li><ArrowUpRight size={16} aria-hidden="true" /> <a href={product.officialUrl} target="_blank" rel="noopener noreferrer">Ver este produto na loja oficial</a></li>}
          </ul>
          <p className="fine">Valores de referência lidos na loja oficial em 04/12/2026; confirme antes da compra. Informações nutricionais: consulte o rótulo.</p>
        </div>
      </div>

      {related.length > 0 && (
        <section className="container related" aria-labelledby="related-title">
          <h2 id="related-title" className="display-md">Da mesma linha</h2>
          <div className="grid-products grid-products--4">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  );
}
