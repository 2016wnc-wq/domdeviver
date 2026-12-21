<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Products live in Lovable Cloud table public.products, managed in /admin; src/lib/shopify.ts (legacy name) maps rows to the ShopifyProduct shape with synthesized `key:value` tags parsed by src/lib/catalog.ts. Why: user wants to sell and manage pieces without Shopify while keeping existing pages.
- Product photos are in the private bucket product-images; a storage.objects SELECT policy lets anon/authenticated read only objects listed in a non-archived product's images, so resolveImageUrls signs URLs with the publishable-key client (no service role, no server fn); admins read everything (resolveAdminImageUrls). Why: photos must work on any host while archived photos stay restricted.
- Use ProductImage for product photos on every shopping surface, and require a completed photo upload before ProductForm saves. Why: failures must show an honest unavailable state rather than broken images or blank listings.
- Seed catalog useSuspenseQuery from route loader initialData; lists use initialDataUpdatedAt: 0 to refresh cart-hold visibility after hydration. Why: signed URLs match on first render while browser-specific reservations still refresh.
- Checkout calls the place_order RPC, which locks and reserves unique pieces; order status 'entrega_realizada' marks them vendido via trigger, and moving back from that status or cancelling releases them. Why: no piece is sold twice.
- Admin access is the 'admin' role in public.user_roles checked with has_role() in RLS. Sales stats are in src/lib/orders.ts with tests in src/test/orders.test.ts.
- Fitting-room math lives in src/lib/fit.ts with tests in src/test/fit.test.ts; the 3D scene (src/components/fitting/Mannequin3D.tsx) is lazy-loaded client-side only. Why: three.js can't SSR.
- The base outfit meshes must always render under any garment. Why: mannequin is never shown undressed.
- Customer accounts use Lovable Cloud auth (email/password + Google), not Shopify accounts; profile data (nome, telefone, cpf) in public.profiles filled by a signup trigger. Signed-in pages live under src/routes/_authenticated/. Why: user wants login without Shopify.
- Cart holds: public.cart_holds keyed by an anonymous localStorage token (src/lib/cartHold.ts); hold_product/release_hold/held_product_ids RPCs, 30-min expiry, cleared when a product leaves 'disponivel'. Why: a piece in someone's bag is hidden from the shop.
- Profile nome/telefone/cpf are locked once set by trigger lock_profile_identity; CPF/phone validators in src/lib/validation.ts (tests in src/test/validation.test.ts).
- Enforce nonempty customer phone uniqueness with a normalized expression index on profiles; keep email uniqueness in Auth and reject obfuscated duplicate signup responses. Why: database enforcement prevents concurrent duplicate registrations without exposing customer records publicly.
- Product writes fire a data-free public Realtime broadcast through statement-level triggers; useCatalogSync invalidates catalog queries and notifies the admin and cart to refetch. Why: every open screen must reflect edits, including products that become invisible through RLS when archived.
- Order cancel/delete and admin hold listing go through RPCs cancel_my_order (customer, only aguardando_pagamento; sets app.customer_cancel to pass guard_order_status), admin_delete_order (releases reserved pieces) and admin_active_holds. Pix key/holder live in store_settings (readable only by signed-in users) and render via PixInfo. Why: RLS denies direct DELETE and cart_holds reads.
- Purchase cost lives in admin-only table public.product_costs (not on products, whose rows are publicly readable); report math in src/lib/orders.ts (inventoryOverview, statusOverview, customerRanking, financialOverview, profitOverview) with tests in src/test/orders.test.ts. hold_product is executable only by authenticated users. Why: cost must never reach visitors; bag requires login.
- Pix BR Code, order code and WhatsApp link live in src/lib/pix.ts (tests src/test/pix.test.ts); store WhatsApp is store_settings.whatsapp. Why: guided Pix payment flow without a gateway.
- ProductForm saves through the admin_save_product RPC (product row + product_costs in one transaction); never write the two tables separately from the form. Why: no live listing without its cost, no duplicates on retry.
- Checkout calls place_order with _expected_items_total; cart totals come from cartTotal and syncCart refreshes prices via reconcileCart (src/lib/cartHold.ts). Why: the reviewed total must equal the Pix amount.
- The persisted bag stores ownerId; useCartSync's auth listener calls setOwner, which releases holds and empties the bag on sign-out or account switch. Why: shared devices must not inherit another customer's bag.
- resolveImageUrls signs photo paths in chunks of SIGN_BATCH (src/lib/imageBatch.ts). Why: large catalogs must not send one oversized request.
