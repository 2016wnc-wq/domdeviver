import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Loader2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORIES, MEASURE_LABELS, productSizes } from "@/lib/catalog";
import { IMAGE_BUCKET, resolveAdminImageUrls, type ProductRow } from "@/lib/shopify";
import { ProductImage } from "@/components/store/ProductImage";

const input = "mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 font-normal outline-hidden focus:ring-2 focus:ring-ring";
const PECAS = ["vestido", "blusa", "saia", "camisa", "camiseta", "bermuda", "calca", "moletom"];

export const TIPOS = ["Acessórios", "Bermuda", "Blusa", "Bolsa", "Botas", "Brinquedo", "Calça", "Camisa", "Camiseta", "Casaco", "Chinelos", "Macacão", "Macaquinho", "Mochila", "Moletom", "Saia", "Sandália", "Sapatos", "Short", "Tênis", "Vestido", "Outros calçados", "Outros"];

const slugify = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export function ProductForm({ product, onDone }: { product: ProductRow | null; onDone: () => void }) {
  const [f, setF] = useState({
    title: product?.title ?? "", description: product?.description ?? "", price: product ? String(product.price) : "",
    category: product?.category ?? "feminino", tipo: product?.tipo ?? "", estado: product?.estado ?? "",
    tamanho: product?.tamanho ?? "", peca: product?.peca ?? "",
    novidade: product?.novidade ?? true, destaque: product?.destaque ?? false, provador: product?.provador ?? false,
  });
  const [measures, setMeasures] = useState<Record<string, string>>(
    Object.fromEntries(Object.entries((product?.measures ?? {}) as Record<string, number>).map(([k, v]) => [k, String(v)])),
  );
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [cost, setCost] = useState("");
  useEffect(() => {
    if (!product) return;
    void supabase.from("product_costs").select("cost_price").eq("product_id", product.id).maybeSingle().then(({ data }) => { if (data) setCost(String(data.cost_price)); });
  }, [product]);
  const sizes = productSizes(f.category, f.tipo);

  useEffect(() => { void resolveAdminImageUrls(images).then((u) => setUrls((p) => ({ ...p, ...u }))); }, [images]);

  const [progress, setProgress] = useState("");
  const upload = async (files: FileList | null) => {
    if (!files || busy) return;
    const list = Array.from(files);
    setBusy(true);
    let done = 0;
    setProgress(`0/${list.length}`);
    try {
      // Envia até 3 fotos por vez, já reduzidas, para não travar o navegador.
      const queue = [...list];
      const worker = async () => {
        while (queue.length) {
          const file = queue.shift()!;
          try {
            const blob = await shrinkImage(file);
            const path = `${crypto.randomUUID()}.jpg`;
            const { error } = await withTimeout(supabase.storage.from(IMAGE_BUCKET).upload(path, blob, { contentType: "image/jpeg" }), 60_000);
            if (error) toast.error(`Não foi possível enviar ${file.name}`);
            else setImages((p) => [...p, path]);
          } catch {
            toast.error(`Não foi possível enviar ${file.name}. Tente novamente.`);
          }
          done++;
          setProgress(`${done}/${list.length}`);
        }
      };
      await Promise.all(Array.from({ length: Math.min(3, list.length) }, worker));
    } finally {
      setBusy(false);
      setProgress("");
    }
  };
  const move = (i: number, d: number) => setImages((p) => {
    const n = [...p]; const j = i + d; if (j < 0 || j >= n.length) return p;
    [n[i], n[j]] = [n[j]!, n[i]!]; return n;
  });

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const price = parseFloat(f.price.replace(",", "."));
    if (!f.title.trim() || Number.isNaN(price)) return void toast.error("Preencha nome e preço.");
    const costPrice = parseFloat(cost.replace(",", "."));
    if (Number.isNaN(costPrice) || costPrice < 0) return void toast.error("Informe o valor de compra da peça.");
    if (!f.tipo) return void toast.error("Escolha o tipo de peça.");
    if (images.length === 0) return void toast.error("Adicione pelo menos uma foto antes de salvar a peça.");
    setBusy(true);
    const m = Object.fromEntries(Object.entries(measures).filter(([, v]) => v.trim()).map(([k, v]) => [k, parseFloat(v.replace(",", "."))]).filter(([, v]) => !Number.isNaN(v)));
    const row = {
      title: f.title.trim(), description: f.description, price, category: f.category,
      tipo: f.tipo || null, estado: f.estado || null, tamanho: f.tamanho || null, peca: f.peca || null,
      novidade: f.novidade, destaque: f.destaque, provador: f.provador, measures: m, images, updated_at: new Date().toISOString(),
    };
    const { data: saved, error } = product
      ? await supabase.from("products").update(row).eq("id", product.id).select("id").single()
      : await supabase.from("products").insert({ ...row, handle: `${slugify(f.title)}-${Math.random().toString(36).slice(2, 6)}` }).select("id").single();
    const costErr = saved ? (await supabase.from("product_costs").upsert({ product_id: saved.id, cost_price: costPrice, updated_at: new Date().toISOString() })).error : null;
    setBusy(false);
    if (costErr) return void toast.error("A peça foi salva, mas não foi possível salvar o valor de compra.");
    if (error) return void toast.error("Não foi possível salvar a peça.");
    toast.success(product ? "Peça atualizada!" : "Peça cadastrada!");
    onDone();
  };

  return (
    <form onSubmit={save} className="space-y-4 rounded-3xl bg-card p-5 shadow-soft">
      <h2 className="font-display text-2xl">{product ? "Editar peça" : "Nova peça"}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-semibold sm:col-span-2">Nome<input className={input} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
        <label className="text-sm font-semibold sm:col-span-2">Descrição<textarea className={input} rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></label>
        <label className="text-sm font-semibold">Preço (R$)<input className={input} inputMode="decimal" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></label>
        <label className="text-sm font-semibold">Categoria
          <select className={input} value={f.category} onChange={(e) => setF({ ...f, category: e.target.value, tamanho: "" })}>
            {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold">Valor de compra (R$)<input className={input} inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} /><span className="mt-1 block text-xs font-normal text-muted-foreground">Só a administração vê este valor.</span></label>
        <label className="text-sm font-semibold">Tipo de peça (subcategoria)
          <select className={input} value={f.tipo} onChange={(e) => {
            const tipo = e.target.value;
            setF({ ...f, tipo, tamanho: productSizes(f.category, tipo).includes(f.tamanho) ? f.tamanho : "" });
          }}>
            <option value="">Escolha...</option>
            {[...TIPOS, ...(f.tipo && !TIPOS.includes(f.tipo) ? [f.tipo] : [])].map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        {sizes.length > 0 && (
          <label className="text-sm font-semibold">Tamanho
            <select className={input} value={f.tamanho} onChange={(e) => setF({ ...f, tamanho: e.target.value })}>
              <option value="">—</option>{sizes.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
        )}
        <label className="text-sm font-semibold">Formato no provador 3D
          <select className={input} value={f.peca} onChange={(e) => setF({ ...f, peca: e.target.value })}>
            <option value="">—</option>{PECAS.map((p) => <option key={p}>{p}</option>)}
          </select>
        </label>
      </div>
      <fieldset>
        <legend className="text-sm font-semibold">Medidas reais (cm)</legend>
        <div className="mt-1 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {Object.entries(MEASURE_LABELS).map(([k, label]) => (
            <label key={k} className="text-xs font-semibold">{label}<input className={input} inputMode="decimal" value={measures[k] ?? ""} onChange={(e) => setMeasures({ ...measures, [k]: e.target.value })} /></label>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-4 text-sm font-semibold">
        {(["novidade", "destaque", "provador"] as const).map((k) => (
          <label key={k} className="flex items-center gap-2"><input type="checkbox" checked={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.checked })} />
            {k === "novidade" ? "Novidade" : k === "destaque" ? "Destaque" : "Disponibilizar no provador virtual"}</label>
        ))}
      </div>
      <div>
        <p className="text-sm font-semibold">Fotos (a primeira é a capa)</p>
        <p className="mt-1 text-xs text-muted-foreground">Adicione pelo menos uma foto e aguarde o envio antes de salvar.</p>
        <div className="mt-2 flex flex-wrap gap-3">
          {images.map((p, i) => (
            <div key={p} className="relative w-24">
              <div className="h-28 w-24 overflow-hidden rounded-xl bg-muted"><ProductImage src={urls[p]} alt={`Foto ${i + 1} da peça`} /></div>
              <div className="mt-1 flex justify-between">
                <button type="button" aria-label="Mover para trás" onClick={() => move(i, -1)}><ArrowUp className="h-4 w-4 -rotate-90" /></button>
                <button type="button" aria-label="Remover foto" onClick={() => setImages(images.filter((x) => x !== p))}><X className="h-4 w-4 text-wine" /></button>
                <button type="button" aria-label="Mover para frente" onClick={() => move(i, 1)}><ArrowDown className="h-4 w-4 -rotate-90" /></button>
              </div>
            </div>
          ))}
          <label className="flex h-28 w-24 cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-border text-center text-xs text-muted-foreground">
            {busy ? (progress ? `Enviando ${progress}` : "Aguarde...") : "+ Adicionar fotos"}<input type="file" accept="image/*" multiple disabled={busy} className="sr-only" onChange={(e) => { void upload(e.target.files); e.target.value = ""; }} />
          </label>
        </div>
      </div>
      <div className="flex gap-3">
        <button type="button" onClick={onDone} className="flex-1 rounded-full border border-border py-3 font-semibold">Cancelar</button>
        <button disabled={busy} className="flex-[2] rounded-full bg-primary py-3 font-semibold text-primary-foreground disabled:opacity-60">{busy ? <Loader2 className="mx-auto h-5 w-5 animate-spin" /> : product ? "Atualizar peça" : "Salvar peça"}</button>
      </div>
    </form>
  );
}

function withTimeout<T>(p: PromiseLike<T>, ms: number): Promise<T> {
  return Promise.race([Promise.resolve(p), new Promise<T>((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);
}

/** Reduz a foto para no máximo 1600px em JPEG, evitando arquivos enormes do celular. */
async function shrinkImage(file: File, max = 1600): Promise<Blob> {
  if (typeof createImageBitmap !== "function") return file;
  const bmp = await createImageBitmap(file);
  try {
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.82));
    canvas.width = canvas.height = 0;
    if (!blob) throw new Error("encode");
    return blob;
  } finally {
    bmp.close();
  }
}
