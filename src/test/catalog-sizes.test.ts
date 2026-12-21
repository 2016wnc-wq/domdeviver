import { describe, expect, it } from "vitest";
import { chunk, SIGN_BATCH } from "@/lib/imageBatch";
import { isFootwear, productSizes } from "@/lib/catalog";

describe("tamanhos de calçados", () => {
  it.each(["Sapatos", "Sandália", "Chinelos", "Botas", "Tênis", "Outros calçados", "sapato", "Sapatilha", "Calçados infantis"])("oferece todos os números de 24 a 48 para %s", (tipo) => {
    expect(isFootwear(tipo)).toBe(true);
    expect(productSizes("feminino", tipo)).toEqual(Array.from({ length: 25 }, (_, i) => String(24 + i)));
  });
  it("usa a numeração de calçados também em masculino e infantojuvenil", () => {
    for (const category of ["masculino", "infantojuvenil"]) {
      expect(productSizes(category, "Botas")).toEqual(productSizes("feminino", "Botas"));
    }
  });
  it("preserva os tamanhos de roupas e a ausência de tamanho para brinquedos", () => {
    expect(productSizes("feminino", "Vestido")).toEqual(["PP", "P", "M", "G", "GG"]);
    expect(productSizes("masculino", "Camisa")).toEqual(["PP", "P", "M", "G", "GG"]);
    expect(productSizes("infantojuvenil", "Blusa")).toEqual(["10", "12", "13", "14", "16"]);
    expect(productSizes("brinquedos", "Brinquedo")).toEqual([]);
  });
});
import { filterBySearch } from "@/lib/catalog";

describe("busca do painel", () => {
  const items = [
    { title: "Vestido floral", category: "feminino", tipo: "Vestidos", tamanho: "M" },
    { title: "Calça jeans", category: "masculino", tipo: "Calças", tamanho: "G" },
  ];
  it("encontra por título, tipo ou categoria sem diferenciar acentos", () => {
    expect(filterBySearch(items, "calca")).toEqual([items[1]]);
    expect(filterBySearch(items, "FLORAL vestido")).toEqual([items[0]]);
    expect(filterBySearch(items, "masculino")).toEqual([items[1]]);
    expect(filterBySearch(items, "bolsa")).toEqual([]);
  });
  it("mostra tudo quando a busca está vazia", () => {
    expect(filterBySearch(items, "  ")).toEqual(items);
  });
});

it("divide as fotos da vitrine em lotes que o servidor aceita", () => {
  const paths = Array.from({ length: SIGN_BATCH * 2 + 1 }, (_, i) => `foto-${i}.jpg`);
  const parts = chunk(paths, SIGN_BATCH);
  expect(parts.map((p) => p.length)).toEqual([SIGN_BATCH, SIGN_BATCH, 1]);
  expect(parts.flat()).toEqual(paths);
});
