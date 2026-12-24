import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { brasilDate, visitDuration, VISIT_PAGE_SIZE, type VisitReport } from "@/lib/visits";

const adminRoute = getRouteApi("/_authenticated/admin");
const dateTime = (value: string) => new Date(value).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });

export function VisitsReport() {
  const search = adminRoute.useSearch();
  const navigate = adminRoute.useNavigate();
  const today = brasilDate();
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(search.visits_month ?? "") ? search.visits_month! : today.slice(0, 7);
  const day = search.visits_day?.startsWith(month + "-") && /^\d{4}-\d{2}-\d{2}$/.test(search.visits_day) ? search.visits_day : "";
  const page = Math.max(1, Math.floor(search.visits_page ?? 1));
  const report = useQuery({
    queryKey: ["admin-visits", month, day, page],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_visit_report", { _month: month, ... (day ? { _day: day } : {}), _offset: (page - 1) * VISIT_PAGE_SIZE });
      if (error) throw error;
      return data as unknown as VisitReport;
    },
    staleTime: 0,
    gcTime: 0,
  });
  const update = (values: { visits_month?: string; visits_day?: string; visits_page?: number }) => void navigate({ search: (prev) => ({ ...prev, ...values }) });
  const result = report.data;
  const dayLabel = day ? day.split("-").reverse().join("/") : "hoje";

  return <section aria-labelledby="visits-title" className="space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 id="visits-title" className="font-display text-3xl">Acessos</h2><p className="mt-1 text-sm text-muted-foreground">Todas as visitas, com ou sem login. Horários de Brasília.</p></div>
      <button onClick={() => void report.refetch()} disabled={report.isFetching} className="rounded-full border border-border px-4 py-2 text-sm font-semibold disabled:opacity-50">{report.isFetching ? "Atualizando acessos..." : "Atualizar acessos"}</button>
    </div>
    <div className="flex flex-wrap gap-4 rounded-2xl bg-card p-4 shadow-soft">
      <label className="text-sm font-semibold">Mês do relatório<input type="month" value={month} onChange={(e) => update({ visits_month: e.target.value, visits_day: "", visits_page: 1 })} className="mt-1 block rounded-xl border border-border bg-background px-3 py-2 font-normal" /></label>
      <label className="text-sm font-semibold">Filtrar por dia<input type="date" min={`${month}-01`} max={`${month}-${new Date(Number(month.slice(0, 4)), Number(month.slice(5)), 0).getDate()}`} value={day} onChange={(e) => update({ visits_day: e.target.value, visits_page: 1 })} className="mt-1 block rounded-xl border border-border bg-background px-3 py-2 font-normal" /></label>
      {day && <button onClick={() => update({ visits_day: "", visits_page: 1 })} className="self-end rounded-full border border-border px-4 py-2 text-sm font-semibold">Mostrar mês inteiro</button>}
    </div>
    {report.isError && <p role="alert" className="text-destructive">Não foi possível carregar os acessos. Tente atualizar novamente.</p>}
    {report.isPending && <p className="text-muted-foreground">Carregando acessos...</p>}
    {result && <>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl bg-card p-5 shadow-soft"><p className="text-sm text-muted-foreground">Acessos no mês selecionado</p><p className="mt-2 text-3xl font-bold text-wine">{result.month_total}</p></div>
        <div className="rounded-2xl bg-card p-5 shadow-soft"><p className="text-sm text-muted-foreground">Acessos em {dayLabel}</p><p className="mt-2 text-3xl font-bold text-wine">{result.day_total}</p></div>
      </div>
      <p className="text-xs text-muted-foreground">{result.first_recorded_at ? `Registros disponíveis desde ${dateTime(result.first_recorded_at)}.` : "A contagem começa quando esta atualização entra no ar."} Os acessos anteriores não são recuperados. Uma visita é uma sessão, não uma pessoa única; uma nova conta ou mais de 30 minutos sem sinais inicia outra sessão. O tempo é estimado enquanto a página está visível.</p>
      <details className="rounded-2xl bg-card p-4 shadow-soft"><summary className="cursor-pointer font-semibold">Contagem por dia do mês</summary><div className="mt-3 grid gap-2 sm:grid-cols-3">{result.daily.length ? result.daily.map((d) => <p key={d.day} className="text-sm">{d.day.split("-").reverse().join("/")} · {d.visits} acessos</p>) : <p className="text-sm text-muted-foreground">Nenhum acesso neste mês.</p>}</div></details>
      <div className="overflow-x-auto rounded-2xl bg-card p-4 shadow-soft">
        <table className="w-full min-w-[800px] text-left text-sm"><caption className="pb-3 text-left font-semibold">Histórico de acessos ({result.total})</caption><thead><tr className="text-muted-foreground"><th className="pb-3">Data do acesso</th><th>Tempo de uso</th><th>Nome do usuário</th><th>E-mail</th><th>Telefone</th></tr></thead><tbody>
          {result.rows.map((v) => <tr key={v.id} className="border-t border-border"><td className="py-3 pr-4">{dateTime(v.started_at)}</td><td className="pr-4">{visitDuration(v.active_seconds)}</td><td className="pr-4">{v.nome}</td><td className="pr-4">{v.email || "—"}</td><td>{v.telefone || "—"}</td></tr>)}
          {!result.rows.length && <tr><td colSpan={5} className="py-6 text-center text-muted-foreground">Nenhum acesso no período selecionado.</td></tr>}
        </tbody></table>
      </div>
      <div className="flex items-center justify-between gap-3 text-sm"><button disabled={page === 1} onClick={() => update({ visits_page: page - 1 })} className="rounded-full border border-border px-4 py-2 font-semibold disabled:opacity-40">Página anterior</button><span>Página {page} de {Math.max(1, Math.ceil(result.total / VISIT_PAGE_SIZE))}</span><button disabled={page * VISIT_PAGE_SIZE >= result.total} onClick={() => update({ visits_page: page + 1 })} className="rounded-full border border-border px-4 py-2 font-semibold disabled:opacity-40">Próxima página</button></div>
    </>}
  </section>;
}