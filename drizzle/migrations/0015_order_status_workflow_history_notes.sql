ALTER TABLE public.orders ADD COLUMN observation text NOT NULL DEFAULT '';

UPDATE public.orders
SET status = CASE status
  WHEN 'pago' THEN 'pagamento_confirmado'
  WHEN 'enviado' THEN 'entrega_realizada'
  WHEN 'cancelado' THEN 'cancelado_falta_pagamento'
  ELSE status
END
WHERE status IN ('pago', 'enviado', 'cancelado');

CREATE TABLE public.order_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  status text NOT NULL,
  changed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  changed_by_name text NOT NULL DEFAULT '',
  changed_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.order_status_history TO authenticated;
GRANT ALL ON public.order_status_history TO service_role;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin read order status history"
ON public.order_status_history FOR SELECT TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE INDEX order_status_history_order_changed_idx ON public.order_status_history (order_id, changed_at DESC);
CREATE INDEX order_status_history_changed_by_idx ON public.order_status_history (changed_by);

INSERT INTO public.order_status_history (order_id, status, changed_by_name, changed_at)
SELECT id, status, 'Registro anterior', created_at FROM public.orders;

CREATE OR REPLACE FUNCTION public.log_order_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _actor uuid := auth.uid();
  _name text;
BEGIN
  IF TG_OP = 'INSERT' OR NEW.status IS DISTINCT FROM OLD.status THEN
    IF _actor IS NOT NULL THEN
      SELECT nome INTO _name FROM public.profiles WHERE id = _actor;
    END IF;
    IF coalesce(_name, '') = '' THEN
      IF _actor IS NOT NULL AND _actor = NEW.user_id THEN
        _name := 'Cliente';
      ELSE
        _name := 'Administração';
      END IF;
    END IF;
    INSERT INTO public.order_status_history (order_id, status, changed_by, changed_by_name, changed_at)
    VALUES (NEW.id, NEW.status, _actor, _name, CASE WHEN TG_OP = 'INSERT' THEN NEW.created_at ELSE now() END);
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER order_status_history_insert
AFTER INSERT ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.log_order_status_change();

CREATE TRIGGER order_status_history_update
AFTER UPDATE OF status ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.log_order_status_change();

CREATE OR REPLACE FUNCTION public.guard_order_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status NOT IN (
    'aguardando_pagamento',
    'pagamento_confirmado',
    'local_entrega_combinado',
    'entrega_realizada',
    'cancelado_cliente',
    'cancelado_falta_pagamento'
  ) THEN
    RAISE EXCEPTION 'Status de pedido inválido';
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status AND auth.uid() IS NOT NULL AND OLD.user_id = auth.uid()
     AND coalesce(current_setting('app.customer_cancel', true), '') <> 'on' THEN
    RAISE EXCEPTION 'Outro administrador precisa alterar a situação do seu próprio pedido';
  END IF;
  IF NEW.user_id <> OLD.user_id OR NEW.total <> OLD.total THEN
    RAISE EXCEPTION 'Não é possível alterar o cliente ou o total do pedido';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.on_order_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'pagamento_confirmado' AND OLD.status <> 'pagamento_confirmado' THEN
    UPDATE public.products p SET status = 'vendido', sold_at = now(), sold_price = oi.price
      FROM public.order_items oi WHERE oi.order_id = NEW.id AND oi.product_id = p.id;
  ELSIF NEW.status IN ('cancelado_cliente', 'cancelado_falta_pagamento')
        AND OLD.status NOT IN ('cancelado_cliente', 'cancelado_falta_pagamento') THEN
    UPDATE public.products p SET status = 'disponivel', sold_at = null, sold_price = null
      FROM public.order_items oi WHERE oi.order_id = NEW.id AND oi.product_id = p.id AND p.status <> 'vendido';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.cancel_my_order(_order_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'login necessário'; END IF;
  PERFORM set_config('app.customer_cancel', 'on', true);
  UPDATE public.orders SET status = 'cancelado_cliente'
    WHERE id = _order_id AND user_id = auth.uid() AND status = 'aguardando_pagamento';
  IF NOT FOUND THEN RAISE EXCEPTION 'Pedido não pode ser cancelado'; END IF;
  PERFORM set_config('app.customer_cancel', '', true);
END;
$$;