CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  select _user_id = auth.uid() and exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

CREATE OR REPLACE FUNCTION public.guard_order_status()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
begin
  if new.status is distinct from old.status and auth.uid() is not null and old.user_id = auth.uid() then
    raise exception 'Outro administrador precisa alterar a situação do seu próprio pedido';
  end if;
  if new.user_id <> old.user_id or new.total <> old.total then
    raise exception 'Não é possível alterar o cliente ou o total do pedido';
  end if;
  return new;
end $$;
CREATE TRIGGER orders_guard_status BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.guard_order_status();

CREATE OR REPLACE FUNCTION public.guard_product_price()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $$
begin
  if new.price is distinct from old.price and old.status <> 'disponivel' then
    raise exception 'Não é possível mudar o preço de uma peça reservada ou vendida';
  end if;
  return new;
end $$;
CREATE TRIGGER products_guard_price BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.guard_product_price();