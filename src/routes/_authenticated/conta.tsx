import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { formatPrice } from "@/lib/shopify";
import { ORDER_STATUS } from "@/lib/orders";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { normalizePhone } from "@/lib/validation";

export const Route = createFileRoute("/_authenticated/conta")({
  head: () => ({ meta: [{ title: "Minha conta — Reutilize com Amor" }, { name: "description", content: "Consulte seus dados e pedidos no bazar Reutilize com Amor." }, { property: "og:title", content: "Minha conta — Reutilize com Amor" }, { property: "og:description", content: "Consulte seus dados e pedidos no bazar Reutilize com Amor." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  validateSearch: (s: Record<string, unknown>): { pedido?: string } => (typeof s["pedido"] === "string" ? { pedido: s["pedido"] } : {}),
  component: ContaPage,
});

const input = "w-full rounded-xl border border-border bg-card px-4 py-2.5 outline-hidden focus:ring-2 focus:ring-ring";

function ContaPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [userId, setUserId] = useState("");
  const [form, setForm] = useState({ nome: "", telefone: "", cpf: "" });
  const [locked, setLocked] = useState({ nome: false, telefone: false, cpf: false });
  const [saving, setSaving] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [orders, setOrders] = useState<Array<{ id: string; status: string; total: number; created_at: string; delivery_method: string; order_items: Array<{ title: string }> }>>([]);
  const { pedido } = Route.useSearch();

  useEffect(() => {
    void (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return;
      setEmail(data.user.email ?? "");
      setUserId(data.user.id);
      const { data: p } = await supabase.from("profiles").select("nome, telefone, cpf").eq("id", data.user.id).maybeSingle();
      if (p) { setForm({ nome: p.nome, telefone: p.telefone, cpf: p.cpf }); setLocked({ nome: !!p.nome, telefone: !!p.telefone, cpf: !!p.cpf }); }
      const { data: r } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id).eq("role", "admin");
      setIsAdmin(!!r?.length);
      const { data: o } = await supabase.from("orders").select("id, status, total, created_at, delivery_method, order_items(title)").eq("user_id", data.user.id).order("created_at", { ascending: false });
      setOrders(o ?? []);
    })();
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const { error } = await supabase.from("profiles").upsert({ id: userId, ...form, telefone: normalizePhone(form.telefone), updated_at: new Date().toISOString() });
    setSaving(false);
    if (error) toast.error(error.code === "23505" ? "Este telefone já está vinculado a outra conta. Informe um telefone diferente." : "Não foi possível salvar agora.");
    else toast.success("Dados salvos com carinho!");
  };

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <h1 className="font-display text-4xl">Minha conta</h1>
      <p className="mt-1 text-muted-foreground">{email}</p>
      {isAdmin && <Link to="/admin" className="mt-4 inline-block rounded-full bg-wine px-5 py-2.5 text-sm font-semibold text-primary-foreground">Abrir painel administrativo</Link>}
      {pedido && <p className="mt-6 rounded-2xl bg-sky/15 p-4 text-sm">Pedido recebido! Suas peças estão reservadas e entraremos em contato para combinar o pagamento.</p>}
      {orders.length > 0 && (
        <section className="mt-8 space-y-3">
          <h2 className="font-display text-2xl">Meus pedidos</h2>
          {orders.map((o) => (
            <div key={o.id} className="rounded-3xl bg-card p-5 shadow-soft">
              <div className="flex items-center justify-between gap-2 text-sm"><span>{new Date(o.created_at).toLocaleDateString("pt-BR")}</span><span className="rounded-full bg-rose-soft px-3 py-1 font-semibold text-wine">{ORDER_STATUS[o.status] ?? o.status}</span></div>
              <p className="mt-2 font-semibold">{o.order_items.map((i) => i.title).join(", ")}</p>
              <p className="text-sm text-muted-foreground">{o.delivery_method === "retirada" ? "Retirada em local combinado" : "Correios"} · {formatPrice(o.total)}</p>
            </div>
          ))}
        </section>
      )}
      <form onSubmit={save} className="mt-8 space-y-4 rounded-3xl bg-card p-6 shadow-soft">
        <label className="block text-sm font-semibold">Nome completo<input className={input} value={form.nome} disabled={!!locked.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} /></label>
        <label className="block text-sm font-semibold">Telefone<input className={input} value={form.telefone} disabled={!!locked.telefone} onChange={(e) => setForm({ ...form, telefone: e.target.value })} /></label>
        <label className="block text-sm font-semibold">CPF<input className={input} value={form.cpf} disabled={!!locked.cpf} onChange={(e) => setForm({ ...form, cpf: e.target.value })} /></label>
        <button disabled={saving || (locked.nome && locked.telefone && locked.cpf)} className="w-full rounded-full bg-primary py-3 font-semibold text-primary-foreground disabled:opacity-60">{saving ? "Salvando..." : "Salvar dados"}</button>
        <p className="text-xs text-muted-foreground">Nome, telefone e CPF informados no cadastro não podem ser alterados.</p>
      </form>
      <button onClick={signOut} className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-wine"><LogOut className="h-4 w-4" /> Sair da conta</button>
    </div>
  );
}
