/** Gera o código Pix "copia e cola" (BR Code estático) com valor e identificador. */
const f = (id: string, v: string) => id + String(v.length).padStart(2, "0") + v;

export function crc16(s: string): string {
  let crc = 0xffff;
  for (let i = 0; i < s.length; i++) {
    crc ^= s.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

const clean = (s: string, max: number) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9 ]/g, "").trim().toUpperCase().slice(0, max);

/** Formata a chave no padrão do Banco Central: telefone +55..., CPF/CNPJ só dígitos, e-mail minúsculo, aleatória em minúsculas. */
export function normalizePixKey(raw: string): string {
  const k = raw.trim();
  if (!k) return "";
  if (k.includes("@")) return k.replace(/\s/g, "").toLowerCase();
  if (/^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i.test(k.replace(/\s/g, ""))) {
    const h = k.replace(/[^0-9a-f]/gi, "").toLowerCase();
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }
  const d = k.replace(/\D/g, "");
  if (k.startsWith("+")) return "+" + d;
  if (/[.\/]/.test(k) && (d.length === 11 || d.length === 14)) return d; // CPF/CNPJ pontuado
  if ((d.length === 12 || d.length === 13) && d.startsWith("55")) return "+" + d;
  if (/[()\s]/.test(k) || /^[1-9]{2}9\d{8}$/.test(d)) {
    if (d.length === 10 || d.length === 11) return "+55" + d;
  }
  return d.length === 11 || d.length === 14 ? d : k;
}

export function pixPayload(o: { key: string; name: string; city?: string; amount: number; txid?: string }): string {
  const txid = (o.txid ?? "").replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "***";
  const body =
    f("00", "01") +
    f("26", f("00", "br.gov.bcb.pix") + f("01", normalizePixKey(o.key))) +
    f("52", "0000") + f("53", "986") +
    (o.amount > 0 ? f("54", o.amount.toFixed(2)) : "") +
    f("58", "BR") + f("59", clean(o.name, 25) || "RECEBEDOR") + f("60", clean(o.city ?? "Rio de Janeiro", 15)) +
    f("62", f("05", txid)) + "6304";
  return body + crc16(body);
}

export const orderCode = (id: string) => id.replace(/-/g, "").slice(0, 8).toUpperCase();

export function whatsappLink(phone: string, text: string): string | null {
  let d = phone.replace(/\D/g, "");
  if (!d) return null;
  if (d.length <= 11) d = "55" + d;
  return `https://wa.me/${d}?text=${encodeURIComponent(text)}`;
}
