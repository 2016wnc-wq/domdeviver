import type { ShopifyProduct } from "./shopify";

export type CategorySlug = "feminino" | "masculino" | "infantojuvenil" | "brinquedos";

export const CATEGORIES: Array<{
  slug: CategorySlug;
  name: string;
  tagline: string;
  sizes: string[];
}> = [
  { slug: "feminino", name: "Feminino", tagline: "Vestidos, blusas, saias e mais", sizes: ["PP", "P", "M", "G", "GG"] },
  { slug: "masculino", name: "Masculino", tagline: "Camisas, camisetas, bermudas e mais", sizes: ["PP", "P", "M", "G", "GG"] },
  { slug: "infantojuvenil", name: "Infantojuvenil", tagline: "Uma vitrine só, do 10 ao 16", sizes: ["10", "12", "13", "14", "16"] },
  { slug: "brinquedos", name: "Brinquedos", tagline: "Brincadeiras com nova história", sizes: [] },
];

/** Tipos de peça sempre oferecidos no filtro de Feminino e Masculino. */
export const EXTRA_TIPOS = ["Acessórios", "Sapatos"];

export const FOOTWEAR_SIZES = Array.from({ length: 25 }, (_, i) => String(i + 24));

export function isFootwear(tipo: string) {
  const normalized = tipo.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
  return /\b(sapatos?|sandalias?|sandalhas?|chinelos?|botas?|tenis|calcados?|sapatilhas?|rasteirinhas?|mocassins?|scarpins?|tamancos?|coturnos?|alpargatas?|pantufas?)\b/.test(normalized);
}

export function productSizes(category: string, tipo: string): string[] {
  return isFootwear(tipo) ? FOOTWEAR_SIZES : CATEGORIES.find((c) => c.slug === category)?.sizes ?? [];
}

export const MEASURE_LABELS: Record<string, string> = {
  busto: "Busto / Tórax",
  cintura: "Cintura",
  quadril: "Quadril",
  comprimento: "Comprimento",
  manga: "Comprimento da manga",
  ombros: "Largura dos ombros",
  entrepernas: "Entrepernas",
};

export interface ProductMeta {
  category: CategorySlug | null;
  tipo: string | null;
  estado: string | null;
  peca: string | null;
  isNew: boolean;
  featured: boolean;
  fittingEnabled: boolean;
  size: string | null;
  brand: string | null;
  measures: Record<string, number>;
}

/** Product details live in Shopify tags as "key:value" (e.g. "busto:92", "cat:feminino"). */
export function getMeta(p: ShopifyProduct): ProductMeta {
  const meta: ProductMeta = {
    category: null, tipo: null, estado: null, peca: null,
    isNew: false, featured: false, fittingEnabled: false,
    size: null, brand: p.node.vendor || null, measures: {},
  };
  for (const raw of p.node.tags) {
    const tag = raw.trim();
    const idx = tag.indexOf(":");
    if (idx < 0) {
      const t = tag.toLowerCase();
      if (t === "novidade") meta.isNew = true;
      if (t === "destaque") meta.featured = true;
      if (t === "provador") meta.fittingEnabled = true;
      continue;
    }
    const key = tag.slice(0, idx).toLowerCase();
    const value = tag.slice(idx + 1).trim();
    if (key === "cat") meta.category = value.toLowerCase() as CategorySlug;
    else if (key === "tipo") meta.tipo = value;
    else if (key === "estado") meta.estado = value;
    else if (key === "peca") meta.peca = value.toLowerCase();
    else if (key in MEASURE_LABELS) {
      const n = parseFloat(value);
      if (!Number.isNaN(n)) meta.measures[key] = n;
    }
  }
  const sizeOpt = p.node.options.find((o) => o.name.toLowerCase() === "tamanho");
  const size = sizeOpt?.values[0];
  if (size && size !== "Único" && size !== "Default Title") meta.size = size;
  return meta;
}

export interface CatalogFilters {
  tipo?: string;
  tam?: string[];
  estado?: string;
  q?: string;
}

export function filterProducts(products: ShopifyProduct[], f: CatalogFilters, category?: CategorySlug) {
  const q = f.q?.trim().toLowerCase();
  return products.filter((p) => {
    const m = getMeta(p);
    if (!p.node.availableForSale) return false;
    if (category && m.category !== category) return false;
    if (f.tipo && m.tipo !== f.tipo) return false;
    if (f.tam && f.tam.length > 0 && (!m.size || !f.tam.includes(m.size))) return false;
    if (f.estado && m.estado !== f.estado) return false;
    if (q) {
      const hay = [p.node.title, p.node.description, m.tipo, m.brand, m.category].join(" ").toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

/** Only filter options that match at least one available product. */
export function availableOptions(products: ShopifyProduct[], category?: CategorySlug) {
  const items = products.filter((p) => p.node.availableForSale && (!category || getMeta(p).category === category));
  const uniq = (arr: Array<string | null>) => [...new Set(arr.filter((x): x is string => !!x))].sort();
  const metas = items.map(getMeta);
  return {
    tipos: uniq(metas.map((m) => m.tipo)),
    sizes: uniq(metas.map((m) => m.size)),
    marcas: uniq(metas.map((m) => m.brand)),
    estados: uniq(metas.map((m) => m.estado)),
    maxPrice: Math.ceil(Math.max(0, ...items.map((p) => parseFloat(p.node.priceRange.minVariantPrice.amount)))),
  };
}

const plain = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Busca do painel: todas as palavras digitadas precisam aparecer no título, categoria, tipo ou tamanho (sem diferenciar acentos). */
export function filterBySearch<T extends { title: string; category: string; tipo?: string | null; tamanho?: string | null }>(items: T[], query: string): T[] {
  const words = plain(query).split(/\s+/).filter(Boolean);
  if (!words.length) return items;
  return items.filter((p) => {
    const text = plain([p.title, p.category, CATEGORIES.find((c) => c.slug === p.category)?.name ?? "", p.tipo ?? "", p.tamanho ?? ""].join(" "));
    return words.every((w) => text.includes(w));
  });
}
