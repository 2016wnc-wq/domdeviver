create table public.product_costs (
  product_id uuid primary key references public.products(id) on delete cascade,
  cost_price numeric not null default 0 check (cost_price >= 0),
  updated_at timestamptz not null default now()
);
alter table public.product_costs enable row level security;
revoke all on public.product_costs from anon;
grant select, insert, update, delete on public.product_costs to authenticated;
create policy "admin manage costs" on public.product_costs for all to authenticated
  using ((select public.has_role((select auth.uid()), 'admin'::public.app_role)))
  with check ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));

revoke execute on function public.hold_product(uuid, text) from anon, public;
grant execute on function public.hold_product(uuid, text) to authenticated;