export type BodyType = "feminino" | "masculino";

export interface BodyMeasures {
  busto: number;
  cintura: number;
  quadril: number;
  altura: number;
}

export const DEFAULT_BODY: Record<BodyType, BodyMeasures> = {
  feminino: { busto: 90, cintura: 72, quadril: 98, altura: 165 },
  masculino: { busto: 100, cintura: 86, quadril: 100, altura: 177 },
};

export const BODY_LIMITS = {
  busto: [60, 150], cintura: [50, 140], quadril: [60, 160], altura: [130, 205],
} as const;

export type FitStatus = "apertado" | "justo" | "confortavel" | "folgado";

export interface FitResult {
  key: "busto" | "cintura" | "quadril";
  garment: number;
  body: number;
  diff: number;
  status: FitStatus;
}

/** Garment circumference minus body circumference, in cm. */
export function fitStatus(diff: number): FitStatus {
  if (diff < 0) return "apertado";
  if (diff < 4) return "justo";
  if (diff <= 14) return "confortavel";
  return "folgado";
}

export function compareFit(garment: Record<string, number>, body: BodyMeasures): FitResult[] {
  const keys = ["busto", "cintura", "quadril"] as const;
  const out: FitResult[] = [];
  for (const key of keys) {
    const g = garment[key];
    if (g === undefined) continue;
    const diff = Math.round((g - body[key]) * 10) / 10;
    out.push({ key, garment: g, body: body[key], diff, status: fitStatus(diff) });
  }
  return out;
}

/** Garments measured from the waist down; everything else from the shoulder. */
export const WAIST_START = new Set(["saia", "bermuda", "calca", "short"]);

/** Body landmarks as fractions of total height (from the floor). */
export const LANDMARKS = {
  shoulder: 0.818,
  bust: 0.72,
  waist: 0.62,
  hip: 0.52,
  crotch: 0.47,
  midThigh: 0.4,
  knee: 0.285,
  midCalf: 0.18,
  ankle: 0.04,
} as const;

/** Height (cm from floor) where the hem falls on this body. */
export function hemHeight(peca: string, comprimento: number, altura: number) {
  const start = WAIST_START.has(peca) ? LANDMARKS.waist : LANDMARKS.shoulder;
  return Math.max(0, start * altura - comprimento);
}

export function hemLabel(peca: string, comprimento: number, altura: number) {
  const r = hemHeight(peca, comprimento, altura) / altura;
  if (r > LANDMARKS.waist - 0.02) return "acima da cintura";
  if (r > LANDMARKS.hip) return "entre a cintura e o quadril";
  if (r > LANDMARKS.crotch - 0.02) return "na altura do quadril";
  if (r > LANDMARKS.midThigh) return "no alto da coxa";
  if (r > LANDMARKS.knee + 0.03) return "no meio da coxa";
  if (r > LANDMARKS.knee - 0.03) return "na altura do joelho";
  if (r > LANDMARKS.midCalf) return "abaixo do joelho (midi)";
  if (r > LANDMARKS.ankle + 0.03) return "na canela";
  return "nos tornozelos (longo)";
}
