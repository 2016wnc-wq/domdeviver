import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { brasilDate, needsNewVisit, visitDuration, VISIT_IDLE_MS } from "@/lib/visits";
import { useVisitTracking } from "@/hooks/useVisitTracking";

const api = vi.hoisted(() => ({ rpc: vi.fn(), authCallback: undefined as ((event: string, session: { user: { id: string } } | null) => void) | undefined }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  rpc: api.rpc,
  auth: {
    getSession: vi.fn(async () => ({ data: { session: null } })),
    onAuthStateChange: vi.fn((callback) => { api.authCallback = callback; return { data: { subscription: { unsubscribe: vi.fn() } } }; }),
  },
} }));

describe("regras de visitas", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    sessionStorage.clear();
    api.rpc.mockReset().mockResolvedValue({ data: true, error: null });
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
  });
  afterEach(() => vi.useRealTimers());

  it("conta visitante sem login e acumula tempo apenas com a página visível", async () => {
    const { unmount } = renderHook(() => useVisitTracking());
    await act(async () => {});
    expect(api.rpc).toHaveBeenCalledWith("record_visit", { _token: expect.any(String), _active_seconds: 0 });
    await act(async () => { vi.advanceTimersByTime(30000); });
    expect(api.rpc).toHaveBeenLastCalledWith("record_visit", { _token: expect.any(String), _active_seconds: 30 });
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
    await act(async () => { document.dispatchEvent(new Event("visibilitychange")); });
    const count = api.rpc.mock.calls.length;
    await act(async () => { vi.advanceTimersByTime(60000); });
    expect(api.rpc.mock.calls).toHaveLength(count);
    unmount();
  });

  it("troca a sessão ao entrar, sair ou mudar de conta sem atribuir visita alheia", async () => {
    const { unmount } = renderHook(() => useVisitTracking());
    await act(async () => {});
    const guest = api.rpc.mock.calls[0]?.[1]._token;
    await act(async () => api.authCallback?.("SIGNED_IN", { user: { id: "cliente-a" } }));
    const userA = api.rpc.mock.calls.at(-1)?.[1]._token;
    expect(userA).not.toBe(guest);
    await act(async () => api.authCallback?.("TOKEN_REFRESHED", { user: { id: "cliente-a" } }));
    expect(api.rpc.mock.calls.at(-1)?.[1]._token).toBe(userA);
    await act(async () => api.authCallback?.("SIGNED_IN", { user: { id: "cliente-b" } }));
    const userB = api.rpc.mock.calls.at(-1)?.[1]._token;
    expect(userB).not.toBe(userA);
    await act(async () => api.authCallback?.("SIGNED_OUT", null));
    expect(api.rpc.mock.calls.at(-1)?.[1]._token).not.toBe(userB);
    unmount();
  });

  it("mantém a mesma visita no recarregamento e inicia outra após 30 minutos sem sinais", async () => {
    const first = renderHook(() => useVisitTracking());
    await act(async () => {});
    const token = api.rpc.mock.calls[0]?.[1]._token;
    first.unmount();
    const second = renderHook(() => useVisitTracking());
    await act(async () => {});
    expect(api.rpc.mock.calls.at(-1)?.[1]._token).toBe(token);
    second.unmount();
    vi.advanceTimersByTime(VISIT_IDLE_MS + 1);
    const third = renderHook(() => useVisitTracking());
    await act(async () => {});
    expect(api.rpc.mock.calls.at(-1)?.[1]._token).not.toBe(token);
    third.unmount();
  });

  it("usa o dia de Brasília e apresenta a duração acumulada", () => {
    expect(brasilDate(new Date("2026-12-25T01:00:00Z"))).toBe("2026-12-24");
    expect(visitDuration(125)).toBe("2 min 5 s");
    expect(needsNewVisit(null, null, 0, VISIT_IDLE_MS)).toBe(false);
    expect(needsNewVisit(null, null, 0, VISIT_IDLE_MS + 1)).toBe(true);
  });

  it("uma falha de contagem não interrompe a navegação nem cria visitas duplicadas", async () => {
    api.rpc.mockResolvedValue({ data: null, error: { message: "Offline" } });
    const { unmount } = renderHook(() => useVisitTracking());
    await act(async () => {});
    const token = api.rpc.mock.calls[0]?.[1]._token;
    await act(async () => { vi.advanceTimersByTime(30000); });
    expect(api.rpc.mock.calls.at(-1)?.[1]._token).toBe(token);
    unmount();
  });
});