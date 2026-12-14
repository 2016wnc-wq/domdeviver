import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ProductForm } from "@/components/admin/ProductForm";

const mocks = vi.hoisted(() => ({ from: vi.fn(), error: vi.fn(), upload: vi.fn() }));
vi.mock("sonner", () => ({ toast: { error: mocks.error, success: vi.fn() } }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: mocks.from, storage: { from: () => ({ upload: mocks.upload }) } } }));
vi.mock("@/lib/shopify", () => ({ IMAGE_BUCKET: "product-images", resolveAdminImageUrls: async () => ({}) }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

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