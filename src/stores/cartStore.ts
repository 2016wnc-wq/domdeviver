import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { supabase } from "@/integrations/supabase/client";
import type { ShopifyProduct } from "@/lib/shopify";

export interface CartItem {
  product: ShopifyProduct;
  variantId: string; // = id da peça
  variantTitle: string;
  price: { amount: string; currencyCode: string };
  quantity: number;
  selectedOptions: Array<{ name: string; value: string }>;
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
        set({ items: [...get().items, { ...item, quantity: 1 }] }); // peça única
      },
      removeItem: async (variantId) => {
        set({ items: get().items.filter((i) => i.variantId !== variantId) });
      },
      clearCart: () => set({ items: [] }),
      syncCart: async () => {
        const { items, isSyncing } = get();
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
