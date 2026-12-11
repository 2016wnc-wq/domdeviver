import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ArrowRight, Loader2, Trash2 } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { useCartStore } from "@/stores/cartStore";
import { formatPrice } from "@/lib/shopify";
import { BagIcon } from "./BagIcon";

export function CartDrawer() {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const { items, isLoading, isSyncing, removeItem, syncCart } = useCartStore();
  const totalItems = items.reduce((s, i) => s + i.quantity, 0);
  const totalPrice = items.reduce((s, i) => s + parseFloat(i.price.amount) * i.quantity, 0);

  useEffect(() => {
    if (isOpen) void syncCart();
  }, [isOpen, syncCart]);

  const handleCheckout = () => {
    setIsOpen(false);
    void navigate({ to: "/checkout" });
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" className="relative h-14 w-14 p-0 text-wine hover:bg-rose-soft [&_svg]:size-11" aria-label="Abrir sacola">
          <BagIcon className="h-11 w-11" />
          {totalItems > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-rose text-[11px] font-bold text-primary-foreground">
              {totalItems}
            </span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="flex h-full w-full flex-col bg-background sm:max-w-md">
        <SheetHeader className="shrink-0 border-b border-border pb-4 text-left">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-soft text-wine">
              <BagIcon className="h-7 w-7" />
            </span>
            <div>
              <SheetTitle className="font-script text-3xl font-bold text-wine">Sua sacola</SheetTitle>
              <SheetDescription>
                {totalItems === 0 ? "Sua sacola está vazia" : `${totalItems} peça${totalItems !== 1 ? "s" : ""} escolhida${totalItems !== 1 ? "s" : ""} com amor`}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col pt-4">
          {items.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center text-center text-muted-foreground">
              <BagIcon className="mb-3 h-14 w-14 text-rose" />
              <p>Que tal garimpar uma peça especial?</p>
            </div>
          ) : (
            <>
              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div key={item.variantId} className="grid grid-cols-[4rem_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-card p-2 shadow-soft">
                    <div className="h-16 w-16 overflow-hidden rounded-xl bg-muted">
                      {item.product.node.images.edges[0]?.node && (
                        <img src={item.product.node.images.edges[0].node.url} alt={item.product.node.title} className="h-full w-full object-cover" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h4 className="truncate font-semibold">{item.product.node.title}</h4>
                      <p className="text-xs text-muted-foreground">Tam. {item.selectedOptions.map((o) => o.value).join(" • ")}</p>
                      <p className="font-bold text-wine">{formatPrice(item.price.amount, item.price.currencyCode)}</p>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => removeItem(item.variantId)} aria-label="Remover">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
              <div className="shrink-0 space-y-4 border-t border-border pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-lg font-semibold">Total</span>
                  <span className="text-xl font-bold text-wine">{formatPrice(totalPrice, items[0]?.price.currencyCode)}</span>
                </div>
                <Button onClick={handleCheckout} size="lg" className="w-full rounded-full" disabled={isLoading || isSyncing}>
                  {isLoading || isSyncing ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Finalizar compra<ArrowRight className="ml-2 h-4 w-4" /></>}
                </Button>
                <p className="text-center text-xs text-muted-foreground">Pagamento seguro. Peças únicas são reservadas ao concluir o pedido.</p>
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
