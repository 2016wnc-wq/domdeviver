/** Quantas fotos a vitrine pede por vez ao armazenamento. */
export const SIGN_BATCH = 200;

export function chunk<T>(list: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}
