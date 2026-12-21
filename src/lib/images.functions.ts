import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { SIGN_BATCH } from "./imageBatch";

/** Gera links temporários só para fotos de peças visíveis na vitrine. */
export const signProductImages = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ paths: z.array(z.string().max(300)).max(SIGN_BATCH) }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const paths = [...new Set(data.paths)];
    if (!paths.length) return {} as Record<string, string>;
    const { data: rows } = await supabaseAdmin.from("products").select("images").eq("archived", false).overlaps("images", paths);
    const allowed = new Set((rows ?? []).flatMap((r) => r.images));
    const ok = paths.filter((p) => allowed.has(p));
    const map: Record<string, string> = {};
    if (!ok.length) return map;
    const { data: signed } = await supabaseAdmin.storage.from("product-images").createSignedUrls(ok, 60 * 60 * 24);
    for (const s of signed ?? []) if (s.path && s.signedUrl) map[s.path] = s.signedUrl;
    return map;
  });
