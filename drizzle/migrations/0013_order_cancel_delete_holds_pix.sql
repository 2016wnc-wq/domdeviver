alter table public.store_settings add column if not exists pix_key text not null default '';
alter table public.store_settings add column if not exists pix_holder text not null default '';

create or replace function public.guard_order_status()
 returns trigger language plpgsql security definer set search_path to 'public'
as $$
begin
  if new.status is distinct from old.status and auth.uid() is not null and old.user_id = auth.uid()
     and coalesce(current_setting('app.customer_cancel', true), '') <> 'on' then
    raise exception 'Outro administrador precisa alterar a situação do seu próprio pedido';
  end if;
  if new.user_id <> old.user_id or new.total <> old.total then
    raise exception 'Não é possível alterar o cliente ou o total do pedido';
  end if;
  return new;
end $$;

create or replace function public.cancel_my_order(_order_id uuid)
 returns void language plpgsql security definer set search_path to 'public'
as $$
begin
  if auth.uid() is null then raise exception 'login necessário'; end if;
  perform set_config('app.customer_cancel', 'on', true);
  update orders set status = 'cancelado'
    where id = _order_id and user_id = auth.uid() and status = 'aguardando_pagamento';
  if not found then raise exception 'Pedido não pode ser cancelado'; end if;
  perform set_config('app.customer_cancel', '', true);
end $$;
revoke execute on function public.cancel_my_order(uuid) from public, anon;
grant execute on function public.cancel_my_order(uuid) to authenticated;

create or replace function public.admin_delete_order(_order_id uuid)
 returns void language plpgsql security definer set search_path to 'public'
as $$
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'acesso negado'; end if;
  update products p set status = 'disponivel', sold_at = null, sold_price = null
    from order_items oi where oi.order_id = _order_id and oi.product_id = p.id and p.status = 'reservado';
  delete from orders where id = _order_id;
end $$;
revoke execute on function public.admin_delete_order(uuid) from public, anon;
grant execute on function public.admin_delete_order(uuid) to authenticated;

create or replace function public.admin_active_holds()
 returns table(product_id uuid, title text, price numeric, expires_at timestamptz)
 language plpgsql stable security definer set search_path to 'public'
as $$
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'acesso negado'; end if;
  return query select h.product_id, p.title, p.price, h.expires_at
    from cart_holds h join products p on p.id = h.product_id
    where h.expires_at > now() order by h.expires_at;
end $$;
revoke execute on function public.admin_active_holds() from public, anon;
grant execute on function public.admin_active_holds() to authenticated;