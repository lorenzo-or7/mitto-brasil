/**
 * HeroFlavor — os cinco protagonistas da abertura. Referenciam o produto por ID (nunca por índice
 * do catálogo) e trazem seus próprios assets, paleta e composição.
 *
 * Composição em "px de design" sobre o quadro 1440 × 900 (centro 720 × 450), como no Monster:
 * cx, cy = centro da peça; w = largura; layer: back (atrás da garrafa), near (à frente, nítida),
 * fg (canto à frente, desfocada). m = [cx, cy, w] no mobile (quadro 390 × 844); m: null oculta.
 */
import meta from './assetMeta.json';

export type PieceLayer = 'back' | 'near' | 'fg';

export interface Piece {
  file: string;
  cx: number;
  cy: number;
  w: number;
  rot?: number;
  flip?: boolean;
  layer: PieceLayer;
  blur?: number;
  m?: [number, number, number] | null;
}

export interface BottleMeta {
  aspect: number;
  cap: number;
  fill: number;
  labelTop: number;
  labelBottom: number;
  base: number;
  profile: number[];
  liquid: string;
  label: string;
  anchor2d: { x: number; yTop: number; yBot: number };
}

export interface HeroFlavor {
  id: string;
  productId: string;
  word: string;
  /** ajuste fino do tamanho da palavra (1 = ajuste automático à largura) */
  wordScale: number;
  colors: {
    bg: string;
    light: string;
    deep: string;
    word: [string, string];
    ink: string;
    inkSoft: string;
    accent: string;
    rim: string;
  };
  bottle: {
    body: string;
    cap: string;
    image: string;
    imageSm: string;
    /** volume que a foto representa (apenas o documentado) */
    volume: string;
    /** a garrafa aparece um pouco menor quando é a de 300 ml */
    scale: number;
    meta: BottleMeta;
    alt: string;
  };
  campaign: string;
  campaignMd: string;
  pieces: Piece[];
  note: string;
}

const B = meta.bottles as Record<string, BottleMeta>;
const f = (name: string, k: number) => `assets/fruits/${name}-${String(k).padStart(2, '0')}.webp`;
const bottle = (id: string, volume: string, scale: number, alt: string) => ({
  body: `assets/hero/${id}-body.webp`,
  cap: `assets/hero/${id}-cap.webp`,
  image: `assets/hero/${id}-bottle.webp`,
  imageSm: `assets/hero/${id}-bottle-sm.webp`,
  volume,
  scale,
  meta: B[id],
  alt,
});

