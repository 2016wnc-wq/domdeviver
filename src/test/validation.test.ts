import { describe, expect, it } from "vitest";
import { isValidCpf, isValidPhone, normalizeEmail, normalizePhone, isDuplicateEmailSignup } from "@/lib/validation";

describe("CPF", () => {
  it("aceita CPF válido", () => expect(isValidCpf("529.982.247-25")).toBe(true));
  it("recusa dígito verificador errado", () => expect(isValidCpf("529.982.247-24")).toBe(false));
  it("recusa dígitos repetidos", () => expect(isValidCpf("111.111.111-11")).toBe(false));
});
describe("Telefone", () => {
  it("aceita DDD + celular", () => expect(isValidPhone("(21) 98902-0719")).toBe(true));
  it("recusa sem DDD", () => expect(isValidPhone("98902-0719")).toBe(false));
  it("considera o mesmo telefone com espaços, pontuação e código do Brasil", () => {
    expect(normalizePhone("+55 (21) 98902-0719")).toBe("21989020719");
    expect(normalizePhone("(21) 98902-0719")).toBe("21989020719");
    expect(normalizePhone("21989020719")).toBe("21989020719");
    expect(normalizePhone("(21) 98902-0720")).not.toBe("21989020719");
  });
});
describe("E-mail único", () => {
  it("normaliza letras maiúsculas e espaços antes de cadastrar", () => {
    expect(normalizeEmail(" Cliente@Example.com ")).toBe("cliente@example.com");
  });
  it("não considera uma resposta de e-mail já cadastrado como nova conta", () => {
    expect(isDuplicateEmailSignup({ identities: [] })).toBe(true);
    expect(isDuplicateEmailSignup({ identities: [{ id: "nova-identidade" }] })).toBe(false);
    expect(isDuplicateEmailSignup(null)).toBe(false);
  });
});
