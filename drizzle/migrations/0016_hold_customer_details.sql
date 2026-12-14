alter table public.cart_holds add column user_id uuid;
alter table public.cart_holds add column created_at timestamptz not null default now();
create index cart_holds_user_id_idx on public.cart_holds (user_id);

create or replace function public.hold_product(_product_id uuid, _token text)
 returns timestamp with time zone
 language plpgsql
 security definer
 set search_path = public
as $$
declare _exp timestamptz := now() + interval '30 minutes'; _h record;
begin
  if _token is null or length(_token) < 16 then raise exception 'token inválido'; end if;
  perform 1 from products where id = _product_id and status = 'disponivel' and archived = false for update;
  if not found then raise exception 'Peça indisponível'; end if;
  select * into _h from cart_holds where product_id = _product_id;
  if found and _h.token <> _token and _h.expires_at > now() then raise exception 'Peça na sacola de outra cliente'; end if;
  if found and _h.token = _token and _h.expires_at > now() then return _h.expires_at; end if;
  insert into cart_holds(product_id, token, expires_at, user_id, created_at)
    values (_product_id, _token, _exp, auth.uid(), now())
    on conflict (product_id) do update
      set token = excluded.token, expires_at = excluded.expires_at,
          user_id = excluded.user_id, created_at = excluded.created_at;
  return _exp;
end $$;

drop function public.admin_active_holds();

create function public.admin_active_holds()
 returns table(product_id uuid, title text, price numeric, expires_at timestamptz, created_at timestamptz, customer_id uuid, nome text, telefone text, email text)
 language plpgsql
 stable
 security definer
 set search_path = public
as $$
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'acesso negado'; end if;
  return query
    select h.product_id, p.title, p.price, h.expires_at, h.created_at, h.user_id,
           coalesce(pr.nome, ''), coalesce(pr.telefone, ''), coalesce(u.email, '')
    from public.cart_holds h
    join public.products p on p.id = h.product_id
    left join public.profiles pr on pr.id = h.user_id
    left join auth.users u on u.id = h.user_id
    where h.expires_at > now()
    order by h.created_at;
end $$;

revoke execute on function public.admin_active_holds() from public, anon;
grant execute on function public.admin_active_holds() to authenticated;