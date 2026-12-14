import { useEffect } from "react";
import type { QueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const CATALOG_CHANGED_EVENT = "rca-catalog-changed";
const CATALOG_CHANNEL = "catalog-public";
const REFRESH_DEBOUNCE_MS = 150;
const RECONNECT_STALE_MS = 10_000;

/** Atualiza vitrines e avisa sacola e painel, que mantêm estado próprio. */
export function invalidateCatalog(queryClient: QueryClient) {
  window.dispatchEvent(new Event(CATALOG_CHANGED_EVENT));
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ["products"] }),
    queryClient.invalidateQueries({ queryKey: ["product"] }),
  ]);
}

export function hasStaleCatalogQuery(queryClient: QueryClient, now = Date.now()) {
  return queryClient.getQueryCache().findAll().some((query) => {
    const rootKey = query.queryKey[0];
    if (rootKey !== "products" && rootKey !== "product") return false;
    const state = query.state;
    return state.fetchStatus === "idle" && (state.dataUpdatedAt === 0 || now - state.dataUpdatedAt > RECONNECT_STALE_MS);
  });
}

/** Uma assinatura por página; o evento público não carrega dados das peças. */
export function useCatalogSync(queryClient: QueryClient) {
  useEffect(() => {
    let timer: number | undefined;
    let hasSubscribed = false;

    const refresh = () => {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        timer = undefined;
        void invalidateCatalog(queryClient);
      }, REFRESH_DEBOUNCE_MS);
    };

    const channel = supabase
      .channel(CATALOG_CHANNEL)
      .on("broadcast", { event: "catalog_changed" }, refresh)
      .subscribe((status) => {
        if (status !== "SUBSCRIBED") return;
        if (hasSubscribed) {
          // Eventos durante uma queda de conexão não são retransmitidos.
          refresh();
          return;
        }
        hasSubscribed = true;
        if (hasStaleCatalogQuery(queryClient)) refresh();
      });

    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [queryClient]);
}
