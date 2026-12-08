create type public.app_role as enum ('admin', 'user');
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "own roles read" on public.user_roles for select to authenticated using (user_id = auth.uid());

create table public.products (
  id uuid primary key default gen_random_uuid(),
  handle text not null unique,
  title text not null,
  description text not null default '',
  price numeric(10,2) not null default 0,
  category text not null default 'feminino',
  tipo text,
  estado text,
  tamanho text,
  measures jsonb not null default '{}'::jsonb,
  images text[] not null default '{}',
  novidade boolean not null default false,
  destaque boolean not null default false,
  provador boolean not null default false,
  status text not null default 'disponivel',
  archived boolean not null default false,
  sold_at timestamptz,
  sold_price numeric(10,2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "public read" on public.products for select to anon using (archived = false);
create policy "auth read" on public.products for select to authenticated using (archived = false or public.has_role(auth.uid(), 'admin'));
create policy "admin insert" on public.products for insert to authenticated with check (public.has_role(auth.uid(), 'admin'));
create policy "admin update" on public.products for update to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy "admin delete" on public.products for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  status text not null default 'aguardando_pagamento',
  delivery_method text not null,
  pickup_by text,
  address jsonb,
  total numeric(10,2) not null default 0,
  created_at timestamptz not null default now()
);
grant select, update on public.orders to authenticated;
grant all on public.orders to service_role;
alter table public.orders enable row level security;
create policy "own orders" on public.orders for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy "admin update orders" on public.orders for update to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id),
  title text not null,
  price numeric(10,2) not null
);
grant select on public.order_items to authenticated;
grant all on public.order_items to service_role;
alter table public.order_items enable row level security;
create policy "own items" on public.order_items for select to authenticated using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.has_role(auth.uid(), 'admin'))));

create or replace function public.place_order(_product_ids uuid[], _delivery text, _pickup_by text, _address jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid(); _order uuid; _total numeric := 0; _n int;
begin
  if _uid is null then raise exception 'login necessário'; end if;
  if _delivery not in ('retirada','correios') then raise exception 'forma de recebimento inválida'; end if;
  if coalesce(array_length(_product_ids,1),0) = 0 then raise exception 'sacola vazia'; end if;
  perform 1 from products where id = any(_product_ids) for update;
  select count(*), coalesce(sum(price),0) into _n, _total from products
    where id = any(_product_ids) and status = 'disponivel' and archived = false;
  if _n <> array_length(_product_ids,1) then raise exception 'Uma ou mais peças já foram vendidas'; end if;
  insert into orders(user_id, delivery_method, pickup_by, address, total)
    values (_uid, _delivery, case when _delivery='retirada' then _pickup_by end, case when _delivery='correios' then _address end, _total)
    returning id into _order;
  insert into order_items(order_id, product_id, title, price)
    select _order, id, title, price from products where id = any(_product_ids);
  update products set status = 'reservado', updated_at = now() where id = any(_product_ids);
  return _order;
end $$;
revoke execute on function public.place_order(uuid[], text, text, jsonb) from public, anon;
grant execute on function public.place_order(uuid[], text, text, jsonb) to authenticated;

create or replace function public.on_order_status()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'pago' and old.status <> 'pago' then
    update products p set status = 'vendido', sold_at = now(), sold_price = oi.price
      from order_items oi where oi.order_id = new.id and oi.product_id = p.id;
  elsif new.status = 'cancelado' and old.status <> 'cancelado' then
    update products p set status = 'disponivel', sold_at = null, sold_price = null
      from order_items oi where oi.order_id = new.id and oi.product_id = p.id and p.status <> 'vendido';
  end if;
  return new;
end $$;
create trigger order_status_change after update of status on public.orders for each row execute function public.on_order_status();

create policy "product images read" on storage.objects for select to anon, authenticated using (bucket_id = 'product-images');
create policy "product images admin insert" on storage.objects for insert to authenticated with check (bucket_id = 'product-images' and public.has_role(auth.uid(), 'admin'));
create policy "product images admin delete" on storage.objects for delete to authenticated using (bucket_id = 'product-images' and public.has_role(auth.uid(), 'admin'));