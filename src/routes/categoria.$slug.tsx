import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { X } from "lucide-react";
import { ProductGrid } from "@/components/store/ProductCard";
import { ClothesPattern } from "@/components/store/ClothesPattern";
import { availableOptions, CATEGORIES, EXTRA_TIPOS, filterProducts } from "@/lib/catalog";
import { productsQueryOptions } from "@/lib/shopify";
import { cn } from "@/lib/utils";

type Search = { tipo?: string; tam?: string; estado?: string };

export const Route = createFileRoute("/categoria/$slug")({
  validateSearch: (s: Record<string, unknown>): Search => {
    const out: Search = {};
    const str = (k: string) => (typeof s[k] === "string" && s[k] ? (s[k] as string) : undefined);
    const tipo = str("tipo"), estado = str("estado");
    const tam = typeof s["tam"] === "number" ? String(s["tam"]) : str("tam");
    if (tipo) out.tipo = tipo;
    if (tam) out.tam = tam;
    if (estado) out.estado = estado;
    return out;
  },
  loader: ({ context, params }) => {
    const cat = CATEGORIES.find((c) => c.slug === params.slug);
    if (!cat) throw notFound();
    return context.queryClient.ensureQueryData(productsQueryOptions);
  },
  head: ({ params }) => {
    const cat = CATEGORIES.find((c) => c.slug === params.slug);
    const name = cat?.name ?? "Categoria";
    return {
      meta: [
        { title: `${name} — Reutilize com Amor` },
        { name: "description", content: `${name}: ${cat?.tagline ?? "peças de segunda mão"} no bazar virtual Reutilize com Amor.` },
        { property: "og:title", content: `${name} — Reutilize com Amor` },
        { property: "og:description", content: cat?.tagline ?? "Bazar virtual" },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: CategoryPage,
  notFoundComponent: () => <p className="p-16 text-center">Categoria não encontrada.</p>,
  errorComponent: () => <p className="p-16 text-center">Não foi possível carregar as peças agora.</p>,
});

function Chip({ active, children, onClick }: { active: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button onClick={onClick} className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold transition-all active:scale-95", active ? "border-wine bg-wine text-primary-foreground" : "border-border bg-card hover:border-wine/50")}>
      {children}
    </button>
  );
}

function CategoryPage() {
  const { slug } = Route.useParams();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const cat = CATEGORIES.find((c) => c.slug === slug)!;
  const { data: products } = useSuspenseQuery(productsQueryOptions);
  const opts = availableOptions(products, cat.slug);
  const tam = search.tam ? search.tam.split(",") : [];
  const filtered = filterProducts(products, { ...search, tam }, cat.slug);
  // Todos os tamanhos oficiais da categoria ficam sempre visíveis.
  const sizes = cat.sizes;
  const isKids = cat.slug === "infantojuvenil";
  const isAdult = cat.slug === "feminino" || cat.slug === "masculino";
  const tipos = isAdult ? [...new Set([...opts.tipos, ...EXTRA_TIPOS])] : opts.tipos;
  const set = (patch: { [K in keyof Search]?: Search[K] | undefined }) =>
    navigate({
      to: ".",
      search: (prev) => {
        const next: Record<string, unknown> = { ...prev, ...patch };
        for (const k of Object.keys(next)) if (next[k] === undefined) delete next[k];
        return next as Search;
      },
      replace: true,
    });
  const toggleSize = (s: string) => {
    const next = isKids ? (tam.includes(s) ? tam.filter((x) => x !== s) : [...tam, s]) : tam.includes(s) ? [] : [s];
    set({ tam: next.length ? next.join(",") : undefined });
  };
  const hasFilters = Object.values(search).some((v) => v !== undefined);

  return (
    <div>
      <section className="relative overflow-hidden border-b border-border/60 py-10 text-center sm:py-14">
        <ClothesPattern className="absolute inset-x-0 top-1/2 -translate-y-1/2 opacity-20" offset={3} />
        <h1 className="relative font-display text-4xl sm:text-5xl">{cat.name}</h1>
        <p className="relative mt-2 text-muted-foreground">{cat.tagline}</p>
      </section>
      <div className="mx-auto max-w-7xl px-4 py-8 lg:px-8">
        <div className="space-y-4">
          {!isKids && (isAdult || tipos.length > 1) && (
            <FilterRow label="Tipo de peça">
              {tipos.map((t) => <Chip key={t} active={search.tipo === t} onClick={() => set({ tipo: search.tipo === t ? undefined : t })}>{t}</Chip>)}
            </FilterRow>
          )}
          {sizes.length > 0 && (
            <FilterRow label={isKids ? "Tamanho (pode escolher vários)" : "Tamanho"}>
              {sizes.map((s) => <Chip key={s} active={tam.includes(s)} onClick={() => toggleSize(s)}>{s}</Chip>)}
            </FilterRow>
          )}
          {opts.estados.length > 1 && (
            <FilterRow label="Estado de conservação">
              {opts.estados.map((e) => <Chip key={e} active={search.estado === e} onClick={() => set({ estado: search.estado === e ? undefined : e })}>{e}</Chip>)}
            </FilterRow>
          )}
          {hasFilters && (
            <Link to="/categoria/$slug" params={{ slug }} search={{}} className="inline-flex items-center gap-1 text-sm font-semibold text-wine">
              <X className="h-4 w-4" /> Limpar filtros
            </Link>
          )}
        </div>
        <p className="mb-4 mt-6 text-sm text-muted-foreground">{filtered.length} peça{filtered.length !== 1 ? "s" : ""}</p>
        <ProductGrid products={filtered} />
      </div>
    </div>
  );
}

function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
