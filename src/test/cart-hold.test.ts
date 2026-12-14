import { beforeEach, expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { rpc, storage: { from: () => ({ upload: vi.fn() }) } },
}));

import { useCartStore, type CartItem } from "@/stores/cartStore";

const item = {
  product: { node: { id: "p1", handle: "peca-unic", title: "Peça única" } },
  variantId: "p1",
  variantTitle: "Único",
  price: { amount: "50.00", currencyCode: "BRL" },
  quantity: 1,
  selectedOptions: [],
} as unknown as CartItem;

beforeEach(() => {
  useCartStore.setState({ items: [] });
  vi.clearAllMocks();
});

it("avisa que a peça já está na sacola de outra cliente e quanto tempo ela tem", async () => {
  rpc.mockResolvedValue({ data: null, error: { message: "peça reservada" } });
  await expect(useCartStore.getState().addItem(item)).rejects.toThrow(
    "Esta peça já está na sacola de outra(o) cliente. Caso a compra não seja finalizada em até 30 minutos, o item retornará à vitrine",
  );
});
