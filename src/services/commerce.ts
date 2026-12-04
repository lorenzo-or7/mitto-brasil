/**
 * Adaptador comercial. Sem integração: não cria pedido, não calcula frete/PIX/impostos e não
 * transfere o carrinho. A finalização do protótipo leva à loja oficial ou ao WhatsApp.
 */
import type { CartLine } from '../lib/commerce';

export interface CommerceService {
  quoteShipping(lines: CartLine[], cep: string): Promise<number | null>;
  checkoutUrl(lines: CartLine[]): string | null;
}

export const demoCommerce: CommerceService = {
  quoteShipping: async () => null,
  checkoutUrl: () => null,
};
