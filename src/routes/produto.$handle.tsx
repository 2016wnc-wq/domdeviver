import { useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ChevronLeft, Loader2, Sparkles, ZoomIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { BagIcon } from "@/components/store/BagIcon";
import { useAddToCart } from "@/components/store/ProductCard";
import { FittingRoom } from "@/components/fitting/FittingRoom";
import { CATEGORIES, getMeta, MEASURE_LABELS } from "@/lib/catalog";
import { formatPrice, productQueryOptions } from "@/lib/shopify";
import { cn } from "@/lib/utils";
import { ProductImage } from "@/components/store/ProductImage";

export const Route = createFileRoute("/produto/$handle")({
  loader: async ({ context, params }) => {
    const p = await context.queryClient.ensureQueryData(productQueryOptions(params.handle));
    if (!p) throw notFound();
    return { product: p, title: p.node.title, description: p.node.description, image: p.node.images.edges[0]?.node.url };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Peça — Dom de Viver" }, { name: "robots", content: "noindex" }] };
    const t = `${loaderData.title} — Dom de Viver`;
    return {
      meta: [
        { title: t },
        { name: "description", content: loaderData.description.slice(0, 155) },
        { property: "og:title", content: t },
        { property: "og:description", content: loaderData.description.slice(0, 155) },
        { property: "og:type", content: "product" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(loaderData.image ? [{ property: "og:image", content: loaderData.image }, { name: "twitter:image", content: loaderData.image }] : []),
      ],
    };
  },
  component: ProductPage,
  notFoundComponent: () => (
    <div className="p-16 text-center">
      <p className="font-display text-2xl">Peça não encontrada</p>
      <Link to="/" className="mt-4 inline-block text-wine underline">Voltar ao brechó</Link>
    </div>
  ),
  errorComponent: () => <p className="p-16 text-center">Não foi possível carregar esta peça agora.</p>,
});

function ProductPage() {
  const { handle } = Route.useParams();
  const { data } = useSuspenseQuery({ ...productQueryOptions(handle), initialData: Route.useLoaderData().product });
  const product = data!;
  const meta = getMeta(product);
  const images = product.node.images.edges.map((e) => e.node);
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [fitting, setFitting] = useState(false);
  const { add, isLoading, inCart, available } = useAddToCart(product);
  const cat = CATEGORIES.find((c) => c.slug === meta.category);
  const measures = Object.entries(meta.measures);
  const img = images[active];
  const canFit = meta.fittingEnabled && !!meta.peca;
  const price = product.node.priceRange.minVariantPrice;

  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 lg:px-8 lg:py-10">
      {cat && (
        <Link to="/categoria/$slug" params={{ slug: cat.slug }} className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-wine">
          <ChevronLeft className="h-4 w-4" /> {cat.name}
        </Link>
      )}
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        <div>
          <button onClick={() => setZoom(true)} className="group relative block aspect-[4/5] w-full overflow-hidden rounded-3xl bg-muted shadow-soft" aria-label="Ampliar foto">
            <ProductImage src={img?.url} alt={img?.altText ?? product.node.title} priority />
            <span className="absolute bottom-3 right-3 flex items-center gap-1 rounded-full bg-card/90 px-3 py-1 text-xs font-semibold"><ZoomIn className="h-3.5 w-3.5" />Ampliar</span>
            {!available && <span className="absolute inset-0 flex items-center justify-center bg-background/60 font-script text-6xl font-bold text-wine">Vendido</span>}
          </button>
          {images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {images.map((im, i) => (
                <button key={im.url} onClick={() => setActive(i)} className={cn("h-20 w-16 shrink-0 overflow-hidden rounded-xl ring-2", i === active ? "ring-wine" : "ring-transparent")}>
                  <ProductImage src={im.url} alt={`Foto ${i + 1} de ${product.node.title}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div>
            <div className="flex flex-wrap gap-2 text-xs">
              {cat && <span className="rounded-full bg-rose-soft px-3 py-1 font-semibold text-wine">{cat.name}</span>}
              {meta.isNew && <span className="rounded-full bg-sky px-3 py-1 font-bold text-primary-foreground">Novidade</span>}
              <span className={cn("rounded-full px-3 py-1 font-semibold", available ? "bg-sage/30" : "bg-muted text-muted-foreground")}>{available ? "Disponível · peça única" : "Vendido"}</span>
            </div>
            <h1 className="mt-3 font-display text-3xl sm:text-4xl">{product.node.title}</h1>
            <p className="mt-2 text-2xl font-bold text-wine">{formatPrice(price.amount, price.currencyCode)}</p>
          </div>

          <dl className="grid grid-cols-2 gap-3 text-sm">
            {meta.size && <Info k="Tamanho da etiqueta" v={meta.size} />}
            {meta.brand && <Info k="Marca" v={meta.brand} />}
            {meta.tipo && <Info k="Tipo" v={meta.tipo} />}
          </dl>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button size="lg" className="hidden flex-1 rounded-full lg:inline-flex" onClick={add} disabled={!available || isLoading || inCart}>
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><BagIcon className="h-5 w-5" />{!available ? "Vendido" : inCart ? "Já está na sacola" : "Adicionar à sacola"}</>}
            </Button>
            {canFit && (
              <Button size="lg" variant="secondary" className="flex-1 rounded-full" onClick={() => setFitting((v) => !v)}>
                <Sparkles className="h-5 w-5" /> {fitting ? "Fechar provador" : "Experimentar no manequim 3D"}
              </Button>
            )}
          </div>

          <p className="leading-relaxed text-foreground/80">{product.node.description}</p>

          {measures.length > 0 && (
            <div className="rounded-3xl bg-card p-5 shadow-soft">
              <p className="font-display text-lg">Medidas reais da peça</p>
              <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                {measures.map(([k, v]) => (
                  <li key={k} className="flex justify-between gap-2 border-b border-border/60 pb-1">
                    <span className="text-muted-foreground">{MEASURE_LABELS[k]}</span>
                    <span className="font-semibold">{v} cm</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-muted-foreground">Busto, cintura e quadril em circunferência. O tamanho da etiqueta não garante as mesmas medidas de outra peça com a mesma numeração.</p>
            </div>
          )}
        </div>
      </div>

      {canFit && fitting && meta.peca && (
        <section className="mt-12">
          <h2 className="mb-6 font-display text-3xl">Provador virtual</h2>
          <FittingRoom garment={{ peca: meta.peca, measures: meta.measures }} defaultType={meta.category === "masculino" ? "masculino" : "feminino"} title={product.node.title} />
        </section>
      )}

      {/* Celular: preço e botão de compra sempre à mão no rodapé da tela. */}
      <div className="sticky bottom-0 z-30 -mx-4 mt-8 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-t border-border bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm lg:hidden">
        <div className="min-w-0">
          <p className="truncate text-xs text-muted-foreground">{product.node.title}</p>
          <p className="text-lg font-bold text-wine">{formatPrice(price.amount, price.currencyCode)}</p>
        </div>
        <Button size="lg" className="shrink-0 rounded-full" onClick={add} disabled={!available || isLoading || inCart}>
          {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><BagIcon className="h-5 w-5" />{!available ? "Vendido" : inCart ? "Já está na sacola" : "Adicionar à sacola"}</>}
        </Button>
      </div>

      <Dialog open={zoom} onOpenChange={setZoom}>
        <DialogContent className="max-w-3xl border-0 bg-background p-2">
          <DialogTitle className="sr-only">{product.node.title}</DialogTitle>
          <div className="aspect-[4/5] max-h-[85vh] overflow-hidden rounded-2xl"><ProductImage src={img?.url} alt={img?.altText ?? product.node.title} className="object-contain" priority /></div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Info({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-2xl bg-muted/70 px-3 py-2">
      <dt className="text-xs text-muted-foreground">{k}</dt>
      <dd className="font-semibold">{v}</dd>
    </div>
  );
}
