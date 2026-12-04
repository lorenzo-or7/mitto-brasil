/**
 * Adaptador de catálogo. A interface fica estável para, no futuro, ler a API da loja atual
 * (WooCommerce, pela estrutura pública do site) sem trocar a UI. Hoje: dados locais em data/.
 */
import { PRODUCTS, bySlug, type Product } from '../data/products';

export interface CatalogService {
  list(): Promise<Product[]>;
  get(slug: string): Promise<Product | null>;
}

export const demoCatalog: CatalogService = {
  list: async () => PRODUCTS,
  get: async (slug) => bySlug(slug),
};
