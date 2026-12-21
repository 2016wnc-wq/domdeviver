import { beforeEach, expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => vi.fn());
const live = vi.hoisted(() => ({ rows: [] as Array<{ id: string; price: number }> }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    rpc,
    storage: { from: () => ({ upload: vi.fn() }) },
    from: () => ({ select: () => ({ in: () => ({ eq: async () => ({ data: live.rows }) }) }) }),
  },
}));

import { useCartStore, type CartItem } from "@/stores/cartStore";
import { cartTotal, reconcileCart } from "@/lib/cartHold";

const item = {
  product: { node: { id: "p1", handle: "peca-unic", title: "Peça única" } },
  variantId: "p1",
  variantTitle: "Único",
  price: { amount: "50.00", currencyCode: "BRL" },
  quantity: 1,
  selectedOptions: [],
} as unknown as CartItem;

beforeEach(() => {
  useCartStore.setState({ items: [], ownerId: null, priceChanged: false });
  live.rows = [];
  vi.clearAllMocks();
});

it("avisa que a peça já está na sacola de outra cliente e quanto tempo ela tem", async () => {
  rpc.mockResolvedValue({ data: null, error: { message: "peça reservada" } });
  await expect(useCartStore.getState().addItem(item)).rejects.toThrow(
    "Esta peça já está na sacola de outra(o) cliente. Caso a compra não seja finalizada em até 30 minutos, o item retornará à vitrine",
  );
});

it("usa o preço atual da loja na sacola e avisa que o valor mudou", async () => {
  useCartStore.setState({ items: [item] });
  live.rows = [{ id: "p1", price: 65 }];
  await expect(useCartStore.getState().syncCart()).resolves.toBe(true);
  expect(cartTotal(useCartStore.getState().items)).toBe(65);
  expect(useCartStore.getState().priceChanged).toBe(true);
});

it("não avisa quando o preço continua igual e tira a peça que saiu da vitrine", () => {
  const other = { ...item, variantId: "p2" };
  const r = reconcileCart([item, other], [{ id: "p1", price: 50 }]);
  expect(r.priceChanged).toBe(false);
  expect(r.items.map((i) => i.variantId)).toEqual(["p1"]);
});

it("esvazia a sacola e libera as reservas quando a cliente sai da conta", async () => {
  rpc.mockResolvedValue({ data: null, error: null });
  useCartStore.setState({ items: [item], ownerId: "ana" });
  await useCartStore.getState().setOwner(null);
  expect(useCartStore.getState().items).toEqual([]);
  expect(rpc).toHaveBeenCalledWith("release_hold", expect.objectContaining({ _product_id: "p1" }));
});

it("não passa a sacola de uma conta para outra no mesmo aparelho", async () => {
  rpc.mockResolvedValue({ data: null, error: null });
  useCartStore.setState({ items: [item], ownerId: "ana" });
  await useCartStore.getState().setOwner("bia");
  expect(useCartStore.getState().items).toEqual([]);
  expect(useCartStore.getState().ownerId).toBe("bia");
});

it("mantém a sacola quando a mesma conta volta", async () => {
  useCartStore.setState({ items: [item], ownerId: "ana" });
  await useCartStore.getState().setOwner("ana");
  expect(useCartStore.getState().items).toHaveLength(1);
});
