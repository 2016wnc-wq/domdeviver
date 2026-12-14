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
