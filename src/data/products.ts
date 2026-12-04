/**
 * Catálogo — entidades Product / Variant.
 *
 * Fontes (campo `source` em cada produto):
 *  · 'pacote'  → packshots e nomes dos arquivos enviados (16 produtos);
 *  · 'site'    → leitura pública de mittobrasil.com.br em 04/12/2026 (preço por caixa, unidades por caixa,
 *                textos curtos, estoque). O site não rotula a qual tamanho o bloco de preço pertence:
 *                atribuímos pela unidade por caixa (6 → 1 L, 12 → 300 ml). Confirmar com o cliente.
 * Preço em centavos; `null` = não confirmado (a interface mostra "Consulte"). Nada de R$ 0,00.
 * Não há tabela nutricional, composição detalhada nem certificações aqui: não foram fornecidas.
 */
export type CategoryId = 'sucos' | 'agua-de-coco' | 'sodas' | 'chas' | 'proteica';
export type VariantStatus = 'disponivel' | 'sem-estoque' | 'consulte';

export interface Variant {
  id: string;
  volumeMl: number;
  label: string;
  sku: string | null;
  boxPriceCents: number | null;
  unitsPerBox: number | null;
  /** passo do seletor de quantidade (caixas inteiras) */
  step: number;
  status: VariantStatus;
  /** a foto fornecida representa esta variante? */
  photoDocumented: boolean;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  short: string;
  category: CategoryId;
  description: string;
  /** origem declarada pelo site oficial; exibida como "segundo a Mitto" */
  origin: string | null;
  image: string;
  imageSm: string;
  imageTransparent: boolean;
  variants: Variant[];
  source: string;
  officialUrl: string | null;
  tone: string;
  heroFlavor?: string;
}

export const CATEGORIES: { id: CategoryId; label: string; plural: string }[] = [
  { id: 'sucos', label: 'Suco natural', plural: 'Sucos naturais' },
  { id: 'agua-de-coco', label: 'Água de coco', plural: 'Água de coco' },
  { id: 'sodas', label: 'Soda natural', plural: 'Sodas naturais' },
  { id: 'chas', label: 'Chá funcional', plural: 'Chá funcional' },
  { id: 'proteica', label: 'Bebida proteica', plural: 'Bebida proteica' },
];

const SITE = 'Site oficial (leitura pública em 04/12/2026)';
const PKG = 'Packshot fornecido no pacote do projeto';
const url = (slug: string) => `https://mittobrasil.com.br/produto/${slug}/`;
/** foto da loja → packshot recortado com alpha real (scripts/prepare-packshots.mjs, por id de produto) */
const img = (_storeFile: string) => ({ image: '', imageSm: '' });

const v1L = (status: VariantStatus, boxPriceCents: number | null, photo = true): Variant => ({
  id: '1l', volumeMl: 1000, label: '1 L', sku: null, boxPriceCents, unitsPerBox: 6, step: 1, status, photoDocumented: photo,
});
const v300 = (status: VariantStatus, boxPriceCents: number | null, photo = false): Variant => ({
  id: '300ml', volumeMl: 300, label: '300 ml', sku: null, boxPriceCents, unitsPerBox: 12, step: 1, status, photoDocumented: photo,
});

