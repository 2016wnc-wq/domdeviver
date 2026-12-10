import { describe, expect, it } from "vitest";
import { isValidCpf, isValidPhone } from "@/lib/validation";

describe("CPF", () => {
  it("aceita CPF válido", () => expect(isValidCpf("529.982.247-25")).toBe(true));
  it("recusa dígito verificador errado", () => expect(isValidCpf("529.982.247-24")).toBe(false));
  it("recusa dígitos repetidos", () => expect(isValidCpf("111.111.111-11")).toBe(false));
});
describe("Telefone", () => {
  it("aceita DDD + celular", () => expect(isValidPhone("(21) 98902-0719")).toBe(true));
  it("recusa sem DDD", () => expect(isValidPhone("98902-0719")).toBe(false));
});
