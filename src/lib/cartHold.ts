export const HOLD_MINUTES = 30;
const KEY = "rca-hold-token";
/** Identificador anônimo desta sacola, usado para reservar peças por 30 minutos. */
export function holdToken(): string {
  let t = localStorage.getItem(KEY);
  if (!t) { t = crypto.randomUUID(); localStorage.setItem(KEY, t); }
  return t;
}
/**
 * Compara a sacola com as peças ainda disponíveis: tira as que saíram da vitrine
 * e troca o preço guardado pelo preço atual da loja.
 */
export function reconcileCart<T extends { variantId: string; price: { amount: string; currencyCode: string } }>(
  items: T[],
  rows: Array<{ id: string; price: number }>,
): { items: T[]; priceChanged: boolean } {
  const live = new Map(rows.map((r) => [r.id, Number(r.price)]));
  let priceChanged = false;
  const next: T[] = [];
  for (const item of items) {
    const price = live.get(item.variantId);
    if (price === undefined) continue;
    if (Math.round(parseFloat(item.price.amount) * 100) === Math.round(price * 100)) next.push(item);
    else {
      priceChanged = true;
      next.push({ ...item, price: { ...item.price, amount: String(price) } });
    }
  }
  return { items: next, priceChanged };
}
/** Total da sacola em reais, arredondado em centavos (mesma conta na sacola, na revisão e no pedido). */
export const cartTotal = (items: Array<{ price: { amount: string } }>) =>
  Math.round(items.reduce((s, i) => s + parseFloat(i.price.amount), 0) * 100) / 100;
export const isExpired = (expiresAt: string | undefined, now = Date.now()) =>
  !!expiresAt && new Date(expiresAt).getTime() <= now;
