import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Copy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

/** Instruções de pagamento por Pix, com a chave cadastrada no painel. */
export function PixInfo() {
  const [pix, setPix] = useState<{ key: string; holder: string } | null>(null);
  useEffect(() => {
    void supabase.from("store_settings").select("pix_key, pix_holder").eq("id", 1).maybeSingle()
      .then(({ data }) => setPix({ key: data?.pix_key ?? "", holder: data?.pix_holder ?? "" }));
  }, []);
  if (!pix?.key) return null;
  const copy = async () => {
    try { await navigator.clipboard.writeText(pix.key); toast.success("Chave Pix copiada."); }
    catch { toast.error("Não foi possível copiar. Selecione a chave e copie manualmente."); }
  };
  return (
    <div className="rounded-2xl bg-sky/15 p-4 text-sm">
      <p className="font-semibold">Pagamento por Pix</p>
      <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <p className="min-w-0 break-all font-mono">{pix.key}</p>
        <button onClick={() => void copy()} className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold"><Copy className="h-3.5 w-3.5" /> Copiar chave</button>
      </div>
      {pix.holder && <p className="mt-1 text-muted-foreground">Titular: {pix.holder}</p>}
      <p className="mt-2">Após o pagamento, envie o comprovante para combinarmos a retirada.</p>
    </div>
  );
}
