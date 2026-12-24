export const VISIT_IDLE_MS = 30 * 60 * 1000;
export const VISIT_PAGE_SIZE = 25;

export function brasilDate(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

export function visitDuration(seconds: number) {
  const value = Math.max(0, Math.floor(seconds));
  return `${Math.floor(value / 60)} min ${value % 60} s`;
}

export type VisitRow = { id: string; started_at: string; last_seen_at: string; active_seconds: number; user_id: string | null; nome: string; email: string | null; telefone: string | null };
export type VisitReport = { month_total: number; day_total: number; total: number; first_recorded_at: string | null; daily: Array<{ day: string; visits: number }>; rows: VisitRow[] };

export function needsNewVisit(owner: string | null, nextOwner: string | null, lastSeen: number, now: number) {
  return owner !== nextOwner || now - lastSeen > VISIT_IDLE_MS;
}