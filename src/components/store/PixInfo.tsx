import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Copy, MessageCircle } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/lib/shopify";
import { orderCode, pixPayload, whatsappLink } from "@/lib/pix";

type Order = { id: string; total: number; items: string[]; customer?: string };

/** Instruções de pagamento por Pix; com um pedido, mostra QR Code com valor e botão de comprovante no WhatsApp. */
export function PixInfo({ order }: { order?: Order }) {
  const [s, setS] = useState<{ key: string; holder: string; whatsapp: string } | null>(null);
  useEffect(() => {
    void supabase.from("store_settings").select("pix_key, pix_holder, whatsapp").eq("id", 1).maybeSingle()
      .then(({ data }) => setS({ key: data?.pix_key ?? "", holder: data?.pix_holder ?? "", whatsapp: data?.whatsapp ?? "" }));
  }, []);
  if (!s?.key) return null;
  const copy = async (text: string, msg: string) => {
    try { await navigator.clipboard.writeText(text); toast.success(msg); }
    catch { toast.error("Não foi possível copiar. Selecione o texto e copie manualmente."); }
  };
  const code = order ? orderCode(order.id) : "";
  const payload = order ? pixPayload({ key: s.key, name: s.holder, amount: Number(order.total), txid: code }) : "";
  const wa = order ? whatsappLink(s.whatsapp, `Olá! ${order.customer ? `Sou ${order.customer}, ` : ""}acabei de fazer o pedido #${code} (${order.items.join(", ")}) no valor de ${formatPrice(order.total)}. Segue o meu comprovante de pagamento!`) : null;
  return (
    <div className="rounded-2xl bg-sky/15 p-4 text-sm">
      <p className="font-semibold">Pagamento por Pix{order ? ` — ${formatPrice(order.total)}` : ""}</p>
      {order && (
        <div className="mt-3 flex flex-col items-center gap-3">
          <div className="rounded-xl bg-white p-3"><QRCodeSVG value={payload} size={176} /></div>
          <button onClick={() => void copy(payload, "Código Pix copiado.")} className="inline-flex items-center gap-1 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"><Copy className="h-3.5 w-3.5" /> Copiar Pix copia e cola</button>
        </div>
      )}
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <p className="min-w-0 break-all font-mono">{s.key}</p>
        <button onClick={() => void copy(s.key, "Chave Pix copiada.")} className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold"><Copy className="h-3.5 w-3.5" /> Copiar chave</button>
      </div>
      {s.holder && <p className="mt-1 text-muted-foreground">Titular: {s.holder}</p>}
      {wa ? (
        <a href={wa} target="_blank" rel="noopener noreferrer" className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] py-3 font-semibold text-white"><MessageCircle className="h-4 w-4" /> Enviar comprovante pelo WhatsApp</a>
      ) : (
        <p className="mt-2">Após o pagamento, envie o comprovante para combinarmos a retirada.</p>
      )}
    </div>
  );
}
