import { useEffect, useRef } from 'react';
import { ArrowUpRight, BadgePercent, Minus, Plus, ShoppingBag, Trash2, Truck, X, MessageCircle } from 'lucide-react';
import { summarize, MAX_BOXES } from '../../lib/commerce';
import { formatBRL, plural } from '../../lib/format';
import { Packshot } from '../catalog/Packshot';
import { href, navigate } from '../../lib/router';
import { store, useStore } from '../../lib/store';
import { LINKS, whatsappUrl } from '../../data/brand';
import { useFocusTrap, useInert } from '../ui/useFocusTrap';

/** Linhas, totais e saída honesta do protótipo; usado no drawer e na rota /carrinho. */
export function CartContents({ compact = false, onNavigate }: { compact?: boolean; onNavigate?: () => void }) {
  const lines = useStore((s) => s.lines);
  const sum = summarize(lines);

  if (!sum.views.length) {
    return (
      <div className="cart-empty">
        <ShoppingBag size={28} strokeWidth={1.3} aria-hidden="true" />
        <p className="cart-empty__title">Seu carrinho está vazio.</p>
        <p>Escolha uma caixa de um sabor ou monte a sua com sabores diferentes.</p>
        <div className="cart-empty__actions">
          <a className="btn btn--primary" href={href('/produtos')} onClick={onNavigate}>Ver produtos</a>
          <a className="btn btn--ghost" href={href('/monte-seu-kit')} onClick={onNavigate}>Monte seu kit</a>
        </div>
      </div>
    );
  }

  const message = [
    'Olá, Mitto! Montei este pedido no site e gostaria de finalizar:',
    ...sum.views.map((v) => `• ${v.line.boxes}× ${v.title} (${v.subtitle})`),
  ].join('\n');

  return (
    <div className={`cart-contents ${compact ? 'is-compact' : ''}`}>
      <ul className="cart-lines">
        {sum.views.map((v) => (
          <li key={v.line.key} className="cart-line">
            <a className="cart-line__img" href={href(v.href)} onClick={onNavigate} tabIndex={-1} aria-hidden="true">
              <Packshot id={v.productId} volume={v.volume} className="ps--thumb" />
            </a>
            <div className="cart-line__info">
              <a className="cart-line__title" href={href(v.href)} onClick={onNavigate}>{v.title}</a>
              <p className="cart-line__sub">{v.subtitle}</p>
              <p className="cart-line__units">{plural(v.line.boxes, 'caixa', 'caixas')} · {v.units} garrafas</p>
              <div className="cart-line__row">
                <div className="stepper stepper--sm" role="group" aria-label={`Caixas de ${v.title}`}>
                  <button type="button" onClick={() => store.setBoxes(v.line.key, v.line.boxes - 1)} aria-label="Remover uma caixa">
                    <Minus size={14} aria-hidden="true" />
                  </button>
                  <output>{v.line.boxes}</output>
                  <button type="button" onClick={() => store.setBoxes(v.line.key, v.line.boxes + 1)} disabled={v.line.boxes >= MAX_BOXES} aria-label="Adicionar uma caixa">
                    <Plus size={14} aria-hidden="true" />
                  </button>
                </div>
                <span className="cart-line__price">{v.totalCents !== null ? formatBRL(v.totalCents) : 'Sob consulta'}</span>
              </div>
            </div>
            <button type="button" className="icon-btn icon-btn--quiet" onClick={() => store.remove(v.line.key)} aria-label={`Remover ${v.title} do carrinho`}>
              <Trash2 size={16} strokeWidth={1.6} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>

      <dl className="cart-totals">
        <div><dt>Caixas</dt><dd>{sum.boxes} · {sum.units} garrafas</dd></div>
        <div><dt>Subtotal{sum.complete ? '' : ' (itens com valor)'}</dt><dd>{formatBRL(sum.subtotalCents)}</dd></div>
        <div><dt>Frete e desconto PIX</dt><dd className="muted">Calculados na loja oficial</dd></div>
      </dl>
      <ul className="perks-note" aria-label="Condições da loja oficial">
        <li><BadgePercent size={15} strokeWidth={1.6} aria-hidden="true" /> 5% OFF no pagamento via PIX, aplicado na finalização da loja oficial.</li>
        <li><Truck size={15} strokeWidth={1.6} aria-hidden="true" /> Frete grátis em SP Capital (cidade de São Paulo); demais regiões, calculado na loja.</li>
      </ul>
      {!sum.complete && <p className="fine">Alguns itens estão sob consulta e não entram no subtotal.</p>}

      <div className="cart-exit">
        <p className="demo-pill">Ambiente demonstrativo · nenhum pedido é criado aqui</p>
        <a className="btn btn--primary btn--block" href={whatsappUrl(message)} target="_blank" rel="noopener noreferrer">
          <MessageCircle size={18} strokeWidth={1.7} aria-hidden="true" /> Enviar pedido pelo WhatsApp
        </a>
        <a className="btn btn--ghost btn--block" href={LINKS.store} target="_blank" rel="noopener noreferrer">
          Comprar na loja oficial <ArrowUpRight size={16} aria-hidden="true" />
        </a>
        <p className="fine">O WhatsApp abre com a lista do pedido; você revisa e envia. O carrinho não é transferido para a loja atual.</p>
        {compact && (
          <button type="button" className="link-btn" onClick={() => { onNavigate?.(); navigate('/carrinho'); }}>Ver carrinho completo</button>
        )}
        <button type="button" className="link-btn link-btn--muted" onClick={() => store.clear()}>Esvaziar carrinho</button>
      </div>
    </div>
  );
}

export function CartDrawer() {
  const open = useStore((s) => s.cartOpen);
  const boxes = useStore((s) => s.lines.reduce((a, l) => a + l.boxes, 0));
  const panelRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  useInert(rootRef, !open);
  const close = () => store.setCartOpen(false);
  useFocusTrap(panelRef, open, close);

  useEffect(() => {
    document.documentElement.classList.toggle('is-locked', open);
  }, [open]);

  return (
    <div className={`drawer ${open ? 'is-open' : ''}`} ref={rootRef}>
      <div className="drawer-scrim" onClick={close} />
      <div className="drawer-panel" ref={panelRef} role="dialog" aria-modal="true" aria-labelledby="cart-title">
        <header className="drawer-head">
          <h2 id="cart-title">Carrinho <span>{plural(boxes, 'caixa', 'caixas')}</span></h2>
          <button type="button" className="icon-btn icon-btn--quiet" onClick={close} aria-label="Fechar carrinho">
            <X size={20} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </header>
        <div className="drawer-body">
          <CartContents compact onNavigate={close} />
        </div>
      </div>
    </div>
  );
}
