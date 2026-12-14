import { describe, expect, it } from "vitest";
import { ORDER_STATUS, isCancelledOrder, salesStats } from "@/lib/orders";

describe("ORDER_STATUS", () => {
  it("usa Aguardando pagamento como primeiro status", () => {
    expect(ORDER_STATUS.aguardando_pagamento).toBe("Aguardando pagamento");
  });

  it("distingue a confirmação do pagamento", () => {
    expect(ORDER_STATUS.pagamento_confirmado).toBe("Pagamento confirmado");
  });

  it("registra quando o local de entrega foi combinado", () => {
    expect(ORDER_STATUS.local_entrega_combinado).toBe("Local de entrega combinado");
  });

  it("registra a entrega realizada", () => {
    expect(ORDER_STATUS.entrega_realizada).toBe("Entrega realizada");
  });

  it("distingue o cancelamento feito pelo cliente", () => {
    expect(ORDER_STATUS.cancelado_cliente).toBe("Pedido cancelado pelo cliente");
  });

  it("distingue o cancelamento por falta de pagamento", () => {
    expect(ORDER_STATUS.cancelado_falta_pagamento).toBe("Pedido cancelado por falta de pagamento");
  });

  it("oferece exatamente os seis status definidos para a gestão", () => {
    expect(Object.keys(ORDER_STATUS)).toEqual([
      "aguardando_pagamento",
      "pagamento_confirmado",
      "local_entrega_combinado",
      "entrega_realizada",
      "cancelado_cliente",
      "cancelado_falta_pagamento",
    ]);
  });
});

describe("salesStats", () => {
  it("soma peças vendidas e valor por categoria, tipo e mês", () => {
    const s = salesStats([
      { price: 50, category: "feminino", tipo: "Vestidos", sold_at: "2026-11-02T10:00:00Z" },
      { price: 30.5, category: "feminino", tipo: "Blusas", sold_at: "2026-12-01T10:00:00Z" },
      { price: 20, category: "masculino", tipo: "Vestidos", sold_at: "2026-12-05T10:00:00Z" },
    ]);
    expect(s.count).toBe(3);
    expect(s.total).toBe(100.5);
    expect(s.byCategory[0]).toEqual({ name: "feminino", pecas: 2, valor: 80.5 });
    expect(s.byTipo.find((t) => t.name === "Vestidos")).toEqual({ name: "Vestidos", pecas: 2, valor: 70 });
    expect(s.byMonth.map((m) => m.name)).toEqual(["2026-11", "2026-12"]);
  });
});

describe("isCancelledOrder", () => {
  it("fecha o pedido nos dois tipos de cancelamento", () => {
    expect(isCancelledOrder("cancelado_cliente")).toBe(true);
    expect(isCancelledOrder("cancelado_falta_pagamento")).toBe(true);
  });

  it("mantém em andamento os pedidos ainda vivos", () => {
    expect(isCancelledOrder("aguardando_pagamento")).toBe(false);
    expect(isCancelledOrder("pagamento_confirmado")).toBe(false);
    expect(isCancelledOrder("local_entrega_combinado")).toBe(false);
    expect(isCancelledOrder("entrega_realizada")).toBe(false);
  });
});

import { customerRanking, financialOverview, inventoryOverview, isDeliveredOrder, isInProgressOrder, profitOverview, statusOverview } from "@/lib/orders";

describe("pedido em andamento e item vendido", () => {
  it("considera em andamento só os três status antes da entrega", () => {
    expect(isInProgressOrder("aguardando_pagamento")).toBe(true);
    expect(isInProgressOrder("pagamento_confirmado")).toBe(true);
    expect(isInProgressOrder("local_entrega_combinado")).toBe(true);
  });

  it("tira do andamento o pedido entregue e os cancelados", () => {
    expect(isInProgressOrder("entrega_realizada")).toBe(false);
    expect(isInProgressOrder("cancelado_cliente")).toBe(false);
    expect(isInProgressOrder("cancelado_falta_pagamento")).toBe(false);
  });

  it("só conta como vendido o pedido com entrega realizada", () => {
    expect(isDeliveredOrder("entrega_realizada")).toBe(true);
    expect(isDeliveredOrder("pagamento_confirmado")).toBe(false);
    expect(isDeliveredOrder("local_entrega_combinado")).toBe(false);
    expect(isDeliveredOrder("aguardando_pagamento")).toBe(false);
  });
});

describe("relatórios", () => {
  it("lucro é venda menos compra e ignora peças sem valor de compra", () => {
    const p = profitOverview([{ title: "A", price: 50, cost: 20 }, { title: "B", price: 30, cost: 35 }, { title: "C", price: 40, cost: null }]);
    expect(p.lucro).toBe(25);
    expect(p.semCusto).toBe(1);
    expect(p.itens[1]!.lucro).toBe(-5);
  });
  it("financeiro separa recebido, a receber e cancelado", () => {
    const f = financialOverview([
      { user_id: "u", status: "entrega_realizada", total: 40, created_at: "2026-01-01" },
      { user_id: "u", status: "aguardando_pagamento", total: 10, created_at: "2026-01-01" },
      { user_id: "u", status: "cancelado_cliente", total: 5, created_at: "2026-01-01" },
    ]);
    expect(f).toEqual({ recebido: 40, aReceber: 10, cancelado: 5, ticketMedio: 40 });
  });
  it("clientes ordenados de mais pedidos para menos", () => {
    const r = customerRanking([
      { user_id: "a", status: "entrega_realizada", total: 10, created_at: "2026-01-01" },
      { user_id: "b", status: "entrega_realizada", total: 10, created_at: "2026-01-01" },
      { user_id: "b", status: "cancelado_cliente", total: 10, created_at: "2026-01-02" },
    ]);
    expect(r.map((x) => x.user_id)).toEqual(["b", "a"]);
    expect(r[0]!.gasto).toBe(10);
  });
  it("status e visão geral contam por grupo", () => {
    expect(statusOverview([{ user_id: "a", status: "aguardando_pagamento", total: 10, created_at: "" }])[0]!.pedidos).toBe(1);
    const v = inventoryOverview([{ category: "feminino", tipo: "Vestido", status: "disponivel" }, { category: "feminino", tipo: "Vestido", status: "vendido" }]);
    expect(v[0]).toMatchObject({ total: 2, disponiveis: 1, vendidas: 1, tipos: [{ name: "Vestido", pecas: 2 }] });
  });
});
