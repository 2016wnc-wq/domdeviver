import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, MapPin, Truck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useCartStore } from "@/stores/cartStore";
import { formatPrice } from "@/lib/shopify";
import { ProductImage } from "@/components/store/ProductImage";

export const Route = createFileRoute("/_authenticated/checkout")({
  head: () => ({ meta: [{ title: "Finalizar compra — Reutilize com Amor" }, { name: "description", content: "Revise seu pedido e escolha como receber suas peças do bazar Reutilize com Amor." }, { property: "og:title", content: "Finalizar compra — Reutilize com Amor" }, { property: "og:description", content: "Revise seu pedido e escolha como receber suas peças do bazar Reutilize com Amor." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: CheckoutPage,
});

const input = "mt-1 w-full rounded-xl border border-border bg-card px-4 py-2.5 font-normal outline-hidden focus:ring-2 focus:ring-ring";
const PICKUP_AREAS = "Tijuca, Maracanã ou Praça da Bandeira";

function CheckoutPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { items, syncCart, clearCart } = useCartStore();
  const [step, setStep] = useState<1 | 2>(1);
  const [method, setMethod] = useState<"retirada" | "correios" | null>(null);
  const [pickupBy, setPickupBy] = useState<"Eu mesmo(a)" | "Motorista de aplicativo">("Eu mesmo(a)");
  const [addr, setAddr] = useState({ cep: "", rua: "", numero: "", complemento: "", bairro: "", cidade: "", uf: "" });
  const [busy, setBusy] = useState(false);
  const [frete, setFrete] = useState<{ cep: string; valor: number } | null>(null);
  const [quoting, setQuoting] = useState(false);
  const total = items.reduce((s, i) => s + parseFloat(i.price.amount), 0);

  useEffect(() => { void syncCart(); }, [syncCart]);

  const addrOk = addr.cep && addr.rua && addr.numero && addr.bairro && addr.cidade && addr.uf;
  const cepDigits = addr.cep.replace(/\D/g, "");
  const freteOk = frete !== null && frete.cep === cepDigits;
  const shipping = method === "correios" && frete && freteOk ? frete.valor : 0;
  const canReview = method === "retirada" || (method === "correios" && !!addrOk && freteOk);
  const quote = async () => {
    if (cepDigits.length !== 8) return void toast.error("Informe um CEP válido com 8 números.");
    setQuoting(true);
    const { data, error } = await supabase.rpc("shipping_quote", { _cep: cepDigits });
    setQuoting(false);
    if (error) return void toast.error("Não foi possível consultar o frete agora.");
    setFrete({ cep: cepDigits, valor: Number(data) });
  };

  const place = async () => {
    setBusy(true);
    const { data, error } = await supabase.rpc("place_order", {
      _product_ids: items.map((i) => i.variantId),
      _delivery: method!,
      _pickup_by: pickupBy,
      _address: method === "correios" ? addr : {},
    });
    setBusy(false);
    if (error) {
      toast.error(error.message.includes("vendidas") ? "Uma peça da sua sacola acabou de ser vendida." : "Não foi possível concluir o pedido agora.");
      void syncCart();
      return;
    }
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
          <button onClick={() => setMethod("retirada")} className={`flex w-full items-start gap-3 rounded-3xl border-2 bg-card p-5 text-left shadow-soft ${method === "retirada" ? "border-wine" : "border-transparent"}`}>
            <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-wine" />
            <div><p className="font-semibold">Retirar em local combinado</p></div>
          </button>
          {method === "retirada" && (
            <div className="rounded-3xl bg-rose-soft/50 p-5">
              <p className="text-sm font-semibold">Bairros para retirada</p>
              <p className="mt-1">{PICKUP_AREAS} — combinamos o ponto exato com você.</p>
              <p className="mt-4 text-sm font-semibold">Quem vai retirar?</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {(["Eu mesmo(a)", "Motorista de aplicativo"] as const).map((o) => (
                  <button key={o} onClick={() => setPickupBy(o)} className={`rounded-full border px-4 py-2 text-sm font-semibold ${pickupBy === o ? "border-wine bg-wine text-primary-foreground" : "border-border bg-card"}`}>{o}</button>
                ))}
              </div>
            </div>
          )}
          <button onClick={() => setMethod("correios")} className={`flex w-full items-start gap-3 rounded-3xl border-2 bg-card p-5 text-left shadow-soft ${method === "correios" ? "border-wine" : "border-transparent"}`}>
            <Truck className="mt-0.5 h-5 w-5 shrink-0 text-wine" />
            <div><p className="font-semibold">Receber pelos Correios</p><p className="text-sm text-muted-foreground">Os custos de transporte são de responsabilidade do consumidor.</p></div>
          </button>
          {method === "correios" && (
            <div className="grid grid-cols-2 gap-3 rounded-3xl bg-card p-5 shadow-soft">
              <label className="col-span-2 text-sm font-semibold sm:col-span-1">CEP<input className={input} value={addr.cep} onChange={(e) => setAddr({ ...addr, cep: e.target.value })} /></label>
              <label className="col-span-2 text-sm font-semibold">Rua<input className={input} value={addr.rua} onChange={(e) => setAddr({ ...addr, rua: e.target.value })} /></label>
              <label className="text-sm font-semibold">Número<input className={input} value={addr.numero} onChange={(e) => setAddr({ ...addr, numero: e.target.value })} /></label>
              <label className="text-sm font-semibold">Complemento<input className={input} value={addr.complemento} onChange={(e) => setAddr({ ...addr, complemento: e.target.value })} /></label>
              <label className="col-span-2 text-sm font-semibold">Bairro<input className={input} value={addr.bairro} onChange={(e) => setAddr({ ...addr, bairro: e.target.value })} /></label>
              <label className="text-sm font-semibold">Cidade<input className={input} value={addr.cidade} onChange={(e) => setAddr({ ...addr, cidade: e.target.value })} /></label>
              <label className="text-sm font-semibold">UF<input className={input} maxLength={2} value={addr.uf} onChange={(e) => setAddr({ ...addr, uf: e.target.value.toUpperCase() })} /></label>
              <div className="col-span-2 flex flex-wrap items-center gap-3 border-t border-border pt-3">
                <button type="button" onClick={quote} disabled={quoting} className="rounded-full border-2 border-wine px-5 py-2 text-sm font-semibold text-wine disabled:opacity-60">{quoting ? "Consultando..." : "Consultar frete"}</button>
                {frete && freteOk ? <p className="text-sm">Frete pelos Correios: <strong className="text-wine">{formatPrice(frete.valor)}</strong></p> : <p className="text-xs text-muted-foreground">Consulte o frete para continuar.</p>}
              </div>
            </div>
          )}
          <button disabled={!canReview} onClick={() => setStep(2)} className="w-full rounded-full bg-primary py-3 font-semibold text-primary-foreground disabled:opacity-50">Revisar pedido</button>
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
            {method === "correios" && <div className="flex justify-between"><span>Frete (Correios)</span><span>{formatPrice(shipping)}</span></div>}
            <div className="flex justify-between border-t border-border pt-3 text-lg font-bold"><span>Total a pagar</span><span className="text-wine">{formatPrice(total + shipping)}</span></div>
          </div>
          <div className="rounded-3xl bg-card p-5 text-sm shadow-soft">
            <p className="font-semibold">Recebimento</p>
            {method === "retirada" ? (
              <p className="mt-1">Retirada em local combinado ({PICKUP_AREAS}) — {pickupBy}</p>
            ) : (
              <>
                <p className="mt-1">Correios: {addr.rua}, {addr.numero} {addr.complemento} — {addr.bairro}, {addr.cidade}/{addr.uf} — CEP {addr.cep}</p>
                <p className="mt-1 text-muted-foreground">Os custos de transporte são de responsabilidade do consumidor.</p>
              </>
            )}
          </div>
          <p className="rounded-2xl bg-sky/15 p-4 text-sm">Ao confirmar, as peças ficam reservadas para você. Entraremos em contato para combinar o pagamento; o pedido é confirmado assim que o pagamento for recebido.</p>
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
