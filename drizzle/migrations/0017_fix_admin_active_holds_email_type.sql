create or replace function public.admin_active_holds()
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
           coalesce(pr.nome, '')::text, coalesce(pr.telefone, '')::text, coalesce(u.email, '')::text
    from public.cart_holds h
    join public.products p on p.id = h.product_id
    left join public.profiles pr on pr.id = h.user_id
    left join auth.users u on u.id = h.user_id
    where h.expires_at > now()
    order by h.created_at;
end $$;