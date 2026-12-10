create table public.cart_holds (
  product_id uuid primary key references public.products(id) on delete cascade,
  token text not null,
  expires_at timestamptz not null
);
alter table public.cart_holds enable row level security;
grant all on public.cart_holds to service_role;

create or replace function public.hold_product(_product_id uuid, _token text)
returns timestamptz language plpgsql security definer set search_path = public as $$
declare _exp timestamptz := now() + interval '30 minutes'; _h record;
begin
  if _token is null or length(_token) < 16 then raise exception 'token inválido'; end if;
  perform 1 from products where id = _product_id and status = 'disponivel' and archived = false for update;
  if not found then raise exception 'Peça indisponível'; end if;
  select * into _h from cart_holds where product_id = _product_id;
  if found and _h.token <> _token and _h.expires_at > now() then raise exception 'Peça na sacola de outra cliente'; end if;
  if found and _h.token = _token and _h.expires_at > now() then return _h.expires_at; end if;
  insert into cart_holds(product_id, token, expires_at) values (_product_id, _token, _exp)
    on conflict (product_id) do update set token = excluded.token, expires_at = excluded.expires_at;
  return _exp;
end $$;

create or replace function public.release_hold(_product_id uuid, _token text)
returns void language sql security definer set search_path = public as $$
  delete from cart_holds where product_id = _product_id and token = _token;
$$;

create or replace function public.held_product_ids(_token text)
returns setof uuid language sql stable security definer set search_path = public as $$
  select product_id from cart_holds where expires_at > now() and token is distinct from _token;
$$;

revoke execute on function public.hold_product(uuid, text), public.release_hold(uuid, text), public.held_product_ids(text) from public;
grant execute on function public.hold_product(uuid, text), public.release_hold(uuid, text), public.held_product_ids(text) to anon, authenticated;

create or replace function public.clear_holds_on_reserve()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status <> 'disponivel' then delete from cart_holds where product_id = new.id; end if;
  return new;
end $$;
create trigger products_clear_holds after update of status on public.products for each row execute function public.clear_holds_on_reserve();

create or replace function public.lock_profile_identity()
returns trigger language plpgsql set search_path = public as $$
begin
  if coalesce(old.nome,'') <> '' then new.nome := old.nome; end if;
  if coalesce(old.telefone,'') <> '' then new.telefone := old.telefone; end if;
  if coalesce(old.cpf,'') <> '' then new.cpf := old.cpf; end if;
  return new;
end $$;
create trigger profiles_lock_identity before update on public.profiles for each row execute function public.lock_profile_identity();