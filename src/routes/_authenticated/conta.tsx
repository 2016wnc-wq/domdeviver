import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { formatPrice } from "@/lib/shopify";
import { ORDER_STATUS } from "@/lib/orders";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useCartStore } from "@/stores/cartStore";
import { toast } from "sonner";
import { PixInfo } from "@/components/store/PixInfo";
import { orderCode } from "@/lib/pix";

export const Route = createFileRoute("/_authenticated/conta")({
  head: () => ({ meta: [{ title: "Minha conta — Dom de Viver" }, { name: "description", content: "Consulte seus dados e pedidos no brechó Dom de Viver." }, { property: "og:title", content: "Minha conta — Dom de Viver" }, { property: "og:description", content: "Consulte seus dados e pedidos no brechó Dom de Viver." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  validateSearch: (s: Record<string, unknown>): { pedido?: string } => (typeof s["pedido"] === "string" ? { pedido: s["pedido"] } : {}),
  component: ContaPage,
});

const input = "w-full rounded-xl border border-border bg-card px-4 py-2.5 outline-hidden focus:ring-2 focus:ring-ring";

function ContaPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [form, setForm] = useState({ nome: "", telefone: "", cpf: "" });
  const [locked, setLocked] = useState({ nome: false, telefone: false, cpf: false });
  const [isAdmin, setIsAdmin] = useState(false);
  const [orders, setOrders] = useState<Array<{ id: string; status: string; total: number; created_at: string; delivery_method: string; order_items: Array<{ title: string }> }>>([]);
  const { pedido } = Route.useSearch();

  useEffect(() => {
    void (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return;
      setEmail(data.user.email ?? "");
      const { data: p } = await supabase.from("profiles").select("nome, telefone, cpf").eq("id", data.user.id).maybeSingle();
      if (p) { setForm({ nome: p.nome, telefone: p.telefone, cpf: p.cpf }); setLocked({ nome: !!p.nome, telefone: !!p.telefone, cpf: !!p.cpf }); }
      const { data: r } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id).eq("role", "admin");
      setIsAdmin(!!r?.length);
      const { data: o } = await supabase.from("orders").select("id, status, total, created_at, delivery_method, order_items(title)").eq("user_id", data.user.id).order("created_at", { ascending: false });
      setOrders(o ?? []);
    })();
  }, []);

  const cancelOrder = async (id: string) => {
    if (!window.confirm("Cancelar este pedido? As peças voltam para a vitrine.")) return;
    const { error } = await supabase.rpc("cancel_my_order", { _order_id: id });
    if (error) return void toast.error("Não foi possível cancelar o pedido.");
    setOrders((os) => os.map((o) => (o.id === id ? { ...o, status: "cancelado_cliente" } : o)));
    void queryClient.invalidateQueries();
    toast.success("Pedido cancelado.");
  };

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await useCartStore.getState().resetCart().catch(() => undefined);
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <h1 className="font-display text-4xl">Minha conta</h1>
      <p className="mt-1 text-muted-foreground">{email}</p>
      {isAdmin && <Link to="/admin" className="mt-4 inline-block rounded-full bg-wine px-5 py-2.5 text-sm font-semibold text-primary-foreground">Abrir painel administrativo</Link>}
      {pedido && (() => {
        const o = orders.find((x) => x.id === pedido);
        return (
          <section className="mt-6 rounded-3xl border-2 border-wine bg-card p-5 shadow-soft">
            <p className="font-display text-2xl">Pedido concluído com sucesso!</p>
            {o && <p className="mt-1 text-sm">Pedido <b>#{orderCode(o.id)}</b> · Total <b className="text-wine">{formatPrice(o.total)}</b></p>}
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm">
              <li>Pague pelo Pix (QR Code ou copia e cola abaixo).</li>
              <li>Envie o comprovante pelo WhatsApp.</li>
              <li>Combinamos com você o ponto e o horário da retirada.</li>
            </ol>
            <p className="mt-2 text-xs text-muted-foreground">Suas peças ficam reservadas para você até a confirmação do pagamento.</p>
            {o && o.status === "aguardando_pagamento" && <div className="mt-4"><PixInfo order={{ id: o.id, total: o.total, items: o.order_items.map((i) => i.title), customer: form.nome }} /></div>}
          </section>
        );
      })()}
      {orders.length > 0 && (
        <section className="mt-8 space-y-3">
          <h2 className="font-display text-2xl">Meus pedidos</h2>
          {orders.map((o) => (
            <div key={o.id} className="rounded-3xl bg-card p-5 shadow-soft">
              <div className="flex items-center justify-between gap-2 text-sm"><span>#{orderCode(o.id)} · {new Date(o.created_at).toLocaleDateString("pt-BR")}</span><span className="rounded-full bg-rose-soft px-3 py-1 font-semibold text-wine">{ORDER_STATUS[o.status as keyof typeof ORDER_STATUS] ?? o.status}</span></div>
              <p className="mt-2 font-semibold">{o.order_items.map((i) => i.title).join(", ")}</p>
              <p className="text-sm text-muted-foreground">{o.delivery_method === "retirada" ? "Retirada em local combinado" : "Correios"} · {formatPrice(o.total)}</p>
              {o.status === "aguardando_pagamento" && (
                <div className="mt-3 space-y-3">
                  {o.id !== pedido && <PixInfo order={{ id: o.id, total: o.total, items: o.order_items.map((i) => i.title), customer: form.nome }} />}
                  <button onClick={() => void cancelOrder(o.id)} className="rounded-full border border-border px-4 py-2 text-sm font-semibold">Cancelar pedido</button>
                </div>
              )}
            </div>
          ))}
        </section>
      )}
      <form onSubmit={(e) => e.preventDefault()} className="mt-8 space-y-4 rounded-3xl bg-card p-6 shadow-soft">
        <label className="block text-sm font-semibold">Nome completo<input className={input} value={form.nome} disabled={!!locked.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} /></label>
        <label className="block text-sm font-semibold">Telefone<input className={input} value={form.telefone} disabled={!!locked.telefone} onChange={(e) => setForm({ ...form, telefone: e.target.value })} /></label>
        <label className="block text-sm font-semibold">CPF<input className={input} value={form.cpf} disabled={!!locked.cpf} onChange={(e) => setForm({ ...form, cpf: e.target.value })} /></label>
        <p className="text-xs text-muted-foreground">Nome, telefone e CPF informados no cadastro não podem ser alterados.</p>
      </form>
      <button onClick={signOut} className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-wine"><LogOut className="h-4 w-4" /> Sair da conta</button>
    </div>
  );
}
