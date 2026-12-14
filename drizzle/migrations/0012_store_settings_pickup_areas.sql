create table public.store_settings (
  id int primary key default 1 check (id = 1),
  pickup_areas text not null default '',
  updated_at timestamptz not null default now()
);
insert into public.store_settings(id, pickup_areas) values (1, 'Tijuca, Maracanã ou Praça da Bandeira');
alter table public.store_settings enable row level security;
grant select on public.store_settings to anon, authenticated;
grant update on public.store_settings to authenticated;
create policy "public read settings" on public.store_settings for select to anon using (true);
create policy "auth read settings" on public.store_settings for select to authenticated using (true);
create policy "admin update settings" on public.store_settings for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));