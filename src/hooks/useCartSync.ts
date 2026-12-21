import { useEffect } from "react";
import { useCartStore } from "@/stores/cartStore";
import { CATALOG_CHANGED_EVENT } from "@/hooks/useCatalogSync";
import { supabase } from "@/integrations/supabase/client";

export function useCartSync() {
  const syncCart = useCartStore((state) => state.syncCart);
  useEffect(() => {
    void Promise.resolve(useCartStore.persist?.rehydrate()).then(() => syncCart());
    const onVis = () => {
      if (document.visibilityState === "visible") void syncCart();
    };
    const onCatalogChange = () => void syncCart();
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener(CATALOG_CHANGED_EVENT, onCatalogChange);
    const timer = window.setInterval(() => void syncCart(), 30_000);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener(CATALOG_CHANGED_EVENT, onCatalogChange);
      window.clearInterval(timer);
    };
  }, [syncCart]);

  // A sacola pertence a uma conta: ao sair, ou ao entrar com outra, ela é esvaziada.
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== "INITIAL_SESSION" && event !== "SIGNED_IN" && event !== "SIGNED_OUT") return;
      const userId = session?.user.id ?? null;
      setTimeout(() => void useCartStore.getState().setOwner(userId), 0);
    });
    return () => data.subscription.unsubscribe();
  }, []);
}
