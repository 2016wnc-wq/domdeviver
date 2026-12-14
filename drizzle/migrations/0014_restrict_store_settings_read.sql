drop policy if exists "public read settings" on public.store_settings;
drop policy if exists "auth read settings" on public.store_settings;
create policy "auth read settings" on public.store_settings for select to authenticated
  using (id = 1 and (select auth.uid()) is not null);
revoke select on public.store_settings from anon;