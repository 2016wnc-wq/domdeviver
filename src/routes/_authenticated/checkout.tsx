import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, MapPin } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useCartStore } from "@/stores/cartStore";
import { cartTotal } from "@/lib/cartHold";
import { formatPrice } from "@/lib/shopify";
import { ProductImage } from "@/components/store/ProductImage";

export const Route = createFileRoute("/_authenticated/checkout")({
  head: () => ({ meta: [{ title: "Finalizar compra — Dom de Viver" }, { name: "description", content: "Revise seu pedido e escolha como receber suas peças do brechó Dom de Viver." }, { property: "og:title", content: "Finalizar compra — Dom de Viver" }, { property: "og:description", content: "Revise seu pedido e escolha como receber suas peças do brechó Dom de Viver." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: CheckoutPage,
});

const input = "mt-1 w-full rounded-xl border border-border bg-card px-4 py-2.5 font-normal outline-hidden focus:ring-2 focus:ring-ring";

function CheckoutPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { items, syncCart, clearCart, priceChanged } = useCartStore();
  const [step, setStep] = useState<1 | 2>(1);
  const method = "retirada" as const;
  const [PICKUP_AREAS, setAreas] = useState("");
  const [pickupBy, setPickupBy] = useState<"Eu mesmo(a)" | "Motorista de aplicativo">("Eu mesmo(a)");
  const [busy, setBusy] = useState(false);
  const total = cartTotal(items);

  useEffect(() => { void syncCart(); }, [syncCart]);
  useEffect(() => { void supabase.from("store_settings").select("pickup_areas").eq("id", 1).maybeSingle().then(({ data }) => setAreas(data?.pickup_areas ?? "")); }, []);


  const place = async () => {
    setBusy(true);
    // Confere o preço atual antes de criar o pedido: o total revisado é o mesmo do Pix.
    const changed = await syncCart();
    const current = useCartStore.getState().items;
    if (changed || current.length !== items.length) {
      setBusy(false);
      toast.info(current.length ? "Sua sacola foi atualizada. Confira o novo total e confirme de novo." : "As peças da sua sacola não estão mais disponíveis.");
      return;
    }
    const { data, error } = await supabase.rpc("place_order", {
      _product_ids: current.map((i) => i.variantId),
      _delivery: method,
      _pickup_by: pickupBy,
      _address: {},
      _expected_items_total: cartTotal(current),
    });
    if (error) {
      await syncCart();
      setBusy(false);
      toast.error(error.message.includes("valor alterado") ? "O valor ou a disponibilidade de uma peça mudou. Confira o total e confirme de novo." : error.message.includes("vendidas") ? "Uma peça da sua sacola acabou de ser vendida." : "Não foi possível concluir o pedido agora.");
      return;
    }
    setBusy(false);
    clearCart();
    await qc.invalidateQueries();
    toast.success("Pedido feito com amor!");
    void navigate({ to: "/conta", search: { pedido: String(data) } });
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="font-display text-3xl">Sua sacola está vazia</h1>
        <Link to="/" className="mt-6 inline-block rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground">Voltar às vitrines</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-4xl">Finalizar compra</h1>
      <p className="mt-1 text-sm text-muted-foreground">Passo {step} de 2 — {step === 1 ? "forma de recebimento" : "revisão do pedido"}</p>

      {step === 1 && (
        <div className="mt-6 space-y-4">
          <div className="flex w-full items-start gap-3 rounded-3xl border-2 border-wine bg-card p-5 text-left shadow-soft">
            <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-wine" />
            <div><p className="font-semibold">Retirar em local combinado</p></div>
          </div>
          {(
            <div className="rounded-3xl bg-rose-soft/50 p-5">
              <p className="text-sm font-semibold">Bairros para retirada</p>
              <p className="mt-1">{PICKUP_AREAS || "A combinar"} — combinamos o ponto exato com você.</p>
              <p className="mt-4 text-sm font-semibold">Quem vai retirar?</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {(["Eu mesmo(a)", "Motorista de aplicativo"] as const).map((o) => (
                  <button key={o} onClick={() => setPickupBy(o)} className={`rounded-full border px-4 py-2 text-sm font-semibold ${pickupBy === o ? "border-wine bg-wine text-primary-foreground" : "border-border bg-card"}`}>{o}</button>
                ))}
              </div>
            </div>
          )}
          <button onClick={() => setStep(2)} className="w-full rounded-full bg-primary py-3 font-semibold text-primary-foreground disabled:opacity-50">Revisar pedido</button>
        </div>
      )}

      {step === 2 && (
        <div className="mt-6 space-y-4">
          <div className="space-y-3 rounded-3xl bg-card p-5 shadow-soft">
            {items.map((i) => (
              <div key={i.variantId} className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-3">
                <div className="h-14 w-14 overflow-hidden rounded-xl"><ProductImage src={i.product.node.images.edges[0]?.node.url} alt={i.product.node.title} /></div>
                <p className="truncate font-semibold">{i.product.node.title}</p>
                <p className="font-bold text-wine">{formatPrice(i.price.amount)}</p>
              </div>
            ))}
            <div className="flex justify-between border-t border-border pt-3"><span>Total das peças</span><span>{formatPrice(total)}</span></div>
            <div className="flex justify-between border-t border-border pt-3 text-lg font-bold"><span>Total a pagar</span><span className="text-wine">{formatPrice(total)}</span></div>
          </div>
          <div className="rounded-3xl bg-card p-5 text-sm shadow-soft">
            <p className="font-semibold">Recebimento</p>
            <p className="mt-1">Retirada em local combinado ({PICKUP_AREAS || "a combinar"}) — {pickupBy}</p>
          </div>
          {priceChanged && <p role="status" className="rounded-2xl bg-rose-soft p-4 text-sm font-semibold text-wine">O valor de uma peça da sua sacola foi atualizado pela loja. Confira o novo total.</p>}
          <p className="rounded-2xl bg-sky/15 p-4 text-sm">Ao confirmar, as peças ficam reservadas para você. Na próxima tela você verá o QR Code Pix com o valor exato e o botão para enviar o comprovante pelo WhatsApp.</p>
          <div className="flex gap-3">
            <button onClick={() => setStep(1)} className="flex-1 rounded-full border border-border py-3 font-semibold">Voltar</button>
            <button disabled={busy} onClick={place} className="flex-[2] rounded-full bg-primary py-3 font-semibold text-primary-foreground disabled:opacity-60">
              {busy ? <Loader2 className="mx-auto h-5 w-5 animate-spin" /> : "Confirmar pedido"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