export const PRODUCTS: Product[] = [
  {
    id: 'laranja', slug: 'suco-de-laranja', name: 'Suco de Laranja Integral', short: 'Laranja', category: 'sucos',
    description: 'Suco de laranja integral, de laranjas do Interior Paulista. Sabor cítrico, encorpado e fresco.',
    origin: 'Interior Paulista',
    ...img('suco-de-laranja-mitto300ml-caixa-12-und'), imageTransparent: true,
    variants: [v300('disponivel', 15900, true)],
    source: `${PKG}; ${SITE}`, officialUrl: url('suco-de-laranja-mitto300ml-caixa-12-und'), tone: '#F4A12A', heroFlavor: 'laranja',
  },
  {
    id: 'uva', slug: 'suco-de-uva', name: 'Suco Natural de Uva', short: 'Uva', category: 'sucos',
    description: 'Suco de uva tinto integral, da Serra Gaúcha. Sem adição de açúcar, segundo o site oficial.',
    origin: 'Serra Gaúcha',
    ...img('suco-natural-de-uva'), imageTransparent: true,
    variants: [v1L('disponivel', 20004), v300('sem-estoque', null)],
    source: `${PKG}; ${SITE}`, officialUrl: url('suco-natural-de-uva-mitto'), tone: '#4A1B7A', heroFlavor: 'uva',
  },
  {
    id: 'manga', slug: 'suco-de-manga', name: 'Suco Natural de Manga', short: 'Manga', category: 'sucos',
    description: 'Suco de manga extraído a frio, do Norte de Minas Gerais. Perfil tropical, aveludado e intenso.',
    origin: 'Norte de Minas Gerais',
    ...img('suco-natural-de-manga'), imageTransparent: true,
    variants: [v1L('sem-estoque', null), v300('sem-estoque', null)],
    source: `${PKG}; ${SITE}`, officialUrl: url('suco-natural-de-manga-mitto'), tone: '#F6B92E', heroFlavor: 'manga',
  },
  {
    id: 'maracuja', slug: 'suco-de-maracuja', name: 'Suco Natural de Maracujá', short: 'Maracujá', category: 'sucos',
    description: 'Maracujá da Chapada Diamantina (BA) com suco de maçã. Acidez viva e perfume tropical.',
    origin: 'Chapada Diamantina (BA)',
    ...img('suco-natural-de-maracuja'), imageTransparent: true,
    variants: [v1L('disponivel', 17400), v300('consulte', null)],
    source: `${PKG}; ${SITE}`, officialUrl: url('suco-natural-de-maracuja-mitto'), tone: '#C9C23A', heroFlavor: 'maracuja',
  },
  {
    id: 'tangerina', slug: 'suco-de-tangerina', name: 'Suco Natural de Tangerina', short: 'Tangerina', category: 'sucos',
    description: 'Suco de tangerina extraído a frio, do Vale do Caí (RS). Sabor intenso e refrescante.',
    origin: 'Vale do Caí (RS)',
    ...img('suco-natural-de-tangerina'), imageTransparent: true,
    variants: [v1L('sem-estoque', null), v300('sem-estoque', null)],
    source: `${PKG}; ${SITE}`, officialUrl: url('suco-natural-de-tangerina-mitto'), tone: '#E2632A', heroFlavor: 'tangerina',
  },
  {
    id: 'banana', slug: 'suco-de-banana', name: 'Suco Natural de Banana', short: 'Banana', category: 'sucos',
    description: 'Suco de banana do Litoral Norte de Santa Catarina. Doçura natural e textura macia.',
    origin: 'Litoral Norte de Santa Catarina',
    ...img('suco-natural-de-banana'), imageTransparent: true,
    variants: [v1L('sem-estoque', null), v300('sem-estoque', null)],
    source: `${PKG}; ${SITE}`, officialUrl: url('suco-natural-de-banana-mitto'), tone: '#E8CF6A',
  },
  {
    id: 'caju', slug: 'suco-de-caju', name: 'Suco Natural de Caju', short: 'Caju', category: 'sucos',
    description: 'Suco de caju integral extraído a frio, do Rio Grande do Norte. Sabor marcante e levemente adstringente.',
    origin: 'Rio Grande do Norte',
    ...img('suco-natural-de-caju'), imageTransparent: true,
    variants: [v1L('sem-estoque', null), v300('sem-estoque', null)],
    source: `${PKG}; ${SITE}`, officialUrl: url('suco-natural-de-caju-mitto'), tone: '#E9A23B',
  },
  {
    id: 'maca', slug: 'suco-de-maca', name: 'Suco Natural de Maçã', short: 'Maçã', category: 'sucos',
    description: 'Suco de maçã integral, da Serra Catarinense. Fresco, delicado e equilibrado.',
    origin: 'Serra Catarinense',
    ...img('suco-natural-de-maca'), imageTransparent: true,
    variants: [v300('disponivel', 15900), { ...v1L('consulte', null), photoDocumented: true }],
    source: `${PKG}; ${SITE}`, officialUrl: url('suco-natural-de-maca-mitto'), tone: '#D9C46A',
  },
  {
    id: 'pessego', slug: 'suco-de-pessego', name: 'Suco Natural de Pêssego', short: 'Pêssego', category: 'sucos',
    description: 'Suco de pêssego da Serra Gaúcha. Aroma suave e final aveludado.',
    origin: 'Serra Gaúcha',
    ...img('suco-natural-de-pessego'), imageTransparent: true,
    variants: [v1L('disponivel', 17400), v300('sem-estoque', null)],
    source: `${PKG}; ${SITE}`, officialUrl: url('suco-natural-de-pessego-mitto'), tone: '#F0A777',
  },
  {
    id: 'tomate', slug: 'suco-de-tomate', name: 'Suco Natural de Tomate', short: 'Tomate', category: 'sucos',
    description: 'Suco de tomate com flor de sal e vitamina C. Sem adição de açúcar, segundo o site oficial.',
    origin: null,
    ...img('suco-natural-de-tomate'), imageTransparent: true,
    variants: [v1L('disponivel', 17400), v300('consulte', null)],
    source: `${PKG}; ${SITE}`, officialUrl: url('suco-natural-de-tomate-mitto'), tone: '#C9442E',
  },
  {
    id: 'agua-de-coco', slug: 'agua-de-coco-integral', name: 'Água de Coco Integral', short: 'Água de coco', category: 'agua-de-coco',
    description: 'Água de coco integral extraída a frio. Pura, natural e refrescante.',
    origin: null,
    ...img('agua-de-coco-integral'), imageTransparent: true,
    variants: [v1L('disponivel', 17400), v300('consulte', null)],
    source: `${PKG}; ${SITE}`, officialUrl: url('agua-de-coco-integral-mitto'), tone: '#8FCFD9',
  },
  {
    id: 'soda-detox', slug: 'soda-natural-detox', name: 'Soda Natural Detox', short: 'Detox', category: 'sodas',
    description: 'Soda levemente gaseificada de limão, gengibre e maçã. Detox é o nome do sabor.',
    origin: null,
    ...img('soda-natural-mitto-detox-300ml-12-und'), imageTransparent: true,
    variants: [v300('disponivel', 39600, true)],
    source: `${PKG}; ${SITE}`, officialUrl: url('soda-natural-mitto-detox-300ml-12-und'), tone: '#B9C96A',
  },
  {
    id: 'soda-frutas-vermelhas', slug: 'soda-natural-frutas-vermelhas', name: 'Soda Natural Frutas Vermelhas', short: 'Frutas Vermelhas', category: 'sodas',
    description: 'Soda levemente gaseificada de morango, amora e framboesa.',
    origin: null,
    ...img('soda-natural-mitto-frutas-vermelhas-300ml-12-und'), imageTransparent: true,
    variants: [v300('disponivel', 39600, true)],
    source: `${PKG}; ${SITE}`, officialUrl: url('soda-natural-mitto-frutas-vermelhas-300ml-caixa-12-und'), tone: '#B8334A',
  },
  {
    id: 'soda-tropical', slug: 'soda-natural-tropical', name: 'Soda Natural Tropical', short: 'Tropical', category: 'sodas',
    description: 'Soda levemente gaseificada de manga, maracujá e maçã.',
    origin: null,
    ...img('soda-natural-mitto-tropical-300ml-caixa-12-und'), imageTransparent: true,
    variants: [v300('disponivel', 39600, true)],
    source: `${PKG}; ${SITE}`, officialUrl: url('soda-natural-mitto-tropical-300ml'), tone: '#F2A93B',
  },
  {
    id: 'cha-energia', slug: 'cha-para-ter-energia', name: 'Chá para Ter Energia', short: 'Chá Energia', category: 'chas',
    description: 'Chá de erva-mate com gengibre, canela e guaraná. Sem adição de açúcar, segundo o site oficial.',
    origin: null,
    ...img('cha-para-ter-energia'), imageTransparent: true,
    variants: [v1L('disponivel', 17400), v300('consulte', null)],
    source: `${PKG}; ${SITE}`, officialUrl: url('cha-para-ter-energia-mitto'), tone: '#7E8F4A',
  },
  {
    id: 'juice-protein', slug: 'mitto-juice-protein', name: 'Mitto Juice Protein', short: 'Juice Protein', category: 'proteica',
    description: 'Bebida pronta com proteína, nos sabores Uva, Laranja e Limão, segundo o site oficial.',
    origin: null,
    ...img('mitto-juice-protein'), imageTransparent: true,
    variants: [v300('disponivel', 23868, true)],
    source: `${PKG}; ${SITE}`, officialUrl: url('mitto-juice-protein'), tone: '#6D7FB8',
  },
];

