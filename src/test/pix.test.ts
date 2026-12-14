import { describe, expect, it } from "vitest";
import { crc16, orderCode, pixPayload, whatsappLink } from "@/lib/pix";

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
});
