import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CATEGORIES } from "@/lib/catalog";
import { customerRanking, financialOverview, inventoryOverview, profitOverview, statusOverview, type ProfitRow, type ReportOrder, type SoldRow, type StockRow } from "@/lib/orders";
import { formatPrice } from "@/lib/shopify";
import { SalesReport } from "./SalesReport";

const catName = (s: string) => CATEGORIES.find((c) => c.slug === s)?.name ?? s;
const VIEWS = [["geral", "Visão geral"], ["status", "Por status"], ["clientes", "Por clientes"], ["financeiro", "Financeiro"], ["lucro", "Lucro"]] as const;
type View = (typeof VIEWS)[number][0];

export function Reports({ stock, orders, sold, profit, people }: {
  stock: StockRow[]; orders: ReportOrder[]; sold: SoldRow[]; profit: ProfitRow[];
  people: Record<string, { nome: string; telefone: string }>;
}) {
  const [view, setView] = useState<View>("geral");
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {VIEWS.map(([k, l]) => (
          <button key={k} onClick={() => setView(k)} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${view === k ? "bg-wine text-primary-foreground" : "border border-border bg-card"}`}>{l}</button>
        ))}
      </div>
      {view === "geral" && <Geral stock={stock} />}
      {view === "status" && <Status orders={orders} />}
      {view === "clientes" && <Clientes orders={orders} people={people} />}
      {view === "financeiro" && <Financeiro orders={orders} sold={sold} />}
      {view === "lucro" && <Lucro rows={profit} />}
    </div>
  );
}

function Geral({ stock }: { stock: StockRow[] }) {
  const g = inventoryOverview(stock);
  if (!g.length) return <Empty text="Nenhuma peça cadastrada ainda." />;
  return (
    <>
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Peças cadastradas" value={String(stock.length)} />
        <Stat label="Disponíveis" value={String(g.reduce((a, c) => a + c.disponiveis, 0))} />
        <Stat label="Vendidas" value={String(g.reduce((a, c) => a + c.vendidas, 0))} />
      </div>
      {g.map((c) => (
        <Card key={c.category} title={`${catName(c.category)} — ${c.total} peça${c.total !== 1 ? "s" : ""}`}>
          <p className="mb-2 text-sm text-muted-foreground">{c.disponiveis} disponíveis · {c.vendidas} vendidas</p>
          <table className="w-full text-sm"><thead><tr className="text-left text-muted-foreground"><th className="py-1">Tipo</th><th className="text-right">Peças</th></tr></thead>
            <tbody>{c.tipos.map((t) => <tr key={t.name} className="border-t border-border"><td className="py-1.5">{t.name}</td><td className="text-right">{t.pecas}</td></tr>)}</tbody></table>
        </Card>
      ))}
    </>
  );
}

function Status({ orders }: { orders: ReportOrder[] }) {
  const s = statusOverview(orders);
  return (
    <Card title="Pedidos por status">
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={s} layout="vertical" margin={{ left: 20 }}><CartesianGrid strokeDasharray="3 3" /><XAxis type="number" allowDecimals={false} fontSize={12} /><YAxis type="category" dataKey="name" width={170} fontSize={11} />
          <Tooltip /><Bar dataKey="pedidos" name="Pedidos" fill="#6B1D2F" radius={[0, 8, 8, 0]} /></BarChart>
      </ResponsiveContainer>
      <table className="mt-3 w-full text-sm"><thead><tr className="text-left text-muted-foreground"><th className="py-1">Status</th><th>Pedidos</th><th className="text-right">Valor</th></tr></thead>
        <tbody>{s.map((r) => <tr key={r.status} className="border-t border-border"><td className="py-1.5">{r.name}</td><td>{r.pedidos}</td><td className="text-right">{formatPrice(r.valor)}</td></tr>)}</tbody></table>
    </Card>
  );
}

function Clientes({ orders, people }: { orders: ReportOrder[]; people: Record<string, { nome: string; telefone: string }> }) {
  const r = customerRanking(orders);
  if (!r.length) return <Empty text="Nenhuma cliente fez pedido ainda." />;
  return (
    <Card title="Clientes — de quem mais compra para quem menos compra">
      <div className="overflow-x-auto"><table className="w-full min-w-[480px] text-sm"><thead><tr className="text-left text-muted-foreground"><th className="py-1">Cliente</th><th>Pedidos</th><th>Cancelados</th><th>Último pedido</th><th className="text-right">Total gasto</th></tr></thead>
        <tbody>{r.map((c) => <tr key={c.user_id} className="border-t border-border"><td className="py-1.5"><p className="font-semibold">{people[c.user_id]?.nome || "Sem nome"}</p><p className="text-xs text-muted-foreground">{people[c.user_id]?.telefone}</p></td><td>{c.pedidos}</td><td>{c.cancelados}</td><td>{new Date(c.ultimo).toLocaleDateString("pt-BR")}</td><td className="text-right">{formatPrice(c.gasto)}</td></tr>)}</tbody></table></div>
    </Card>
  );
}

function Financeiro({ orders, sold }: { orders: ReportOrder[]; sold: SoldRow[] }) {
  const f = financialOverview(orders);
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Recebido" value={formatPrice(f.recebido)} />
        <Stat label="A receber" value={formatPrice(f.aReceber)} />
        <Stat label="Cancelado" value={formatPrice(f.cancelado)} />
        <Stat label="Ticket médio" value={formatPrice(f.ticketMedio)} />
      </div>
      <SalesReport rows={sold} />
    </>
  );
}

function Lucro({ rows }: { rows: ProfitRow[] }) {
  const p = profitOverview(rows);
  if (!rows.length) return <Empty text="Ainda não há peças vendidas para calcular o lucro." />;
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Valor de venda" value={formatPrice(p.venda)} />
        <Stat label="Valor de compra" value={formatPrice(p.compra)} />
        <Stat label="Lucro" value={formatPrice(p.lucro)} />
        <Stat label="Margem" value={`${p.margem.toLocaleString("pt-BR")}%`} />
      </div>
      {p.semCusto > 0 && <p className="rounded-2xl bg-rose-soft p-3 text-sm text-wine">{p.semCusto} peça{p.semCusto !== 1 ? "s" : ""} vendida{p.semCusto !== 1 ? "s" : ""} sem valor de compra informado — fica{p.semCusto !== 1 ? "m" : ""} fora do cálculo.</p>}
      <Card title="Lucro por peça vendida">
        <table className="w-full text-sm"><thead><tr className="text-left text-muted-foreground"><th className="py-1">Peça</th><th>Venda</th><th>Compra</th><th className="text-right">Lucro</th></tr></thead>
          <tbody>{p.itens.map((r, i) => <tr key={i} className="border-t border-border"><td className="py-1.5">{r.title}</td><td>{formatPrice(r.price)}</td><td>{formatPrice(r.cost ?? 0)}</td><td className={`text-right font-semibold ${r.lucro < 0 ? "text-destructive" : "text-wine"}`}>{formatPrice(r.lucro)}</td></tr>)}</tbody></table>
      </Card>
    </>
  );
}

function Empty({ text }: { text: string }) { return <p className="rounded-3xl bg-card p-8 text-center text-muted-foreground shadow-soft">{text}</p>; }
function Stat({ label, value }: { label: string; value: string }) {
  return <div className="rounded-3xl bg-card p-4 shadow-soft"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-lg font-bold text-wine sm:text-2xl">{value}</p></div>;
}
function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="rounded-3xl bg-card p-5 shadow-soft"><h3 className="mb-3 font-display text-xl">{title}</h3>{children}</section>;
}
