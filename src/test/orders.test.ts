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
