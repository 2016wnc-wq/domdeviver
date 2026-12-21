create or replace function public.admin_save_product(_id uuid, _product jsonb, _cost numeric)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_id uuid;
  v_images text[];
begin
  if not public.has_role(auth.uid(), 'admin'::public.app_role) then
    raise exception 'acesso negado';
  end if;
  if _cost is null or _cost < 0 then
    raise exception 'valor de compra inválido';
  end if;
  if jsonb_typeof(_product->'images') = 'array' then
    v_images := array(select jsonb_array_elements_text(_product->'images'));
  end if;
  if coalesce(array_length(v_images, 1), 0) = 0 then
    raise exception 'foto obrigatória';
  end if;

  if _id is null then
    insert into public.products (handle, title, description, price, category, tipo, estado, tamanho, peca, novidade, destaque, provador, measures, images)
    values (
      _product->>'handle',
      _product->>'title',
      coalesce(_product->>'description', ''),
      (_product->>'price')::numeric,
      _product->>'category',
      nullif(_product->>'tipo', ''),
      nullif(_product->>'estado', ''),
      nullif(_product->>'tamanho', ''),
      nullif(_product->>'peca', ''),
      coalesce((_product->>'novidade')::boolean, false),
      coalesce((_product->>'destaque')::boolean, false),
      coalesce((_product->>'provador')::boolean, false),
      coalesce(_product->'measures', '{}'::jsonb),
      v_images
    )
    returning id into v_id;
  else
    update public.products set
      title = _product->>'title',
      description = coalesce(_product->>'description', ''),
      price = (_product->>'price')::numeric,
      category = _product->>'category',
      tipo = nullif(_product->>'tipo', ''),
      estado = nullif(_product->>'estado', ''),
      tamanho = nullif(_product->>'tamanho', ''),
      peca = nullif(_product->>'peca', ''),
      novidade = coalesce((_product->>'novidade')::boolean, false),
      destaque = coalesce((_product->>'destaque')::boolean, false),
      provador = coalesce((_product->>'provador')::boolean, false),
      measures = coalesce(_product->'measures', '{}'::jsonb),
      images = v_images,
      updated_at = now()
    where id = _id
    returning id into v_id;
    if v_id is null then
      raise exception 'peça não encontrada';
    end if;
  end if;

  insert into public.product_costs (product_id, cost_price, updated_at)
  values (v_id, _cost, now())
  on conflict (product_id) do update set cost_price = excluded.cost_price, updated_at = now();

  return v_id;
end $$;

revoke all on function public.admin_save_product(uuid, jsonb, numeric) from public, anon;
grant execute on function public.admin_save_product(uuid, jsonb, numeric) to authenticated;

create or replace function public.place_order(_product_ids uuid[], _delivery text, _pickup_by text, _address jsonb, _expected_items_total numeric)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  _total numeric;
begin
  if auth.uid() is null then raise exception 'login necessário'; end if;
  perform 1 from products where id = any(_product_ids) for update;
  select coalesce(sum(price), 0) into _total from products
    where id = any(_product_ids) and status = 'disponivel' and archived = false;
  if _expected_items_total is null or round(_total, 2) <> round(_expected_items_total, 2) then
    raise exception 'valor alterado';
  end if;
  return public.place_order(_product_ids, _delivery, _pickup_by, _address);
end $$;

revoke all on function public.place_order(uuid[], text, text, jsonb, numeric) from public, anon;
grant execute on function public.place_order(uuid[], text, text, jsonb, numeric) to authenticated;