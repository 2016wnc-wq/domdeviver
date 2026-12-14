import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ProductGrid } from "@/components/store/ProductCard";
import { filterProducts } from "@/lib/catalog";
import { productsQueryOptions } from "@/lib/shopify";

export const Route = createFileRoute("/busca")({
  validateSearch: (s: Record<string, unknown>): { q?: string } => (typeof s["q"] === "string" && s["q"] ? { q: s["q"] } : {}),
  loader: ({ context }) => context.queryClient.ensureQueryData(productsQueryOptions),
  head: () => ({
    meta: [
      { title: "Buscar peças — Reutilize com Amor" },
      { name: "description", content: "Encontre roupas, calçados, bolsas e brinquedos no bazar virtual Reutilize com Amor." },
      { property: "og:title", content: "Buscar peças — Reutilize com Amor" },
      { property: "og:description", content: "Busque no bazar virtual." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SearchPage,
  errorComponent: () => <p className="p-16 text-center">Não foi possível carregar as peças agora.</p>,
});

function SearchPage() {
  const { q } = Route.useSearch();
  const { data } = useSuspenseQuery({ ...productsQueryOptions, initialData: Route.useLoaderData(), initialDataUpdatedAt: 0 });
  const results = filterProducts(data, q ? { q } : {});
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
      <h1 className="font-display text-3xl">{q ? <>Resultados para “{q}”</> : "Todas as peças"}</h1>
      <p className="mb-6 mt-1 text-sm text-muted-foreground">{results.length} peça{results.length !== 1 ? "s" : ""}</p>
      <ProductGrid products={results} />
    </div>
  );
}
