import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CATEGORIES } from "@/lib/catalog";
import { salesStats, type SoldRow } from "@/lib/orders";
import { formatPrice } from "@/lib/shopify";

const COLORS = ["#6B1D2F", "#E89CAE", "#7EA2C6", "#C9A15A", "#8FA98C", "#4A1521", "#B5838D"];
const catName = (s: string) => CATEGORIES.find((c) => c.slug === s)?.name ?? s;

export function SalesReport({ rows }: { rows: SoldRow[] }) {
  const s = salesStats(rows);
  const byCat = s.byCategory.map((c) => ({ ...c, name: catName(c.name) }));
  const months = s.byMonth.map((m) => ({ ...m, name: new Date(`${m.name}-01T12:00:00`).toLocaleDateString("pt-BR", { month: "short", year: "2-digit" }) }));
  if (!rows.length) return <p className="rounded-3xl bg-card p-8 text-center text-muted-foreground shadow-soft">Ainda não há peças vendidas. Os gráficos aparecem aqui assim que a primeira venda for registrada.</p>;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Peças vendidas" value={String(s.count)} />
        <Stat label="Total vendido" value={formatPrice(s.total)} />
        <Stat label="Preço médio" value={formatPrice(s.total / s.count)} />
      </div>
      <Card title="O que mais vende — por categoria">
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={byCat}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" fontSize={12} /><YAxis allowDecimals={false} fontSize={12} />
            <Tooltip formatter={(v: number, n: string) => (n === "valor" ? formatPrice(v) : v)} /><Bar dataKey="pecas" name="Peças" fill="#6B1D2F" radius={[8, 8, 0, 0]} /></BarChart>
        </ResponsiveContainer>
      </Card>
      <Card title="Por tipo de peça">
        <ResponsiveContainer width="100%" height={260}>
          <PieChart><Pie data={s.byTipo} dataKey="pecas" nameKey="name" outerRadius={90} label={(e: { name: string }) => e.name}>
            {s.byTipo.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip /></PieChart>
        </ResponsiveContainer>
      </Card>
      <Card title="Vendas por mês (R$)">
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={months}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" fontSize={12} /><YAxis fontSize={12} />
            <Tooltip formatter={(v: number) => formatPrice(v)} /><Line type="monotone" dataKey="valor" name="Valor" stroke="#E89CAE" strokeWidth={3} /></LineChart>
        </ResponsiveContainer>
      </Card>
      <Card title="Resumo por tipo">
        <table className="w-full text-sm"><thead><tr className="text-left text-muted-foreground"><th className="py-2">Tipo</th><th>Peças</th><th className="text-right">Valor</th></tr></thead>
          <tbody>{s.byTipo.map((t) => <tr key={t.name} className="border-t border-border"><td className="py-2">{t.name}</td><td>{t.pecas}</td><td className="text-right">{formatPrice(t.valor)}</td></tr>)}</tbody></table>
      </Card>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return <div className="rounded-3xl bg-card p-4 shadow-soft"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-lg font-bold text-wine sm:text-2xl">{value}</p></div>;
}
function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="rounded-3xl bg-card p-5 shadow-soft"><h3 className="mb-3 font-display text-xl">{title}</h3>{children}</section>;
}
