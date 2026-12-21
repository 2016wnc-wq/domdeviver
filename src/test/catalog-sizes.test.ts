import { describe, expect, it } from "vitest";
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