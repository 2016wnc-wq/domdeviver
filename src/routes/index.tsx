import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, Heart, PackageCheck, Ruler, Search, ShieldCheck } from "lucide-react";
import { ClothesIcon, ClothesPattern } from "@/components/store/ClothesPattern";
import { ProductGrid } from "@/components/store/ProductCard";
import { Reveal } from "@/components/store/Reveal";
import { CATEGORIES, getMeta, type CategorySlug } from "@/lib/catalog";
import { productsQueryOptions } from "@/lib/shopify";
import { cn } from "@/lib/utils";
import logo from "@/assets/logo.jpg.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Reutilize com Amor — Bazar Virtual de Peças com História" },
      { name: "description", content: "Garimpe roupas femininas, masculinas, infantojuvenis, brinquedos, bolsas e calçados de segunda mão com medidas reais e provador 3D." },
      { property: "og:title", content: "Reutilize com Amor — Bazar Virtual" },
      { property: "og:description", content: "Peças selecionadas com carinho, medidas reais e provador virtual 3D." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(productsQueryOptions),
  component: Index,
});

const CAT_STYLE: Record<CategorySlug, { bg: string; icon: string; tone: string; icons: [string, string] }> = {
  feminino: { bg: "bg-rose-soft", icon: "dress", tone: "text-wine", icons: ["blouse", "bag"] },
  masculino: { bg: "bg-sky-soft", icon: "shirt", tone: "text-secondary-foreground", icons: ["pants", "shoe"] },
  infantojuvenil: { bg: "bg-cream", icon: "tshirt", tone: "text-sky", icons: ["shorts", "heart"] },
  brinquedos: { bg: "bg-gold/25", icon: "heart", tone: "text-wine", icons: ["hanger", "bag"] },
};

function Index() {
  const { data: products } = useSuspenseQuery({ ...productsQueryOptions, initialData: Route.useLoaderData(), initialDataUpdatedAt: 0 });
  const available = products.filter((p) => p.node.availableForSale);
  const novidades = available.filter((p) => getMeta(p).isNew).slice(0, 8);
  const destaques = available.filter((p) => getMeta(p).featured).slice(0, 8);
  const recentes = available.slice(0, 8);

  return (
    <>
      {/* Entrada */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-around opacity-70">
          <ClothesPattern />
          <ClothesPattern reverse offset={5} className="opacity-60" />
          <ClothesPattern offset={9} />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,var(--background)_35%,transparent_75%)]" />
        <div className="relative mx-auto flex max-w-5xl flex-col items-center px-4 pb-10 pt-8 text-center sm:pb-16 sm:pt-12">
          <img
            src={logo.url}
            alt="Reutilize com Amor — Bazar Virtual"
            fetchPriority="high"
            className="animate-rise h-56 w-56 rounded-[2.5rem] object-cover shadow-lift sm:h-72 sm:w-72"
          />
          <p className="animate-rise mt-6 max-w-md text-base text-foreground/80 [animation-delay:200ms] sm:text-lg">
            Peças com história, escolhidas uma a uma — com medidas reais e todo o carinho de um bazar.
          </p>
          <div className="animate-rise mt-6 flex flex-wrap justify-center gap-3 [animation-delay:350ms]">
            <a href="#novidades" className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lift">
              Começar o garimpo <ArrowRight className="h-4 w-4" />
            </a>
            <Link to="/busca" search={{ q: "" }} className="inline-flex items-center gap-2 rounded-full border border-wine/30 bg-card/80 px-6 py-3 font-semibold text-wine transition-all hover:-translate-y-0.5">
              <Search className="h-4 w-4" /> Ver tudo
            </Link>
          </div>
        </div>
      </section>

      {/* Categorias */}
      <section className="mx-auto max-w-7xl px-4 lg:px-8">
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {CATEGORIES.map((c, i) => {
            const st = CAT_STYLE[c.slug];
            return (
              <Reveal key={c.slug} delay={i * 90}>
                <Link
                  to="/categoria/$slug"
                  params={{ slug: c.slug }}
                  className={cn("group relative flex h-40 flex-col justify-end overflow-hidden rounded-3xl p-4 shadow-soft transition-all duration-500 hover:-translate-y-1 hover:shadow-lift sm:h-52 sm:p-6", st.bg)}
                >
                  <ClothesIcon name={st.icon} className={cn("absolute right-3 top-3 h-16 w-16 sm:h-24 sm:w-24", st.tone)} />
                  <ClothesIcon name={st.icons[0]} className={cn("absolute right-20 top-10 h-8 w-8 opacity-40 sm:right-28", st.tone)} />
                  <ClothesIcon name={st.icons[1]} className={cn("absolute right-6 top-24 h-7 w-7 opacity-30 sm:top-32", st.tone)} />
                  <h3 className="relative font-display text-xl sm:text-2xl">{c.name}</h3>
                  <p className="relative flex items-center gap-1 text-xs text-foreground/70 sm:text-sm">
                    {c.tagline} <ArrowRight className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-1" />
                  </p>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* Apresentação */}
      <Reveal className="mx-auto mt-20 max-w-3xl px-6 text-center">
        <Heart className="mx-auto h-6 w-6 fill-rose text-rose" />
        <h2 className="mt-3 font-display text-3xl sm:text-4xl">Um bazar feito com <span className="font-script text-5xl text-wine">amor</span></h2>
        <p className="mt-4 text-foreground/75">
          Cada peça é escolhida, conferida, medida e fotografada com cuidado. Aqui as roupas ganham uma nova chance — e você
          leva estilo com consciência, para todas as idades e estilos.
        </p>
      </Reveal>

      <Showcase id="novidades" title="Novidades" subtitle="Acabaram de chegar ao bazar" products={novidades} />
      <Showcase title="Em destaque" subtitle="Garimpos que merecem um olhar especial" products={destaques} />
      <Showcase title="Adicionados recentemente" subtitle="As últimas peças do nosso cabide" products={recentes} />

      {/* Como comprar */}
      <section className="mx-auto mt-24 max-w-7xl px-4 lg:px-8">
        <Reveal className="rounded-[2.5rem] bg-card p-6 shadow-soft sm:p-12">
          <h2 className="text-center font-display text-3xl">Como comprar</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Search, t: "Garimpe", d: "Navegue pelas categorias e use os filtros de tamanho." },
              { icon: Ruler, t: "Confira as medidas", d: "Toda peça tem medidas reais. Algumas têm provador 3D." },
              { icon: ShieldCheck, t: "Pague com segurança", d: "Finalize na sacola com pagamento protegido." },
              { icon: PackageCheck, t: "Receba em casa", d: "Embalamos com carinho e enviamos para você." },
            ].map((s, i) => (
              <div key={s.t} className="text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-soft text-wine"><s.icon className="h-6 w-6" /></span>
                <p className="mt-3 font-script text-2xl font-bold text-wine">{i + 1}. {s.t}</p>
                <p className="mt-1 text-sm text-muted-foreground">{s.d}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </section>
    </>
  );
}

function Showcase({ id, title, subtitle, products }: { id?: string; title: string; subtitle: string; products: Parameters<typeof ProductGrid>[0]["products"] }) {
  return (
    <section id={id} className="mx-auto mt-20 max-w-7xl scroll-mt-24 px-4 lg:px-8">
      <Reveal>
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl">{title}</h2>
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          </div>
          <ClothesIcon name="hanger" className="hidden h-10 w-10 text-rose sm:block" />
        </div>
        <ProductGrid products={products} />
      </Reveal>
    </section>
  );
}
