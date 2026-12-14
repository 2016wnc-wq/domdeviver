CREATE OR REPLACE FUNCTION public.on_order_status()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.status = 'entrega_realizada' AND OLD.status <> 'entrega_realizada' THEN
    UPDATE public.products p
      SET status = 'vendido', sold_at = now(), sold_price = oi.price, archived = true, updated_at = now()
     FROM public.order_items oi
    WHERE oi.order_id = NEW.id AND oi.product_id = p.id;
  ELSIF OLD.status = 'entrega_realizada' AND NEW.status <> 'entrega_realizada' THEN
    UPDATE public.products p
      SET status = 'disponivel', sold_at = null, sold_price = null, archived = false, updated_at = now()
     FROM public.order_items oi
    WHERE oi.order_id = NEW.id AND oi.product_id = p.id;
  ELSIF NEW.status IN ('cancelado_cliente', 'cancelado_falta_pagamento')
        AND OLD.status NOT IN ('cancelado_cliente', 'cancelado_falta_pagamento') THEN
    UPDATE public.products p
      SET status = 'disponivel', sold_at = null, sold_price = null, archived = false, updated_at = now()
     FROM public.order_items oi
    WHERE oi.order_id = NEW.id AND oi.product_id = p.id AND p.status <> 'vendido';
  END IF;
  RETURN NEW;
END;
$function$;

-- Peça dos pedidos já entregues passa a constar como vendida.
UPDATE public.products p
   SET status = 'vendido',
       sold_at = coalesce(p.sold_at, now()),
       sold_price = coalesce(p.sold_price, oi.price),
       archived = true,
       updated_at = now()
  FROM public.order_items oi
  JOIN public.orders o ON o.id = oi.order_id
 WHERE oi.product_id = p.id
   AND o.status = 'entrega_realizada'
   AND p.status <> 'vendido';