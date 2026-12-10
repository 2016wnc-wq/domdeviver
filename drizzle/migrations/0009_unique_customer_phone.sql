CREATE OR REPLACE FUNCTION public.normalize_customer_phone(value text)
RETURNS text LANGUAGE sql IMMUTABLE STRICT SET search_path = public
AS $$
  SELECT NULLIF(CASE WHEN length(digits) IN (12, 13) AND left(digits, 2) = '55' THEN substring(digits FROM 3) ELSE digits END, '')
  FROM (SELECT regexp_replace(value, '[^0-9]', '', 'g') AS digits) normalized;
$$;
CREATE UNIQUE INDEX profiles_unique_customer_phone ON public.profiles (public.normalize_customer_phone(telefone)) WHERE public.normalize_customer_phone(telefone) IS NOT NULL;
COMMENT ON INDEX public.profiles_unique_customer_phone IS 'One customer per nonempty Brazilian phone, ignoring formatting and optional +55 country code.';