import { describe, expect, it } from "vitest";
import { compareFit, fitStatus, hemLabel } from "@/lib/fit";

describe("provador: caimento", () => {
  it("peça menor que o corpo fica apertada", () => {
    expect(fitStatus(-2)).toBe("apertado");
  });
  it("peça próxima da medida veste justa", () => {
    expect(fitStatus(0)).toBe("justo");
  });
  it("peça maior veste com folga", () => {
    expect(fitStatus(6)).toBe("confortavel");
    expect(fitStatus(20)).toBe("folgado");
  });
  it("compara só as medidas cadastradas na peça", () => {
    const r = compareFit({ busto: 92 }, { busto: 88, cintura: 70, quadril: 96, altura: 165 });
    expect(r).toHaveLength(1);
    expect(r[0]?.diff).toBe(4);
  });
  it("vestido de 112 cm em pessoa de 165 cm termina na canela", () => {
    expect(hemLabel("vestido", 112, 165)).toBe("na canela");
  });
});
