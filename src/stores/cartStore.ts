import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { supabase } from "@/integrations/supabase/client";
import type { ShopifyProduct } from "@/lib/shopify";
import { holdToken, isExpired } from "@/lib/cartHold";

export interface CartItem {
  product: ShopifyProduct;
  variantId: string; // = id da peça
  variantTitle: string;
  price: { amount: string; currencyCode: string };
  quantity: number;
  selectedOptions: Array<{ name: string; value: string }>;
  /** Fim da reserva de 30 minutos. */
  expiresAt?: string;
}

interface CartStore {
  items: CartItem[];
  isLoading: boolean;
  isSyncing: boolean;
  addItem: (item: CartItem) => Promise<void>;
  removeItem: (variantId: string) => Promise<void>;
  clearCart: () => void;
  /** Tira da sacola peças que já foram reservadas ou vendidas. */
  syncCart: () => Promise<void>;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      isLoading: false,
      isSyncing: false,
      addItem: async (item) => {
        if (!useCartStore.persist?.hasHydrated()) await useCartStore.persist?.rehydrate();
        if (get().items.some((i) => i.variantId === item.variantId)) return;
        const { data, error } = await supabase.rpc("hold_product", { _product_id: item.variantId, _token: holdToken() });
        if (error) throw new Error("Esta peça já está na sacola de outra(o) cliente. Caso a compra não seja finalizada em até 30 minutos, o item retornará à vitrine");
        set({ items: [...get().items, { ...item, quantity: 1, expiresAt: data as string }] }); // peça única
      },
      removeItem: async (variantId) => {
        set({ items: get().items.filter((i) => i.variantId !== variantId) });
        await supabase.rpc("release_hold", { _product_id: variantId, _token: holdToken() });
      },
      clearCart: () => set({ items: [] }),
      syncCart: async () => {
        const { isSyncing } = get();
        const fresh = get().items.filter((i) => !isExpired(i.expiresAt));
        if (fresh.length !== get().items.length) set({ items: fresh });
        const items = fresh;
        if (!items.length || isSyncing) return;
        set({ isSyncing: true });
        try {
          const { data } = await supabase.from("products").select("id").in("id", items.map((i) => i.variantId)).eq("status", "disponivel");
          if (data) {
            const ok = new Set(data.map((d) => d.id));
            set({ items: get().items.filter((i) => ok.has(i.variantId)) });
          }
        } finally {
          set({ isSyncing: false });
        }
      },
    }),
    {
      name: "rca-sacola",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (s) => ({ items: s.items }),
    },
  ),
);
