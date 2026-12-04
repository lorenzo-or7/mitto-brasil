import { CartContents } from '../components/cart/CartDrawer';
import { usePageMeta } from '../lib/router';

export default function Cart() {
  usePageMeta('Carrinho');
  return (
    <div className="page section--cream">
      <div className="container page-pad cart-page">
        <p className="eyebrow">Seu pedido</p>
        <h1 className="display-lg">Carrinho</h1>
        <CartContents />
      </div>
    </div>
  );
}
