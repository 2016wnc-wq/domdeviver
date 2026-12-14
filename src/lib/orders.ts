export const ORDER_STATUS = {
  aguardando_pagamento: "Aguardando pagamento",
  pagamento_confirmado: "Pagamento confirmado",
  local_entrega_combinado: "Local de entrega combinado",
  entrega_realizada: "Entrega realizada",
  cancelado_cliente: "Pedido cancelado pelo cliente",
  cancelado_falta_pagamento: "Pedido cancelado por falta de pagamento",
} as const;

export type OrderStatus = keyof typeof ORDER_STATUS;

/** Status that close a order: it leaves "Pedidos em andamento" and goes to "Cancelados". */
export const CANCELLED_ORDER_STATUSES = ["cancelado_cliente", "cancelado_falta_pagamento"] as const;

export function isCancelledOrder(status: string): boolean {
  return (CANCELLED_ORDER_STATUSES as readonly string[]).includes(status);
}

/** Status that keep a order open: waiting for payment, paid, or delivery place agreed. */
export const IN_PROGRESS_ORDER_STATUSES = ["aguardando_pagamento", "pagamento_confirmado", "local_entrega_combinado"] as const;

/** Pedido em andamento: ainda falta pagar, confirmar o pagamento ou combinar/realizar a entrega. */
export function isInProgressOrder(status: string): boolean {
  return (IN_PROGRESS_ORDER_STATUSES as readonly string[]).includes(status);
}

/** Só conta como item vendido o pedido com a entrega realizada. */
export function isDeliveredOrder(status: string): boolean {
  return status === "entrega_realizada";
}

export interface SoldRow { price: number; category: string; tipo: string | null; sold_at: string }

/** Agrupa vendas para o painel: total por categoria, por tipo e por mês. */
export function salesStats(rows: SoldRow[]) {
  const group = (key: (r: SoldRow) => string) => {
    const m = new Map<string, { name: string; pecas: number; valor: number }>();
    for (const r of rows) {
      const k = key(r);
      const g = m.get(k) ?? { name: k, pecas: 0, valor: 0 };
      g.pecas += 1;
      g.valor = Math.round((g.valor + Number(r.price)) * 100) / 100;
      m.set(k, g);
    }
    return [...m.values()];
  };
  const byMonth = group((r) => r.sold_at.slice(0, 7)).sort((a, b) => a.name.localeCompare(b.name));
  return {
    total: rows.reduce((s, r) => Math.round((s + Number(r.price)) * 100) / 100, 0),
    count: rows.length,
    byCategory: group((r) => r.category).sort((a, b) => b.pecas - a.pecas),
    byTipo: group((r) => r.tipo ?? "Sem tipo").sort((a, b) => b.pecas - a.pecas),
    byMonth,
  };
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export interface StockRow { category: string; tipo: string | null; status: string }
/** Visão geral: peças por categoria e, dentro dela, por tipo. */
export function inventoryOverview(rows: StockRow[]) {
  const m = new Map<string, { category: string; total: number; disponiveis: number; vendidas: number; tipos: Map<string, number> }>();
  for (const r of rows) {
    const g = m.get(r.category) ?? { category: r.category, total: 0, disponiveis: 0, vendidas: 0, tipos: new Map() };
    g.total += 1;
    if (r.status === "vendido") g.vendidas += 1; else g.disponiveis += 1;
    const t = r.tipo || "Sem tipo";
    g.tipos.set(t, (g.tipos.get(t) ?? 0) + 1);
    m.set(r.category, g);
  }
  return [...m.values()].map((g) => ({ ...g, tipos: [...g.tipos].map(([name, pecas]) => ({ name, pecas })).sort((a, b) => b.pecas - a.pecas) })).sort((a, b) => b.total - a.total);
}

export interface ReportOrder { user_id: string; status: string; total: number; created_at: string }
/** Quantidade e valor de pedidos em cada status, na ordem do fluxo. */
export function statusOverview(orders: ReportOrder[]) {
  return (Object.keys(ORDER_STATUS) as OrderStatus[]).map((s) => {
    const list = orders.filter((o) => o.status === s);
    return { status: s, name: ORDER_STATUS[s], pedidos: list.length, valor: r2(list.reduce((a, o) => a + Number(o.total), 0)) };
  });
}

/** Clientes do mais ativo (mais pedidos) ao menos ativo; gasto conta só pedidos não cancelados. */
export function customerRanking(orders: ReportOrder[]) {
  const m = new Map<string, { user_id: string; pedidos: number; cancelados: number; gasto: number; ultimo: string }>();
  for (const o of orders) {
    const g = m.get(o.user_id) ?? { user_id: o.user_id, pedidos: 0, cancelados: 0, gasto: 0, ultimo: o.created_at };
    g.pedidos += 1;
    if (isCancelledOrder(o.status)) g.cancelados += 1; else g.gasto = r2(g.gasto + Number(o.total));
    if (o.created_at > g.ultimo) g.ultimo = o.created_at;
    m.set(o.user_id, g);
  }
  return [...m.values()].sort((a, b) => b.pedidos - a.pedidos || b.gasto - a.gasto);
}

const PAID: readonly string[] = ["pagamento_confirmado", "local_entrega_combinado", "entrega_realizada"];
/** Recebido = pedidos com pagamento confirmado em diante; a receber = aguardando pagamento. */
export function financialOverview(orders: ReportOrder[]) {
  const sum = (f: (o: ReportOrder) => boolean) => r2(orders.filter(f).reduce((a, o) => a + Number(o.total), 0));
  const paid = orders.filter((o) => PAID.includes(o.status));
  return {
    recebido: sum((o) => PAID.includes(o.status)),
    aReceber: sum((o) => o.status === "aguardando_pagamento"),
    cancelado: sum((o) => isCancelledOrder(o.status)),
    ticketMedio: paid.length ? r2(paid.reduce((a, o) => a + Number(o.total), 0) / paid.length) : 0,
  };
}

export interface ProfitRow { title: string; price: number; cost: number | null }
/** Lucro = valor de venda − valor de compra, só das peças vendidas com valor de compra informado. */
export function profitOverview(rows: ProfitRow[]) {
  const known = rows.filter((r) => r.cost !== null);
  const venda = r2(known.reduce((a, r) => a + Number(r.price), 0));
  const compra = r2(known.reduce((a, r) => a + Number(r.cost), 0));
  return {
    venda, compra, lucro: r2(venda - compra), margem: venda ? Math.round(((venda - compra) / venda) * 1000) / 10 : 0,
    semCusto: rows.length - known.length,
    itens: known.map((r) => ({ ...r, lucro: r2(Number(r.price) - Number(r.cost)) })).sort((a, b) => b.lucro - a.lucro),
  };
}
