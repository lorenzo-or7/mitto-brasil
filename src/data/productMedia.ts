/**
 * Manifesto único de mídia por produto (V2, itens 04–05).
 *
 * Galeria ideal: 1) frente isolada com alpha real · 2) detalhe da embalagem (recorte legítimo)
 * · 3) campanha editorial 16:9. Só entram arquivos que existem; o que falta fica registrado em
 * `pending` para a produção descrita em PROMPTS_FOTOS_PENDENTES.md (nomes frente/detalhe/campanha).
 */
import pack from './packshots.json';

export type MediaKind = 'frente' | 'detalhe' | 'campanha';

export interface MediaItem {
  kind: MediaKind;
  src: string;
  srcSm?: string;
  w: number;
  h: number;
  /** frente/detalhe: contain sobre a superfície neutra; campanha: contain 16:9 sem cortar */
  fit: 'packshot' | 'detail' | 'campaign';
}

export interface ProductMedia {
  front: MediaItem;
  /** volume da embalagem que a foto frontal documenta */
  frontVolume: '1l' | '300ml';
  /** caixa da garrafa dentro do quadro da foto frontal (frações): voo, sombra e caixa do kit */
  box: { x: number; y: number; w: number; h: number };
  gallery: MediaItem[];
  pending: MediaKind[];
}

const PROTAGONISTS = new Set(['laranja', 'uva', 'manga', 'maracuja', 'tangerina']);
const items = pack.items as Record<string, { volume: '1l' | '300ml'; box: ProductMedia['box']; detail?: { w: number; h: number } }>;

function build(id: string): ProductMedia {
  const it = items[id];
  const front: MediaItem = {
    kind: 'frente', src: `assets/packshots/${id}.webp`, srcSm: `assets/packshots/${id}-sm.webp`,
    w: pack.frame.w, h: pack.frame.h, fit: 'packshot',
  };
  const gallery: MediaItem[] = [front];
  const pending: MediaKind[] = [];
  if (it?.detail) gallery.push({ kind: 'detalhe', src: `assets/packshots/${id}-detalhe.webp`, w: it.detail.w, h: it.detail.h, fit: 'detail' });
  else pending.push('detalhe');
  if (PROTAGONISTS.has(id)) {
    gallery.push({ kind: 'campanha', src: `assets/campaigns/${id}.webp`, srcSm: `assets/campaigns/${id}-md.webp`, w: 1600, h: 900, fit: 'campaign' });
  } else pending.push('campanha');
  return { front, frontVolume: it?.volume ?? '1l', box: it?.box ?? { x: 0.25, y: 0.05, w: 0.5, h: 0.9 }, gallery, pending };
}

const cache = new Map<string, ProductMedia>();
export function mediaOf(id: string): ProductMedia {
  let m = cache.get(id);
  if (!m) { m = build(id); cache.set(id, m); }
  return m;
}
