// Catálogo do brechó vem do Lovable Cloud (tabela products). O formato "ShopifyProduct"
// foi mantido para não mudar as vitrines, filtros e página de produto.
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { chunk, SIGN_BATCH } from "@/lib/imageBatch";

export type ProductRow = Tables<"products">;

export interface ShopifyProduct {
  node: {
    id: string;
    title: string;
    description: string;
    handle: string;
    vendor: string;
    productType: string;
    tags: string[];
    createdAt: string;
    availableForSale: boolean;
    priceRange: { minVariantPrice: { amount: string; currencyCode: string } };
    images: { edges: Array<{ node: { url: string; altText: string | null } }> };
    variants: {
      edges: Array<{
        node: {
          id: string;
          title: string;
          price: { amount: string; currencyCode: string };
          availableForSale: boolean;
          selectedOptions: Array<{ name: string; value: string }>;
        };
      }>;
    };
    options: Array<{ name: string; values: string[] }>;
  };
}

export const IMAGE_BUCKET = "product-images";

/**
 * Fotos da vitrine: links temporários pedidos com a chave pública. As regras do
 * armazenamento só liberam fotos de peças não arquivadas, então funciona em qualquer hospedagem.
 */
export async function resolveImageUrls(paths: string[]): Promise<Record<string, string>> {
  const map: Record<string, string> = {};
  for (const p of paths) if (/^https?:\/\//.test(p)) map[p] = p;
  const stored = [...new Set(paths.filter((p) => !/^https?:\/\//.test(p)))];
  const signed = await Promise.all(
    chunk(stored, SIGN_BATCH).map((part) => supabase.storage.from(IMAGE_BUCKET).createSignedUrls(part, 60 * 60 * 24)),
  );
  for (const { data } of signed) for (const d of data ?? []) if (d.path && d.signedUrl) map[d.path] = d.signedUrl;
  return map;
}

/** Painel: administradores assinam direto (inclui fotos recém-enviadas). */
export async function resolveAdminImageUrls(paths: string[]): Promise<Record<string, string>> {
  const stored = [...new Set(paths.filter((p) => !/^https?:\/\//.test(p)))];
  const map: Record<string, string> = {};
  for (const p of paths) if (/^https?:\/\//.test(p)) map[p] = p;
  if (stored.length) {
    const { data } = await supabase.storage.from(IMAGE_BUCKET).createSignedUrls(stored, 60 * 60 * 24);
    for (const d of data ?? []) if (d.path && d.signedUrl) map[d.path] = d.signedUrl;
  }
  return map;
}

export function rowToProduct(r: ProductRow, urls: Record<string, string>): ShopifyProduct {
  const tags = [
    `cat:${r.category}`,
    r.tipo && `tipo:${r.tipo}`,
    r.estado && `estado:${r.estado}`,
    r.peca && `peca:${r.peca}`,
    r.novidade && "novidade",
    r.destaque && "destaque",
    r.provador && "provador",
    ...Object.entries((r.measures ?? {}) as Record<string, number>).map(([k, v]) => `${k}:${v}`),
  ].filter((t): t is string => !!t);
  const available = r.status === "disponivel" && !r.archived;
  const price = { amount: String(r.price), currencyCode: "BRL" };
  const size = r.tamanho || "Único";
  return {
    node: {
      id: r.id,
      title: r.title,
      description: r.description,
      handle: r.handle,
      vendor: "",
      productType: r.tipo ?? "",
      tags,
      createdAt: r.created_at,
      availableForSale: available,
      priceRange: { minVariantPrice: price },
      images: { edges: r.images.map((p) => ({ node: { url: urls[p] ?? (/^https?:\/\//.test(p) ? p : ""), altText: r.title } })) },
      variants: { edges: [{ node: { id: r.id, title: size, price, availableForSale: available, selectedOptions: [{ name: "Tamanho", value: size }] } }] },
      options: [{ name: "Tamanho", values: [size] }],
    },
  };
}

export async function fetchProducts(): Promise<ShopifyProduct[]> {
  const { data, error } = await supabase
    .from("products").select("*").eq("archived", false).neq("status", "vendido")
    .order("created_at", { ascending: false });
  if (error) throw error;
  // Peças na sacola de outra pessoa ficam fora da vitrine por até 30 minutos.
  let held = new Set<string>();
  if (typeof window !== "undefined") {
    const { holdToken } = await import("@/lib/cartHold");
    const { data: h } = await supabase.rpc("held_product_ids", { _token: holdToken() });
    held = new Set((h ?? []) as string[]);
  }
  const rows = (data ?? []).filter((r) => !held.has(r.id));
  const urls = await resolveImageUrls(rows.flatMap((r) => r.images));
  return rows.map((r) => rowToProduct(r, urls));
}

export async function fetchProduct(handle: string): Promise<ShopifyProduct | null> {
  const { data, error } = await supabase.from("products").select("*").eq("handle", handle).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return rowToProduct(data, await resolveImageUrls(data.images));
}

export const productsQueryOptions = {
  queryKey: ["products"] as const,
  queryFn: fetchProducts,
  staleTime: 60_000,
};

export const productQueryOptions = (handle: string) => ({
  queryKey: ["product", handle] as const,
  queryFn: () => fetchProduct(handle),
  staleTime: 60_000,
});

export function formatPrice(amount: string | number, currencyCode = "BRL") {
  const n = typeof amount === "string" ? parseFloat(amount) : amount;
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: currencyCode }).format(n);
}
