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

export function pixPayload(o: { key: string; name: string; city?: string; amount: number; txid?: string }): string {
  const txid = (o.txid ?? "").replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "***";
  const body =
    f("00", "01") +
    f("26", f("00", "br.gov.bcb.pix") + f("01", o.key.trim())) +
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
