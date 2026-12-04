/**
 * Regras comerciais do protótipo: preço por caixa × caixas. Frete, desconto PIX, impostos e total
 * de pagamento NÃO são calculados (sem integração): ficam como `null`.
 */
import { byId } from '../data/products';
import { ruleById } from '../data/packRules';

export type CartLine =
  | { key: string; kind: 'box'; productId: string; variantId: string; boxes: number }
  | { key: string; kind: 'kit'; ruleId: string; items: Record<string, number>; boxes: number };

export interface LineView {
  line: CartLine;
  title: string;
  subtitle: string;
  /** produto cujo packshot representa a linha (kit: o primeiro sabor) */
  productId: string;
  volume: '1l' | '300ml';
  unitsPerBox: number;
  units: number;
  boxPriceCents: number | null;
  totalCents: number | null;
  href: string;
}

export function viewLine(line: CartLine): LineView | null {
  if (line.kind === 'box') {
    const p = byId(line.productId);
    const v = p?.variants.find((x) => x.id === line.variantId);
    if (!p || !v || !v.unitsPerBox) return null;
    return {
      line,
      title: p.name,
      subtitle: `${v.label} · caixa com ${v.unitsPerBox} unidades`,
      productId: p.id,
      volume: v.volumeMl === 300 ? '300ml' : '1l',
      unitsPerBox: v.unitsPerBox,
      units: v.unitsPerBox * line.boxes,
      boxPriceCents: v.boxPriceCents,
      totalCents: v.boxPriceCents === null ? null : v.boxPriceCents * line.boxes,
      href: `/produto/${p.slug}`,
    };
  }
  const r = ruleById(line.ruleId);
  if (!r) return null;
  const names = Object.entries(line.items)
    .filter(([, q]) => q > 0)
    .map(([id, q]) => `${q}× ${byId(id)?.short ?? id}`);
  const first = byId(Object.keys(line.items)[0]);
  return {
    line,
    title: `Kit ${r.label}`,
    subtitle: names.join(' · '),
    productId: first?.id ?? '',
    volume: r.id,
    unitsPerBox: r.capacity,
    units: r.capacity * line.boxes,
    boxPriceCents: r.boxPriceCents,
    totalCents: r.boxPriceCents === null ? null : r.boxPriceCents * line.boxes,
    href: '/monte-seu-kit',
  };
}

export function summarize(lines: CartLine[]) {
  const views = lines.map(viewLine).filter(Boolean) as LineView[];
  const boxes = views.reduce((s, v) => s + v.line.boxes, 0);
  const units = views.reduce((s, v) => s + v.units, 0);
  const known = views.filter((v) => v.totalCents !== null);
  const subtotalCents = known.reduce((s, v) => s + (v.totalCents ?? 0), 0);
  return {
    views,
    boxes,
    units,
    subtotalCents,
    complete: known.length === views.length,
    shippingCents: null as number | null,
    discountCents: null as number | null,
  };
}

export const MAX_BOXES = 20;
