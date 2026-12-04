import { useSyncExternalStore } from 'react';
import { HERO_COUNT } from '../data/heroFlavors';
import { byId } from '../data/products';
import { MAX_BOXES, type CartLine } from './commerce';
import { plural } from './format';
import { mod } from './motion';

/**
 * Estado central (padrão do PULSE, sem dependência extra):
 *  · heroShown — sabor exibido na hero (muda no início da varredura; só hero e navbar escutam);
 *  · activeHero — sabor assentado (muda depois da troca, fora do caminho da animação), separado de
 *  · selectedCatalogId — produto aberto/destacado no catálogo.
 * Carrinho persistido localmente com versão; nenhum dado pessoal é guardado.
 */
export interface State {
  heroShown: number;
  activeHero: number;
  heroSource: 'ui' | 'auto' | 'stage';
  selectedCatalogId: string | null;
  lines: CartLine[];
  cartOpen: boolean;
  menuOpen: boolean;
  searchOpen: boolean;
  announce: string;
  cartPulse: number;
  /** caixas já registradas cujo voo ainda não pousou: o contador só sobe no impacto */
  inFlight: number;
}

const KEY = 'mitto.cart';
const VERSION = 1;

function loadLines(): CartLine[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    if (data?.v !== VERSION || !Array.isArray(data.lines)) return [];
    return data.lines.filter((l: CartLine) => l && (l.kind === 'box' || l.kind === 'kit') && l.boxes > 0);
  } catch {
    return [];
  }
}
function saveLines(lines: CartLine[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ v: VERSION, lines }));
  } catch {
    /* armazenamento indisponível: o carrinho vive só nesta sessão */
  }
}

let state: State = {
  heroShown: 0,
  activeHero: 0,
  heroSource: 'ui',
  selectedCatalogId: null,
  lines: typeof window !== 'undefined' ? loadLines() : [],
  cartOpen: false,
  menuOpen: false,
  searchOpen: false,
  announce: '',
  cartPulse: 0,
  inFlight: 0,
};

const listeners = new Set<() => void>();
function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  if (patch.lines) saveLines(state.lines);
  listeners.forEach((l) => l());
}

type LineInput = CartLine extends infer L ? (L extends CartLine ? Omit<L, 'key'> : never) : never;
const lineKey = (l: LineInput) =>
  l.kind === 'box'
    ? `box:${l.productId}:${l.variantId}`
    : `kit:${l.ruleId}:${Object.entries(l.items).filter(([, q]) => q > 0).sort().map(([k, q]) => `${k}=${q}`).join(',')}`;

/** com voo: segura o contador até o impacto; sem voo: pulso imediato */
const held = (hold: number): Partial<State> => (hold > 0 ? { inFlight: state.inFlight + hold } : { cartPulse: state.cartPulse + 1 });

export const store = {
  get: () => state,
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  setHero(index: number, source: State['heroSource'] = 'ui') {
    const i = mod(index, HERO_COUNT);
    if (i !== state.activeHero || i !== state.heroShown) set({ activeHero: i, heroShown: i, heroSource: source });
  },
  /** troca visual imediata (hero/navbar); o restante da página só segue em setHero */
  previewHero(index: number) {
    const i = mod(index, HERO_COUNT);
    if (i !== state.heroShown) set({ heroShown: i });
  },
  /** voo ao carrinho: segura n caixas no contador até o impacto (o carrinho já está atualizado) */
  hold(n: number) { if (n > 0) set({ inFlight: state.inFlight + n }); },
  release(n: number) { if (n > 0) set({ inFlight: Math.max(0, state.inFlight - n), cartPulse: state.cartPulse + 1 }); },
  selectProduct(id: string | null) {
    if (id !== state.selectedCatalogId) set({ selectedCatalogId: id });
  },
  addBox(productId: string, variantId: string, boxes: number, hold = 0) {
    const draft = { kind: 'box' as const, productId, variantId, boxes };
    const key = lineKey(draft);
    const lines = [...state.lines];
    const hit = lines.findIndex((l) => l.key === key);
    if (hit >= 0) lines[hit] = { ...lines[hit], boxes: Math.min(MAX_BOXES, lines[hit].boxes + boxes) };
    else lines.push({ ...draft, key });
    const name = byId(productId)?.name ?? 'Produto';
    set({ lines, announce: `${name}: ${plural(boxes, 'caixa adicionada', 'caixas adicionadas')} ao carrinho.`, ...held(hold) });
  },
  addKit(ruleId: string, items: Record<string, number>, hold = 0) {
    const clean = Object.fromEntries(Object.entries(items).filter(([, q]) => q > 0));
    const draft = { kind: 'kit' as const, ruleId, items: clean, boxes: 1 };
    const key = lineKey(draft);
    const lines = [...state.lines];
    const hit = lines.findIndex((l) => l.key === key);
    if (hit >= 0) lines[hit] = { ...lines[hit], boxes: Math.min(MAX_BOXES, lines[hit].boxes + 1) };
    else lines.push({ ...draft, key });
    set({ lines, announce: 'Kit adicionado ao carrinho.', ...held(hold) });
  },
  setBoxes(key: string, boxes: number) {
    const n = Math.max(0, Math.min(MAX_BOXES, Math.round(boxes)));
    const lines = n === 0 ? state.lines.filter((l) => l.key !== key) : state.lines.map((l) => (l.key === key ? { ...l, boxes: n } : l));
    set({ lines, announce: n === 0 ? 'Item removido do carrinho.' : `Quantidade atualizada: ${plural(n, 'caixa', 'caixas')}.` });
  },
  remove(key: string) {
    set({ lines: state.lines.filter((l) => l.key !== key), announce: 'Item removido do carrinho.' });
  },
  clear() {
    set({ lines: [], announce: 'Carrinho esvaziado.' });
  },
  setCartOpen(open: boolean) {
    set({ cartOpen: open, menuOpen: false });
  },
  setMenuOpen(open: boolean) {
    set({ menuOpen: open });
  },
  setSearchOpen(open: boolean) {
    set({ searchOpen: open });
  },
};

export function useStore<T>(selector: (s: State) => T): T {
  return useSyncExternalStore(store.subscribe, () => selector(state), () => selector(state));
}

export const cartBoxes = (s: State) => s.lines.reduce((a, l) => a + l.boxes, 0);
/** contador visível: caixas registradas menos as que ainda estão voando */
export const shownBoxes = (s: State) => Math.max(0, cartBoxes(s) - s.inFlight);
