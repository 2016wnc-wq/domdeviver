import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ProductForm } from "@/components/admin/ProductForm";

const mocks = vi.hoisted(() => ({ from: vi.fn(), rpc: vi.fn(), error: vi.fn(), upload: vi.fn() }));
vi.mock("sonner", () => ({ toast: { error: mocks.error, success: vi.fn() } }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: mocks.from, rpc: mocks.rpc, storage: { from: () => ({ upload: mocks.upload }) } } }));
vi.mock("@/lib/shopify", () => ({ IMAGE_BUCKET: "product-images", resolveAdminImageUrls: async () => ({}) }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

it("troca tamanhos de roupas por 24 a 48 e limpa seleções incompatíveis", async () => {
  await act(async () => { render(<ProductForm product={null} onDone={vi.fn()} />); });
  const tipo = screen.getByLabelText("Tipo de peça (subcategoria)");
  const tamanho = screen.getByLabelText("Tamanho");
  fireEvent.change(tamanho, { target: { value: "M" } });
  fireEvent.change(tipo, { target: { value: "Sapatos" } });
  expect(tamanho).toHaveValue("");
  expect(within(tamanho).getAllByRole("option").map((o) => o.getAttribute("value") ?? o.textContent)).toEqual(["", ...Array.from({ length: 25 }, (_, i) => String(24 + i))]);
  fireEvent.change(tamanho, { target: { value: "38" } });
  fireEvent.change(tipo, { target: { value: "Botas" } });
  expect(tamanho).toHaveValue("38");
  fireEvent.change(tipo, { target: { value: "Macaquinho" } });
  expect(tamanho).toHaveValue("");
  expect(within(tamanho).getByRole("option", { name: /^M$/ })).toBeInTheDocument();
  expect(within(tamanho).queryByRole("option", { name: /^38$/ })).not.toBeInTheDocument();
});

it("não cadastra uma peça sem foto", async () => {
  await act(async () => { render(<ProductForm product={null} onDone={vi.fn()} />); });
  fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "Peça real" } });
  fireEvent.change(screen.getByLabelText("Preço (R$)"), { target: { value: "50" } });
  fireEvent.click(screen.getByRole("button", { name: "Salvar peça" }));
  expect(mocks.error).toHaveBeenCalled();
  expect(mocks.from).not.toHaveBeenCalled();
});

it("não permite salvar enquanto a foto está sendo enviada", async () => {
  mocks.upload.mockReturnValue(new Promise(() => {}));
  await act(async () => { render(<ProductForm product={null} onDone={vi.fn()} />); });
  fireEvent.change(screen.getByLabelText("+ Adicionar fotos"), { target: { files: [new File(["photo"], "foto.jpg", { type: "image/jpeg" })] } });
  expect(screen.getByRole("button", { name: "" })).toBeDisabled();
  expect(mocks.from).not.toHaveBeenCalled();
});
it("grava a peça e o valor de compra juntos e, se falhar, não cria um anúncio pela metade", async () => {
  mocks.upload.mockResolvedValue({ error: null });
  mocks.rpc.mockResolvedValueOnce({ data: null, error: { message: "falha" } }).mockResolvedValueOnce({ data: "id-1", error: null });
  const onDone = vi.fn();
  await act(async () => { render(<ProductForm product={null} onDone={onDone} />); });
  fireEvent.change(screen.getByLabelText("+ Adicionar fotos"), { target: { files: [new File(["photo"], "foto.jpg", { type: "image/jpeg" })] } });
  await waitFor(() => expect(screen.getByRole("button", { name: "Remover foto" })).toBeInTheDocument());
  fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "Vestido azul" } });
  fireEvent.change(screen.getByLabelText("Preço (R$)"), { target: { value: "50" } });
  fireEvent.change(screen.getByLabelText(/Valor de compra/), { target: { value: "12,50" } });
  fireEvent.change(screen.getByLabelText("Tipo de peça (subcategoria)"), { target: { value: "Vestido" } });

  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Salvar peça" })); });
  expect(onDone).not.toHaveBeenCalled();
  expect(mocks.error).toHaveBeenCalled();

  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Salvar peça" })); });
  expect(onDone).toHaveBeenCalledTimes(1);
  expect(mocks.rpc).toHaveBeenCalledTimes(2);
  expect(mocks.rpc).toHaveBeenLastCalledWith("admin_save_product", expect.objectContaining({ _id: null, _cost: 12.5, _product: expect.objectContaining({ title: "Vestido azul", price: 50, tipo: "Vestido" }) }));
  // Nenhuma gravação separada de peça ou de custo.
  expect(mocks.from).not.toHaveBeenCalledWith("products");
  expect(mocks.from).not.toHaveBeenCalledWith("product_costs");
});
