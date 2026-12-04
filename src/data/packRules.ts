/**
 * PackRule — regras do "Monte seu kit".
 *
 * O site oficial (04/12/2026) publica dois formatos: 1 L com 6 unidades e 300 ml com 12 unidades,
 * ambos a R$ 179,00 por caixa, mas o montador estava sem sabores cadastrados. Por isso:
 *  · formatos e preço de referência vêm do site (confirmar antes de vender);
 *  · sabores elegíveis = variantes documentadas e sem "sem estoque" daquele volume (demonstração);
 *  · caixas homogêneas por volume: não misturamos 1 L e 300 ml por suposição.
 * Para regras verificadas depois, basta editar este arquivo.
 */
import { PRODUCTS, type Product, type Variant } from './products';

export interface PackRule {
  id: '1l' | '300ml';
  label: string;
  volumeMl: number;
  capacity: number;
  boxPriceCents: number | null;
  allowRepeat: boolean;
  maxPerFlavor: number;
  verified: boolean;
  note: string;
}

export const PACK_RULES: PackRule[] = [
  {
    id: '1l', label: '1 litro', volumeMl: 1000, capacity: 6, boxPriceCents: 17900,
    allowRepeat: true, maxPerFlavor: 6, verified: false,
    note: 'Formato e valor publicados no site oficial; curadoria de sabores a confirmar.',
  },
  {
    id: '300ml', label: '300 ml', volumeMl: 300, capacity: 12, boxPriceCents: 17900,
    allowRepeat: true, maxPerFlavor: 12, verified: false,
    note: 'Formato e valor publicados no site oficial; curadoria de sabores a confirmar.',
  },
];

export interface KitOption {
  product: Product;
  variant: Variant;
}

/** Produtos com variante deste volume que não esteja sem estoque. */
export function kitOptions(rule: PackRule): KitOption[] {
  const out: KitOption[] = [];
  for (const p of PRODUCTS) {
    const v = p.variants.find((x) => x.volumeMl === rule.volumeMl);
    if (v && v.status !== 'sem-estoque') out.push({ product: p, variant: v });
  }
  return out;
}

export const ruleById = (id: string) => PACK_RULES.find((r) => r.id === id) ?? null;
