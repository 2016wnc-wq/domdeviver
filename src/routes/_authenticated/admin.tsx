import { normalizePixKey } from "@/lib/pix";
import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { ProductForm } from "@/components/admin/ProductForm";
import { Reports } from "@/components/admin/Reports";
import { VisitsReport } from "@/components/admin/VisitsReport";
import { CATEGORIES, filterBySearch } from "@/lib/catalog";
import { ORDER_STATUS, isInProgressOrder, isCancelledOrder } from "@/lib/orders";
import { formatPrice, type ProductRow } from "@/lib/shopify";
import { CATALOG_CHANGED_EVENT } from "@/hooks/useCatalogSync";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [{ title: "Painel — Dom de Viver" }, { name: "description", content: "Administre peças, pedidos e relatórios do brechó Dom de Viver." }, { property: "og:title", content: "Painel — Dom de Viver" }, { property: "og:description", content: "Administre peças, pedidos e relatórios do brechó Dom de Viver." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  validateSearch: (s: Record<string, unknown>): { q?: string; visits_month?: string; visits_day?: string; visits_page?: number; tab?: string } => ({
    ...(typeof s["q"] === "string" && s["q"] ? { q: s["q"] } : {}),
    ...(typeof s["visits_month"] === "string" ? { visits_month: s["visits_month"] } : {}),
    ...(typeof s["visits_day"] === "string" ? { visits_day: s["visits_day"] } : {}),
    ...(typeof s["visits_page"] === "number" && Number.isFinite(s["visits_page"]) ? { visits_page: s["visits_page"] } : {}),
    ...(typeof s["tab"] === "string" ? { tab: s["tab"] } : {}),
  }),
  component: AdminPage,
});

type Order = { id: string; user_id: string; status: string; total: number; created_at: string; delivery_method: string; pickup_by: string | null; address: unknown; observation: string; order_items: Array<{ title: string }> };
type Tab = "pecas" | "sacolas" | "pedidos" | "vendidas" | "relatorios" | "retirada" | "cancelados" | "acessos";
type Hold = { product_id: string; title: string; price: number; expires_at: string; created_at: string; customer_id: string | null; nome: string; telefone: string; email: string };
type StatusHistory = { id: string; order_id: string; status: string; changed_by_name: string; changed_at: string };
const catName = (s: string) => CATEGORIES.find((c) => c.slug === s)?.name ?? s;

