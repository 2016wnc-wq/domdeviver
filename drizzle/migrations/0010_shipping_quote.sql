alter table public.orders add column if not exists shipping numeric not null default 0;

create or replace function public.shipping_quote(_cep text)
returns numeric language plpgsql immutable set search_path = public as $$
declare d text := regexp_replace(coalesce(_cep,''), '\D', '', 'g');
begin
  if length(d) <> 8 then raise exception 'CEP inválido'; end if;
  return case left(d,1)
    when '2' then 20.00
    when '0' then 28.00 when '1' then 28.00 when '3' then 28.00
    when '7' then 35.00 when '8' then 35.00 when '9' then 35.00
    else 45.00 end;
end $$;
grant execute on function public.shipping_quote(text) to anon, authenticated;

CREATE OR REPLACE FUNCTION public.place_order(_product_ids uuid[], _delivery text, _pickup_by text, _address jsonb)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare _uid uuid := auth.uid(); _order uuid; _total numeric := 0; _n int; _ship numeric := 0;
begin
  if _uid is null then raise exception 'login necessário'; end if;
  if _delivery not in ('retirada','correios') then raise exception 'forma de recebimento inválida'; end if;
  if coalesce(array_length(_product_ids,1),0) = 0 then raise exception 'sacola vazia'; end if;
  if _delivery = 'correios' then _ship := shipping_quote(_address->>'cep'); end if;
  perform 1 from products where id = any(_product_ids) for update;
  select count(*), coalesce(sum(price),0) into _n, _total from products
    where id = any(_product_ids) and status = 'disponivel' and archived = false;
  if _n <> array_length(_product_ids,1) then raise exception 'Uma ou mais peças já foram vendidas'; end if;
  insert into orders(user_id, delivery_method, pickup_by, address, total, shipping)
    values (_uid, _delivery, case when _delivery='retirada' then _pickup_by end, case when _delivery='correios' then _address end, _total + _ship, _ship)
    returning id into _order;
  insert into order_items(order_id, product_id, title, price)
    select _order, id, title, price from products where id = any(_product_ids);
  update products set status = 'reservado', updated_at = now() where id = any(_product_ids);
  return _order;
end $function$;