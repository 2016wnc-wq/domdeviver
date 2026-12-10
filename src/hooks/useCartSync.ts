import { useEffect } from "react";
import { useCartStore } from "@/stores/cartStore";

export function useCartSync() {
  const syncCart = useCartStore((state) => state.syncCart);
  useEffect(() => {
    void Promise.resolve(useCartStore.persist?.rehydrate()).then(() => syncCart());
    const onVis = () => {
      if (document.visibilityState === "visible") void syncCart();
    };
    document.addEventListener("visibilitychange", onVis);
    const timer = window.setInterval(() => void syncCart(), 30_000);
    return () => { document.removeEventListener("visibilitychange", onVis); window.clearInterval(timer); };
  }, [syncCart]);
}
