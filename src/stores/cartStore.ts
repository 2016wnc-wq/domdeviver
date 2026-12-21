import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { supabase } from "@/integrations/supabase/client";
import type { ShopifyProduct } from "@/lib/shopify";
import { holdToken, isExpired, reconcileCart } from "@/lib/cartHold";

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
  /** Conta dona desta sacola; outra conta no mesmo aparelho começa com a sacola vazia. */
  ownerId: string | null;
  /** A loja mudou o preço de uma peça que estava na sacola. */
  priceChanged: boolean;
  clearCart: () => void;
  /** Esvazia a sacola e devolve as peças à vitrine. */
  resetCart: () => Promise<void>;
  /** Liga a sacola à conta que entrou; se for outra conta, ou ninguém, esvazia. */
  setOwner: (userId: string | null) => Promise<void>;
  /** Tira peças já reservadas ou vendidas e atualiza os preços. Devolve true se algum preço mudou. */
  syncCart: () => Promise<boolean>;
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
      ownerId: null,
      priceChanged: false,
      clearCart: () => set({ items: [], priceChanged: false }),
      resetCart: async () => {
        const ids = get().items.map((i) => i.variantId);
        set({ items: [], priceChanged: false, ownerId: null });
        await Promise.all(ids.map((id) => supabase.rpc("release_hold", { _product_id: id, _token: holdToken() })));
      },
      setOwner: async (userId) => {
        if (!useCartStore.persist?.hasHydrated()) await useCartStore.persist?.rehydrate();
        const { ownerId, items } = get();
        if (ownerId === userId) return;
        // Sacolas antigas, sem dona registrada, ficam com a primeira conta que entrar.
        if (userId && (!ownerId || !items.length)) return void set({ ownerId: userId });
        await get().resetCart();
        set({ ownerId: userId });
      },
      syncCart: async () => {
        const fresh = get().items.filter((i) => !isExpired(i.expiresAt));
        if (fresh.length !== get().items.length) set({ items: fresh });
        if (!fresh.length) {
          if (get().priceChanged) set({ priceChanged: false });
          return false;
        }
        if (get().isSyncing) return false;
        set({ isSyncing: true });
        try {
          const { data } = await supabase.from("products").select("id, price").in("id", fresh.map((i) => i.variantId)).eq("status", "disponivel");
          if (!data) return false;
          const { items, priceChanged } = reconcileCart(get().items, data);
          set({ items, priceChanged: items.length > 0 && (priceChanged || get().priceChanged) });
          return priceChanged;
        } finally {
          set({ isSyncing: false });
        }
      },
    }),
    {
      name: "rca-sacola",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (s) => ({ items: s.items, ownerId: s.ownerId }),
    },
  ),
);
