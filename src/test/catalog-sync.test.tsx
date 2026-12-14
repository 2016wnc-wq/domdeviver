import { act, renderHook } from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CATALOG_CHANGED_EVENT, useCatalogSync } from "@/hooks/useCatalogSync";

const realtime = vi.hoisted(() => ({
  onBroadcast: undefined as (() => void) | undefined,
  onStatus: undefined as ((status: string) => void) | undefined,
  removeChannel: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    channel: vi.fn(() => {
      const channel = {
        on: vi.fn((_type: string, _filter: { event: string }, callback: () => void) => {
          realtime.onBroadcast = callback;
          return channel;
        }),
        subscribe: vi.fn((callback: (status: string) => void) => {
          realtime.onStatus = callback;
          return channel;
        }),
      };
      return channel;
    }),
    removeChannel: realtime.removeChannel,
  },
}));

describe("sincronização do catálogo", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    realtime.onBroadcast = undefined;
    realtime.onStatus = undefined;
    realtime.removeChannel.mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("recarrega vitrines e avisa sacola e painel quando uma peça muda", () => {
    const queryClient = new QueryClient();
    const invalidate = vi.spyOn(queryClient, "invalidateQueries").mockImplementation(() => Promise.resolve());
    const onCatalogChanged = vi.fn();
    window.addEventListener(CATALOG_CHANGED_EVENT, onCatalogChanged);

    const { unmount } = renderHook(() => useCatalogSync(queryClient));
    act(() => realtime.onBroadcast?.());
    act(() => vi.advanceTimersByTime(200));

    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["products"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["product"] });
    expect(onCatalogChanged).toHaveBeenCalledOnce();

    unmount();
    expect(realtime.removeChannel).toHaveBeenCalledOnce();
    window.removeEventListener(CATALOG_CHANGED_EVENT, onCatalogChanged);
  });

  it("preserva dados recentes na primeira conexão e recarrega após reconectar", () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(["products"], []);
    const invalidate = vi.spyOn(queryClient, "invalidateQueries").mockImplementation(() => Promise.resolve());

    renderHook(() => useCatalogSync(queryClient));
    act(() => realtime.onStatus?.("SUBSCRIBED"));
    act(() => vi.advanceTimersByTime(200));
    expect(invalidate).not.toHaveBeenCalled();

    act(() => realtime.onStatus?.("SUBSCRIBED"));
    act(() => vi.advanceTimersByTime(200));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["products"] });
  });
});
