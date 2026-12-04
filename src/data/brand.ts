/**
 * Marca, canais e links externos — um só lugar, configurável.
 * Fonte: materiais enviados pelo cliente + leitura pública de mittobrasil.com.br em 04/12/2026.
 * Itens marcados `confirm: true` precisam de validação do cliente antes de produção.
 */
export const BRAND = {
  name: 'Mitto Brasil',
  since: 2002,
  tagline: 'Bebidas integrais, feitas no Brasil para acompanhar todos os momentos.',
  headline: 'A natureza, em sua melhor versão.',
  description: 'Bebidas premium naturais, feitas com frutas de diferentes regiões do Brasil.',
  logo: {
    light: 'assets/brand/logo-light.webp',
    dark: 'assets/brand/logo-dark.webp',
    monogram: 'assets/brand/monograma.webp',
  },
};

export const LINKS = {
  store: 'https://mittobrasil.com.br/produtos/',
  storeHome: 'https://mittobrasil.com.br/',
  account: 'https://mittobrasil.com.br/minha-conta/',
  kitOfficial: 'https://mittobrasil.com.br/monte-seu-kit/',
  blogPost: 'https://mittobrasil.com.br/conheca-a-mitto-brasil/',
  blogBanner: 'https://mittobrasil.com.br/wp-content/uploads/2024/12/Banner-Colheita-Uva.webp',
  careers: 'https://mittobrasil.com.br/trabalhe-conosco/',
  instagram: 'https://www.instagram.com/mittobrasil/',
  instagramHandle: '@mittobrasil',
  whatsapp: 'https://wa.me/5519994960029',
  whatsappDisplay: '+55 19 99496-0029',
  or7: 'https://lorenzo-or7.github.io/',
  policies: {
    entrega: 'https://mittobrasil.com.br/politica-de-entrega/',
    'trocas-e-devolucoes': 'https://mittobrasil.com.br/politica-de-trocas-e-devolucoes/',
    privacidade: 'https://mittobrasil.com.br/politica-de-privacidade/',
    'termos-e-condicoes': 'https://mittobrasil.com.br/termos-e-condicoes/',
  } as Record<string, string>,
} as const;

/** Mensagem neutra para o WhatsApp, montada com encodeURIComponent; nada é enviado automaticamente. */
export function whatsappUrl(text?: string) {
  return text ? `${LINKS.whatsapp}?text=${encodeURIComponent(text)}` : LINKS.whatsapp;
}

export const COPYRIGHT_YEAR = new Date().getFullYear();
