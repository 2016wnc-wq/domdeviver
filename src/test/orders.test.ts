import { describe, expect, it } from "vitest";
import { salesStats } from "@/lib/orders";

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
