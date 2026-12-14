import { describe, expect, it } from "vitest";
import { normalizePixKey, crc16, orderCode, pixPayload, whatsappLink } from "@/lib/pix";

describe("pix", () => {
  it("CRC16 padrão CCITT", () => expect(crc16("123456789")).toBe("29B1"));
  it("inclui chave e valor exato da compra", () => {
    const p = pixPayload({ key: "a@b.com", name: "Gabriella", amount: 34.9, txid: "DB7D8308" });
    expect(p).toContain("0107a@b.com");
    expect(p).toContain("540534.90");
    expect(p.slice(-4)).toBe(crc16(p.slice(0, -4)));
  });
  it("número do pedido curto", () => expect(orderCode("db7d8308-c8a0-4f98")).toBe("DB7D8308"));
  it("WhatsApp com DDI do Brasil", () => {
    expect(whatsappLink("(21) 98888-7777", "oi")).toBe("https://wa.me/5521988887777?text=oi");
    expect(whatsappLink("", "oi")).toBeNull();
  });
  it("chave Pix no padrão do Banco Central", () => {
    expect(normalizePixKey("(21)988254449")).toBe("+5521988254449");
    expect(normalizePixKey("21 98825-4449")).toBe("+5521988254449");
    expect(normalizePixKey("+55 21 98825-4449")).toBe("+5521988254449");
    expect(normalizePixKey("123.456.789-09")).toBe("12345678909");
    expect(normalizePixKey(" Loja@Email.com ")).toBe("loja@email.com");
    expect(pixPayload({ key: "(21)988254449", name: "V", amount: 1 })).toContain("0114+5521988254449");
  });
});