function AdminPage() {
  const qc = useQueryClient();
  const { q = "", tab: selectedTab } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [tab, setTab] = useState<Tab>("pecas");
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [history, setHistory] = useState<StatusHistory[]>([]);
  const [observations, setObservations] = useState<Record<string, string>>({});
  const [people, setPeople] = useState<Record<string, { nome: string; telefone: string }>>({});
  const [areas, setAreas] = useState("");
  const [pixKey, setPixKey] = useState("");
  const [pixHolder, setPixHolder] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [holds, setHolds] = useState<Hold[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const [costs, setCosts] = useState<Record<string, number>>({});
  const [editing, setEditing] = useState<ProductRow | null | "new">(null);
  useEffect(() => { if (selectedTab === "acessos") setTab("acessos"); }, [selectedTab]);

  const load = useCallback(async () => {
    const [{ data: p }, { data: o }, { data: hst }] = await Promise.all([
      supabase.from("products").select("*").order("created_at", { ascending: false }),
      supabase.from("orders").select("*, order_items(title)").order("created_at", { ascending: false }),
      supabase.from("order_status_history").select("id, order_id, status, changed_by_name, changed_at").order("changed_at", { ascending: false }),
    ]);
    const { data: st } = await supabase.from("store_settings").select("pickup_areas, pix_key, pix_holder, whatsapp").eq("id", 1).maybeSingle();
    setAreas(st?.pickup_areas ?? "");
    setPixKey(st?.pix_key ?? "");
    setPixHolder(st?.pix_holder ?? "");
    setWhatsapp(st?.whatsapp ?? "");
    const { data: c } = await supabase.from("product_costs").select("product_id, cost_price");
    setCosts(Object.fromEntries((c ?? []).map((x) => [x.product_id, Number(x.cost_price)])));
    const { data: h } = await supabase.rpc("admin_active_holds");
    setHolds((h ?? []) as Hold[]);
    setProducts(p ?? []);
    setOrders((o ?? []) as Order[]);
    setHistory(hst ?? []);
    setObservations(Object.fromEntries((o ?? []).map((x) => [x.id, x.observation])));
    const ids = [...new Set((o ?? []).map((x) => x.user_id))];
    if (ids.length) {
      const { data: pr } = await supabase.from("profiles").select("id, nome, telefone").in("id", ids);
      setPeople(Object.fromEntries((pr ?? []).map((x) => [x.id, x])));
    }
    void qc.invalidateQueries();
  }, [qc]);

  useEffect(() => {
    void (async () => {
      const { data: u } = await supabase.auth.getUser();
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", u.user?.id ?? "").eq("role", "admin");
      const ok = !!data?.length;
      setAllowed(ok);
      if (ok) void load();
    })();
  }, [load]);

  useEffect(() => {
    if (!allowed) return;
    const refresh = () => void load();
    window.addEventListener(CATALOG_CHANGED_EVENT, refresh);
    return () => window.removeEventListener(CATALOG_CHANGED_EVENT, refresh);
  }, [allowed, load]);

  useEffect(() => {
    if (!allowed || tab !== "sacolas") return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    const r = setInterval(() => void load(), 30000);
    return () => { clearInterval(t); clearInterval(r); };
  }, [allowed, tab, load]);

  // A busca do cabeçalho vale para as listas de peças: leva a elas quando outra aba está aberta.
  useEffect(() => {
    if (q.trim()) setTab((t) => (t === "vendidas" ? t : "pecas"));
  }, [q]);

  const deleteOrder = async (id: string) => {
    if (!window.confirm("Excluir este pedido definitivamente? Peças reservadas voltam à vitrine.")) return;
    const { error } = await supabase.rpc("admin_delete_order", { _order_id: id });
    if (error) return void toast.error("Não foi possível excluir o pedido.");
    toast.success("Pedido excluído.");
    void load();
  };

  const savePix = async () => {
    const { error } = await supabase.from("store_settings").update({ pix_key: normalizePixKey(pixKey).slice(0, 140), pix_holder: pixHolder.trim().slice(0, 120), whatsapp: whatsapp.replace(/\D/g, "").slice(0, 15), updated_at: new Date().toISOString() }).eq("id", 1);
    if (error) return void toast.error("Não foi possível salvar o Pix.");
    toast.success("Dados do Pix atualizados.");
  };

  const markSold = async (p: ProductRow) => {
    const { error } = await supabase.from("products").update({ status: "vendido", sold_at: new Date().toISOString(), sold_price: p.price, archived: true }).eq("id", p.id);
    if (error) return void toast.error("Não foi possível marcar como vendida.");
    toast.success("Peça arquivada em Vendidas.");
    void load();
  };
  const backToShop = async (p: ProductRow) => {
    await supabase.from("products").update({ status: "disponivel", sold_at: null, sold_price: null, archived: false }).eq("id", p.id);
    void load();
  };
  const setOrderStatus = async (id: string, status: string) => {
    const { error } = await supabase.from("orders").update({ status }).eq("id", id);
    if (error) return void toast.error("Não foi possível atualizar o pedido.");
    toast.success("Status atualizado e registrado no histórico.");
    void load();
  };

  const saveObservation = async (id: string) => {
    const observation = (observations[id] ?? "").trim().slice(0, 2000);
    const { error } = await supabase.from("orders").update({ observation }).eq("id", id);
    if (error) return void toast.error("Não foi possível salvar a observação.");
    toast.success("Observação salva.");
    void load();
  };

  const saveAreas = async () => {
    const v = areas.trim().slice(0, 300);
    if (!v) return void toast.error("Informe ao menos um bairro.");
    const { error } = await supabase.from("store_settings").update({ pickup_areas: v, updated_at: new Date().toISOString() }).eq("id", 1);
    if (error) return void toast.error("Não foi possível salvar os bairros.");
    toast.success("Bairros de retirada atualizados.");
  };

  if (allowed === null) return <p className="p-10 text-center text-muted-foreground">Carregando...</p>;
  if (!allowed) return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <h1 className="font-display text-3xl">Área restrita</h1>
      <p className="mt-2 text-muted-foreground">Este painel é só para a administração do brechó.</p>
      <Link to="/" className="mt-6 inline-block rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground">Voltar ao início</Link>
    </div>
  );

  const found = filterBySearch(products, q);
  const onSale = found.filter((p) => p.status !== "vendido");
  const sold = found.filter((p) => p.status === "vendido");
  const searching = q.trim().length > 0;
  const searchNote = searching && (
    <p className="mb-3 text-sm text-muted-foreground">Resultados para “{q.trim()}” · <Link to="/admin" className="font-semibold text-wine underline">Limpar busca</Link></p>
  );
  const activeOrders = orders.filter((o) => isInProgressOrder(o.status));
  const cancelledOrders = orders.filter((o) => isCancelledOrder(o.status));
  const tabs: Array<[Tab, string]> = [["pecas", `Anúncios ativos (${onSale.length})`], ["sacolas", `Itens sacolas de Clientes (${holds.length})`], ["pedidos", `Pedidos em andamento (${activeOrders.length})`], ["vendidas", `Pedidos finalizados e entregues (${sold.length})`], ["relatorios", "Relatório"], ["retirada", "Configuração de entrega"], ["cancelados", `Cancelados (${cancelledOrders.length})`]];
  tabs.push(["acessos", "Acessos"]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="font-display text-4xl">Painel do brechó</h1>
      <div className="mt-6 flex flex-wrap gap-2 pb-2">
        {tabs.map(([k, l]) => (
          <button key={k} onClick={() => { setTab(k); setEditing(null); void navigate({ search: (prev) => ({ ...prev, q: k === "acessos" ? "" : prev.q ?? "", tab: k }) }); }} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${tab === k ? "bg-wine text-primary-foreground" : "bg-card shadow-soft"}`}>{l}</button>
        ))}
      </div>

      <div className="mt-6">
        {tab === "acessos" && <VisitsReport />}
        {tab === "pecas" && (editing ? (
          <ProductForm product={editing === "new" ? null : editing} onDone={() => { setEditing(null); void load(); }} />
        ) : (
          <div className="space-y-3">
            <button onClick={() => setEditing("new")} className="rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground">+ Cadastrar peça</button>
            {searchNote}
            {searching && onSale.length === 0 && <p className="text-muted-foreground">Nenhum anúncio ativo encontrado.</p>}
            {onSale.map((p) => (
              <div key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-card p-4 shadow-soft sm:flex">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{p.title}</p>
                  <p className="text-xs text-muted-foreground">{catName(p.category)} · {p.tipo ?? "—"} · {p.tamanho ?? "Único"} · {formatPrice(p.price)}{p.status === "reservado" && " · Reservada"}</p>
                </div>
                <div className="col-span-2 flex flex-wrap gap-2">
                  <button onClick={() => setEditing(p)} className="rounded-full border border-border px-3 py-1.5 text-sm font-semibold">Editar</button>
                  <button onClick={() => void markSold(p)} className="rounded-full bg-wine px-3 py-1.5 text-sm font-semibold text-primary-foreground">Marcar vendida</button>
                </div>
              </div>
            ))}
          </div>
        ))}

        {tab === "pedidos" && (
          <div className="space-y-3">
            {activeOrders.length === 0 && <p className="text-muted-foreground">Nenhum pedido em andamento.</p>}
            {activeOrders.map((o) => {
              const a = o.address as Record<string, string> | null;
              return (
                <div key={o.id} className="rounded-2xl bg-card p-4 shadow-soft">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">{people[o.user_id]?.nome || "Cliente"} · {people[o.user_id]?.telefone}</p>
                    <select value={o.status} onChange={(e) => void setOrderStatus(o.id, e.target.value)} className="rounded-full border border-border bg-background px-3 py-1.5 text-sm">
                      {Object.entries(ORDER_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                    </select>
                  </div>
                  <button onClick={() => void deleteOrder(o.id)} className="mt-2 text-xs font-semibold text-destructive underline">Excluir pedido</button>
                  <p className="mt-1 text-sm">{o.order_items.map((i) => i.title).join(", ")} — <b>{formatPrice(o.total)}</b></p>
                  <p className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleString("pt-BR")} · {o.delivery_method === "retirada" ? `Retirada (${o.pickup_by})` : `Correios: ${a?.["rua"]}, ${a?.["numero"]} ${a?.["complemento"] ?? ""} — ${a?.["bairro"]}, ${a?.["cidade"]}/${a?.["uf"]} — CEP ${a?.["cep"]}`}</p>
                  <label className="mt-4 block text-sm font-semibold">Observações sobre pagamento e entrega
                    <textarea
                      value={observations[o.id] ?? o.observation}
                      onChange={(e) => setObservations((current) => ({ ...current, [o.id]: e.target.value }))}
                      maxLength={2000}
                      rows={3}
                      placeholder="Ex.: Pix recebido em 14/12; retirada combinada para sábado às 10h."
                      className="mt-1 w-full resize-y rounded-xl border border-border bg-background px-3 py-2 font-normal"
                    />
                  </label>
                  <button onClick={() => void saveObservation(o.id)} className="mt-2 rounded-full border border-border px-4 py-2 text-sm font-semibold">Salvar observação</button>
                  <div className="mt-4 border-t border-border pt-3">
                    <p className="text-sm font-semibold">Histórico de status</p>
                    <div className="mt-2 space-y-2">
                      {history.filter((h) => h.order_id === o.id).map((h) => (
                        <p key={h.id} className="text-xs text-muted-foreground">
                          <span className="font-semibold text-foreground">{ORDER_STATUS[h.status as keyof typeof ORDER_STATUS] ?? h.status}</span>
                          {" · "}{h.changed_by_name || "Não identificado"}{" · "}{new Date(h.changed_at).toLocaleString("pt-BR")}
                        </p>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === "sacolas" && (
          <div className="space-y-3">
            {holds.length === 0 && <p className="text-muted-foreground">Nenhuma peça nas sacolas agora.</p>}
            {holds.map((h) => {
              const left = Math.max(0, Math.floor((new Date(h.expires_at).getTime() - now) / 1000));
              return (
                <div key={h.product_id} className="rounded-2xl bg-card p-4 shadow-soft">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0"><p className="truncate font-semibold">{h.title}</p><p className="text-xs text-muted-foreground">{formatPrice(h.price)}</p></div>
                    <span className="shrink-0 rounded-full bg-rose-soft px-3 py-1 text-sm font-semibold text-wine">{left > 0 ? `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}` : "Expirada"}</span>
                  </div>
                  <div className="mt-3 border-t border-border pt-3">
                    <p className="text-sm font-semibold">{h.customer_id ? (h.nome || "Cliente sem nome cadastrado") : "Cliente sem login"}</p>
                    <p className="text-xs text-muted-foreground">{[h.telefone, h.email].filter(Boolean).join(" · ") || "Sem telefone e e-mail cadastrados"}</p>
                    <p className="mt-1 text-xs text-muted-foreground">Colocado na sacola em {new Date(h.created_at).toLocaleString("pt-BR")}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === "vendidas" && (
          <div className="overflow-x-auto rounded-3xl bg-card p-4 shadow-soft">
            {searchNote}
            {sold.length === 0 ? <p className="text-muted-foreground">{searching ? "Nenhuma peça vendida encontrada." : "Nenhuma peça vendida ainda."}</p> : (
              <table className="w-full min-w-[560px] text-sm">
                <thead><tr className="text-left text-muted-foreground"><th className="py-2">Peça</th><th>Categoria</th><th>Tipo</th><th>Vendida em</th><th className="text-right">Preço de venda</th><th /></tr></thead>
                <tbody>
                  {sold.map((p) => (
                    <tr key={p.id} className="border-t border-border">
                      <td className="py-2 font-semibold">{p.title}</td><td>{catName(p.category)}</td><td>{p.tipo ?? "—"}</td>
                      <td>{p.sold_at ? new Date(p.sold_at).toLocaleDateString("pt-BR") : "—"}</td>
                      <td className="text-right font-bold text-wine">{formatPrice(p.sold_price ?? p.price)}</td>
                      <td className="pl-3 text-right"><button onClick={() => void backToShop(p)} className="text-xs font-semibold underline">Voltar à vitrine</button></td>
                    </tr>
                  ))}
                  <tr className="border-t-2 border-border font-bold"><td className="py-2" colSpan={4}>Total ({sold.length} peças)</td><td className="text-right text-wine">{formatPrice(sold.reduce((s, p) => s + Number(p.sold_price ?? p.price), 0))}</td><td /></tr>
                </tbody>
              </table>
            )}
          </div>
        )}

        {tab === "cancelados" && (
          <div className="space-y-3">
            {cancelledOrders.length === 0 && <p className="text-muted-foreground">Nenhum pedido cancelado.</p>}
            {cancelledOrders.map((o) => {
              const a = o.address as Record<string, string> | null;
              return (
                <div key={o.id} className="rounded-2xl bg-card p-4 shadow-soft">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">{people[o.user_id]?.nome || "Cliente"} · {people[o.user_id]?.telefone}</p>
                    <span className="rounded-full bg-rose-soft px-3 py-1 text-xs font-semibold text-wine">{ORDER_STATUS[o.status as keyof typeof ORDER_STATUS] ?? o.status}</span>
                  </div>
                  <p className="mt-1 text-sm">{o.order_items.map((i) => i.title).join(", ")} — <b>{formatPrice(o.total)}</b></p>
                  <p className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleString("pt-BR")} · {o.delivery_method === "retirada" ? `Retirada (${o.pickup_by})` : `Correios: ${a?.["rua"]}, ${a?.["numero"]} ${a?.["complemento"] ?? ""} — ${a?.["bairro"]}, ${a?.["cidade"]}/${a?.["uf"]} — CEP ${a?.["cep"]}`}</p>
                  {observations[o.id] && <p className="mt-2 text-xs text-muted-foreground">{observations[o.id]}</p>}
                  <button onClick={() => void deleteOrder(o.id)} className="mt-2 text-xs font-semibold text-destructive underline">Excluir pedido</button>
                </div>
              );
            })}
          </div>
        )}

        {tab === "retirada" && (
          <div className="rounded-3xl bg-card p-5 shadow-soft">
            <label className="text-sm font-semibold">Bairros para retirada (local combinado)
              <input maxLength={300} value={areas} onChange={(e) => setAreas(e.target.value)} placeholder="Ex.: Tijuca, Maracanã ou Praça da Bandeira" className="mt-1 w-full rounded-xl border border-border bg-background px-4 py-2.5 font-normal" />
            </label>
            <p className="mt-2 text-xs text-muted-foreground">Aparece para as clientes na finalização da compra.</p>
            <button onClick={() => void saveAreas()} className="mt-4 rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground">Salvar bairros</button>
            <div className="mt-8 border-t border-border pt-6">
              <label className="block text-sm font-semibold">Chave Pix
                <input maxLength={140} value={pixKey} onChange={(e) => setPixKey(e.target.value)} placeholder="E-mail, telefone, CPF ou chave aleatória" className="mt-1 w-full rounded-xl border border-border bg-background px-4 py-2.5 font-normal" />
              </label>
              <label className="mt-3 block text-sm font-semibold">Nome do titular
                <input maxLength={120} value={pixHolder} onChange={(e) => setPixHolder(e.target.value)} className="mt-1 w-full rounded-xl border border-border bg-background px-4 py-2.5 font-normal" />
              </label>
              <label className="mt-3 block text-sm font-semibold">WhatsApp da loja (com DDD) para receber comprovantes
                <input maxLength={20} inputMode="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="Ex.: 21 99999-9999" className="mt-1 w-full rounded-xl border border-border bg-background px-4 py-2.5 font-normal" />
              </label>
              <p className="mt-2 text-xs text-muted-foreground">Aparecem para as clientes depois de confirmar o pedido e em Minha conta.</p>
              <button onClick={() => void savePix()} className="mt-4 rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground">Salvar Pix e WhatsApp</button>
            </div>
          </div>
        )}

        {tab === "relatorios" && (
          <Reports
            stock={products.map((p) => ({ category: p.category, tipo: p.tipo, status: p.status }))}
            orders={orders}
            people={people}
            sold={sold.map((p) => ({ price: Number(p.sold_price ?? p.price), category: p.category, tipo: p.tipo, sold_at: p.sold_at ?? p.updated_at }))}
            profit={sold.map((p) => ({ title: p.title, price: Number(p.sold_price ?? p.price), cost: costs[p.id] ?? null }))}
          />
        )}
      </div>
    </div>
  );
}
