CREATE OR REPLACE FUNCTION public.notify_catalog_changed()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  has_changes boolean;
BEGIN
  IF TG_OP = 'DELETE' THEN
    EXECUTE 'SELECT EXISTS (SELECT 1 FROM old_rows)' INTO has_changes;
  ELSE
    EXECUTE 'SELECT EXISTS (SELECT 1 FROM new_rows)' INTO has_changes;
  END IF;

  IF NOT has_changes THEN
    RETURN NULL;
  END IF;

  PERFORM realtime.send('{}'::jsonb, 'catalog_changed', 'catalog-public', false);
  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.notify_catalog_changed() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS catalog_changed_insert ON public.products;
CREATE TRIGGER catalog_changed_insert
AFTER INSERT ON public.products
REFERENCING NEW TABLE AS new_rows
FOR EACH STATEMENT
EXECUTE FUNCTION public.notify_catalog_changed();

DROP TRIGGER IF EXISTS catalog_changed_update ON public.products;
CREATE TRIGGER catalog_changed_update
AFTER UPDATE ON public.products
REFERENCING NEW TABLE AS new_rows
FOR EACH STATEMENT
EXECUTE FUNCTION public.notify_catalog_changed();

DROP TRIGGER IF EXISTS catalog_changed_delete ON public.products;
CREATE TRIGGER catalog_changed_delete
AFTER DELETE ON public.products
REFERENCING OLD TABLE AS old_rows
FOR EACH STATEMENT
EXECUTE FUNCTION public.notify_catalog_changed();