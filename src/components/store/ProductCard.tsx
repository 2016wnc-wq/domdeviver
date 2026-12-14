import { Link, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getMeta } from "@/lib/catalog";
import { formatPrice, type ShopifyProduct } from "@/lib/shopify";
import { useCartStore } from "@/stores/cartStore";
import { BagIcon } from "./BagIcon";
import { ProductImage } from "./ProductImage";

export function useAddToCart(product: ShopifyProduct) {
  const addItem = useCartStore((s) => s.addItem);
  const isLoading = useCartStore((s) => s.isLoading);
  const inCart = useCartStore((s) => s.items.some((i) => i.product.node.id === product.node.id));
  const variant = product.node.variants.edges[0]?.node;
  const available = !!variant?.availableForSale;
  const navigate = useNavigate();
  const add = async () => {
    if (!variant) return;
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      toast.info("Entre na sua conta para colocar peças na sacola.", { position: "top-center" });
      return void navigate({ to: "/auth" });
    }
    try {
    await addItem({
      product,
      variantId: variant.id,
      variantTitle: variant.title,
      price: variant.price,
      quantity: 1,
      selectedOptions: variant.selectedOptions,
    });
    } catch (e) {
      return void toast.error(e instanceof Error ? e.message : "Não foi possível adicionar.", { position: "top-center" });
    }
    toast.success("Peça na sacola!", { description: "Efetivar a compra em até 30 minutos. Caso contrário, a mercadoria retornará para a vitrine", position: "top-center", duration: 7000 });
  };
  return { add, isLoading, inCart, available };
}

export function ProductCard({ product }: { product: ShopifyProduct }) {
  const meta = getMeta(product);
  const img = product.node.images.edges[0]?.node;
  const { add, isLoading, inCart, available } = useAddToCart(product);
  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl bg-card shadow-soft transition-all duration-500 hover:-translate-y-1 hover:shadow-lift">
      <Link to="/produto/$handle" params={{ handle: product.node.handle }} className="relative block aspect-[4/5] overflow-hidden bg-muted">
        <ProductImage src={img?.url} alt={img?.altText ?? product.node.title} className="transition-transform duration-700 group-hover:scale-105" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {meta.isNew && <span className="rounded-full bg-sky px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-primary-foreground">Novidade</span>}
          {meta.fittingEnabled && (
            <span className="flex items-center gap-1 rounded-full bg-card/90 px-2.5 py-1 text-[11px] font-bold text-wine"><Sparkles className="h-3 w-3" />Provador 3D</span>
          )}
        </div>
        {!available && <span className="absolute inset-0 flex items-center justify-center bg-background/60 font-script text-4xl font-bold text-wine">Vendido</span>}
      </Link>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="truncate">{meta.brand ?? "Garimpo"}</span>
          {meta.size && <span className="shrink-0 rounded-full border border-border px-2 py-0.5 font-semibold text-foreground">Tam. {meta.size}</span>}
        </div>
        <Link to="/produto/$handle" params={{ handle: product.node.handle }} className="font-display text-lg leading-snug hover:text-wine">
          {product.node.title}
        </Link>
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <span className="text-lg font-bold text-wine">{formatPrice(product.node.priceRange.minVariantPrice.amount, product.node.priceRange.minVariantPrice.currencyCode)}</span>
          <Button size="sm" variant={inCart ? "secondary" : "default"} className="rounded-full transition-transform active:scale-95" onClick={add} disabled={!available || isLoading || inCart}>
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><BagIcon className="h-4 w-4" />{inCart ? "Na sacola" : "Adicionar"}</>}
          </Button>
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products }: { products: ShopifyProduct[] }) {
  if (products.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-border bg-card/60 p-10 text-center text-muted-foreground">
        Nenhuma peça encontrada por aqui ainda.
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
      {products.map((p) => <ProductCard key={p.node.id} product={p} />)}
    </div>
  );
}
