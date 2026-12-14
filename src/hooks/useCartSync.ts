import { useEffect } from "react";
import { useCartStore } from "@/stores/cartStore";
import { CATALOG_CHANGED_EVENT } from "@/hooks/useCatalogSync";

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
}
