export const HOLD_MINUTES = 30;
const KEY = "rca-hold-token";
/** Identificador anônimo desta sacola, usado para reservar peças por 30 minutos. */
export function holdToken(): string {
  let t = localStorage.getItem(KEY);
  if (!t) { t = crypto.randomUUID(); localStorage.setItem(KEY, t); }
  return t;
}
export const isExpired = (expiresAt: string | undefined, now = Date.now()) =>
  !!expiresAt && new Date(expiresAt).getTime() <= now;