/** Linhas citadas em materiais, sem packshot no pacote: não entram à venda nesta versão. */
export const LINES_TO_CONFIRM = [
  { name: 'Mitto Matte Lime & Ginger', note: 'Listado no site oficial (275 ml). Sem packshot no pacote: aguardando imagem e dados confirmados.' },
  { name: 'Tangerine & Ginger · Mango & Ginger', note: 'Citados em materiais institucionais; não encontrados no catálogo público.' },
  { name: 'Goiaba', note: 'Citado em materiais institucionais; não encontrado no catálogo público.' },
];

export const bySlug = (slug: string) => PRODUCTS.find((p) => p.slug === slug) ?? null;
// todas as superfícies (cards, busca, kit, carrinho, voo) usam o mesmo recorte transparente
for (const p of PRODUCTS) { p.image = `assets/packshots/${p.id}.webp`; p.imageSm = `assets/packshots/${p.id}-sm.webp`; }

export const byId = (id: string) => PRODUCTS.find((p) => p.id === id) ?? null;
export const categoryOf = (id: CategoryId) => CATEGORIES.find((c) => c.id === id)!;

/** variante inicial: a primeira com preço confirmado, senão a primeira listada */
export const defaultVariant = (p: Product) => p.variants.find((v) => v.boxPriceCents !== null && v.status === 'disponivel') ?? p.variants[0];
