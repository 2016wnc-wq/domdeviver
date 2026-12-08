create or replace function public.grant_owner_admin()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from auth.users u where u.id = new.id and lower(u.email) in ('gmgc000@gmail.com','vfgeo3555@gmail.com')) then
    insert into public.user_roles(user_id, role) values (new.id, 'admin') on conflict do nothing;
  end if;
  return new;
end $$;
insert into public.user_roles(user_id, role)
  select id, 'admin' from auth.users where lower(email) = 'vfgeo3555@gmail.com' on conflict do nothing;