export const HERO_FLAVORS: HeroFlavor[] = [
  {
    id: 'laranja',
    productId: 'laranja',
    word: 'Laranja',
    wordScale: 1,
    colors: {
      bg: '#F2A229', light: '#FFD27A', deep: '#D7741B', word: ['#FFE6AE', '#FFC253'],
      ink: '#1B1A38', inkSoft: 'rgba(27, 26, 56, .72)', accent: '#1B1A38', rim: '#FFE0A0',
    },
    bottle: bottle('laranja', '300 ml', 0.9, 'Garrafa de vidro de Suco de Laranja Integral Mitto, rótulo azul com sol amarelo'),
    campaign: 'assets/campaigns/laranja.webp',
    campaignMd: 'assets/campaigns/laranja-md.webp',
    note: 'Cítrico, solar e encorpado.',
    pieces: [
      { file: f('laranja', 1), cx: 352, cy: 262, w: 236, rot: -10, layer: 'back', m: [70, 250, 118] },
      { file: f('laranja', 2), cx: 1110, cy: 300, w: 250, rot: 12, layer: 'back', m: [330, 228, 112] },
      { file: f('laranja', 6), cx: 1004, cy: 584, w: 242, rot: -4, layer: 'back', m: null },
      { file: f('laranja', 3), cx: 432, cy: 676, w: 228, rot: -6, layer: 'near', m: [66, 548, 110] },
      { file: f('laranja', 5), cx: 24, cy: 890, w: 400, rot: 18, layer: 'fg', blur: 9, m: [350, 760, 170] },
      { file: f('laranja', 4), cx: 1384, cy: 92, w: 270, rot: 150, layer: 'fg', blur: 7, m: null },
    ],
  },
  {
    id: 'uva',
    productId: 'uva',
    word: 'Uva',
    wordScale: 0.82,
    colors: {
      bg: '#3A1563', light: '#6D33A6', deep: '#1C0835', word: ['#8A54C9', '#55209A'],
      ink: '#F3EFE4', inkSoft: 'rgba(243, 239, 228, .74)', accent: '#C9A24F', rim: '#C79BFF',
    },
    bottle: bottle('uva', '1 L', 1, 'Garrafa de vidro de Suco de Uva Tinto Integral Mitto, rótulo azul com cacho violeta'),
    campaign: 'assets/campaigns/uva.webp',
    campaignMd: 'assets/campaigns/uva-md.webp',
    note: 'Tinto, profundo e aveludado.',
    pieces: [
      { file: f('uva', 1), cx: 360, cy: 250, w: 228, rot: -14, layer: 'back', m: [64, 236, 110] },
      { file: f('uva', 3), cx: 1100, cy: 292, w: 210, rot: 16, layer: 'back', m: [332, 236, 96] },
      { file: f('uva', 6), cx: 1004, cy: 584, w: 211, rot: 6, layer: 'back', m: null },
      { file: f('uva', 2), cx: 438, cy: 672, w: 196, rot: -12, layer: 'near', m: [66, 548, 96] },
      { file: f('uva', 5), cx: 24, cy: 890, w: 330, rot: -22, layer: 'fg', blur: 9, m: [350, 770, 150] },
      { file: f('uva', 4), cx: 1378, cy: 96, w: 290, rot: 160, layer: 'fg', blur: 8, m: null },
    ],
  },
  {
    id: 'manga',
    productId: 'manga',
    word: 'Manga',
    wordScale: 1,
    colors: {
      bg: '#F7BB31', light: '#FFE07A', deep: '#EE8A3C', word: ['#FFEDB2', '#FFD25E'],
      ink: '#1B1A38', inkSoft: 'rgba(27, 26, 56, .72)', accent: '#C8402E', rim: '#FFC9A0',
    },
    bottle: bottle('manga', '1 L', 1, 'Garrafa de vidro de Suco de Manga Mitto, rótulo azul com manga coral'),
    campaign: 'assets/campaigns/manga.webp',
    campaignMd: 'assets/campaigns/manga-md.webp',
    note: 'Tropical, macio e intenso.',
    pieces: [
      { file: f('manga', 1), cx: 356, cy: 268, w: 214, rot: -16, layer: 'back', m: [64, 240, 104] },
      { file: f('manga', 4), cx: 1104, cy: 300, w: 244, rot: 10, layer: 'back', m: [330, 236, 110] },
      { file: f('manga', 2), cx: 1004, cy: 584, w: 178, rot: 22, layer: 'back', m: null },
      { file: f('manga', 6), cx: 430, cy: 684, w: 206, rot: -6, layer: 'near', m: [66, 548, 100] },
      { file: f('manga', 3), cx: 24, cy: 890, w: 330, rot: 28, layer: 'fg', blur: 9, m: [350, 770, 150] },
      { file: f('manga', 5), cx: 1380, cy: 90, w: 250, rot: 140, layer: 'fg', blur: 7, m: null },
    ],
  },
  {
    id: 'maracuja',
    productId: 'maracuja',
    word: 'Maracujá',
    wordScale: 1,
    colors: {
      bg: '#C7C23D', light: '#E8E384', deep: '#6F8A2E', word: ['#F1EEA0', '#DCD65A'],
      ink: '#1B1A38', inkSoft: 'rgba(27, 26, 56, .74)', accent: '#3F5A1E', rim: '#F3F0B0',
    },
    bottle: bottle('maracuja', '1 L', 1, 'Garrafa de vidro de Suco de Maracujá Mitto, rótulo azul com maracujá amarelo'),
    campaign: 'assets/campaigns/maracuja.webp',
    campaignMd: 'assets/campaigns/maracuja-md.webp',
    note: 'Ácido, perfumado e vivo.',
    pieces: [
      { file: f('maracuja', 1), cx: 352, cy: 262, w: 210, rot: -8, layer: 'back', m: [64, 240, 104] },
      { file: f('maracuja', 2), cx: 1108, cy: 296, w: 232, rot: 14, layer: 'back', m: [330, 236, 108] },
      { file: f('maracuja', 6), cx: 1004, cy: 584, w: 226, rot: -6, layer: 'back', m: null },
      { file: f('maracuja', 3), cx: 430, cy: 680, w: 220, rot: 8, layer: 'near', m: [66, 548, 103] },
      { file: f('maracuja', 5), cx: 24, cy: 890, w: 320, rot: 24, layer: 'fg', blur: 9, m: [350, 770, 140] },
      { file: f('maracuja', 4), cx: 1384, cy: 94, w: 250, rot: 200, layer: 'fg', blur: 7, m: null },
    ],
  },
  {
    id: 'tangerina',
    productId: 'tangerina',
    word: 'Tangerina',
    wordScale: 1,
    colors: {
      bg: '#E3652B', light: '#F79358', deep: '#A93E16', word: ['#FFB585', '#F27D3F'],
      ink: '#1B1A38', inkSoft: 'rgba(27, 26, 56, .76)', accent: '#1B1A38', rim: '#FFC29A',
    },
    bottle: bottle('tangerina', '1 L', 1, 'Garrafa de vidro de Suco de Tangerina Mitto, rótulo azul com tangerina laranja'),
    campaign: 'assets/campaigns/tangerina.webp',
    campaignMd: 'assets/campaigns/tangerina-md.webp',
    note: 'Cítrico profundo, cobre e frescor.',
    pieces: [
      { file: f('tangerina', 1), cx: 352, cy: 262, w: 222, rot: -10, layer: 'back', m: [64, 240, 108] },
      { file: f('tangerina', 5), cx: 1106, cy: 298, w: 222, rot: 12, layer: 'back', m: [330, 236, 100] },
      { file: f('tangerina', 6), cx: 1004, cy: 584, w: 226, rot: -4, layer: 'back', m: null },
      { file: f('tangerina', 4), cx: 432, cy: 680, w: 210, rot: -18, layer: 'near', m: [66, 548, 101] },
      { file: f('tangerina', 2), cx: 24, cy: 890, w: 330, rot: 18, layer: 'fg', blur: 9, m: [350, 770, 150] },
      { file: f('tangerina', 3), cx: 1380, cy: 92, w: 250, rot: 150, layer: 'fg', blur: 7, m: null },
    ],
  },
];

export const HERO_COUNT = HERO_FLAVORS.length;
export const heroIndexOfProduct = (productId: string) => HERO_FLAVORS.findIndex((h) => h.productId === productId);
