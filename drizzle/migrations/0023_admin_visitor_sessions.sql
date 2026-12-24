CREATE TABLE public.visitor_sessions (
 id uuid PRIMARY KEY,
 user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
 started_at timestamptz NOT NULL DEFAULT now(),
 last_seen_at timestamptz NOT NULL DEFAULT now(),
 active_seconds integer NOT NULL DEFAULT 0
);
CREATE INDEX visitor_sessions_started_idx ON public.visitor_sessions(started_at DESC, id DESC);
CREATE INDEX visitor_sessions_user_idx ON public.visitor_sessions(user_id);
GRANT SELECT ON public.visitor_sessions TO authenticated;
GRANT ALL ON public.visitor_sessions TO service_role;
ALTER TABLE public.visitor_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin read visits" ON public.visitor_sessions FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE FUNCTION public.record_visit(_token uuid, _active_seconds integer DEFAULT 0) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v public.visitor_sessions; caller uuid := auth.uid(); stamp timestamptz := clock_timestamp();
BEGIN
 IF _token IS NULL THEN RETURN false; END IF;
 SELECT * INTO v FROM public.visitor_sessions WHERE id = _token FOR UPDATE;
 IF FOUND THEN
  IF v.user_id IS DISTINCT FROM caller OR stamp - v.last_seen_at > interval '30 minutes' THEN RETURN false; END IF;
  UPDATE public.visitor_sessions SET
   active_seconds = active_seconds + LEAST(GREATEST(COALESCE(_active_seconds,0),0),60,GREATEST(0,FLOOR(EXTRACT(epoch FROM stamp - v.last_seen_at))::integer)),
   last_seen_at = stamp WHERE id = _token;
 ELSE
  INSERT INTO public.visitor_sessions(id,user_id) VALUES (_token,caller) ON CONFLICT DO NOTHING;
 END IF;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.record_visit(uuid,integer) FROM public;
GRANT EXECUTE ON FUNCTION public.record_visit(uuid,integer) TO anon,authenticated;

CREATE FUNCTION public.admin_visit_report(_month text, _day text DEFAULT NULL, _offset integer DEFAULT 0) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE first_day date; last_day date; chosen date; result jsonb;
BEGIN
 IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Acesso exclusivo para administradores' USING ERRCODE='42501'; END IF;
 IF _month IS NULL OR _month !~ '^\d{4}-(0[1-9]|1[0-2])$' THEN RAISE EXCEPTION 'Mês inválido'; END IF;
 first_day := (_month || '-01')::date; last_day := (first_day + interval '1 month')::date;
 chosen := CASE WHEN _day IS NULL OR _day = '' THEN (now() AT TIME ZONE 'America/Sao_Paulo')::date ELSE _day::date END;
 IF _day IS NOT NULL AND _day <> '' AND (chosen < first_day OR chosen >= last_day) THEN RAISE EXCEPTION 'Dia fora do mês'; END IF;
 SELECT jsonb_build_object(
 'month_total', (SELECT count(*) FROM public.visitor_sessions WHERE started_at >= first_day::timestamp AT TIME ZONE 'America/Sao_Paulo' AND started_at < last_day::timestamp AT TIME ZONE 'America/Sao_Paulo'),
 'day_total', (SELECT count(*) FROM public.visitor_sessions WHERE started_at >= chosen::timestamp AT TIME ZONE 'America/Sao_Paulo' AND started_at < (chosen+1)::timestamp AT TIME ZONE 'America/Sao_Paulo'),
 'total', (SELECT count(*) FROM public.visitor_sessions WHERE started_at >= first_day::timestamp AT TIME ZONE 'America/Sao_Paulo' AND started_at < last_day::timestamp AT TIME ZONE 'America/Sao_Paulo' AND (_day IS NULL OR _day = '' OR (started_at AT TIME ZONE 'America/Sao_Paulo')::date = chosen)),
 'first_recorded_at', (SELECT min(started_at) FROM public.visitor_sessions),
 'daily', (SELECT COALESCE(jsonb_agg(d ORDER BY d.day),'[]') FROM (SELECT to_char(started_at AT TIME ZONE 'America/Sao_Paulo','YYYY-MM-DD') AS day,count(*) AS visits FROM public.visitor_sessions WHERE started_at >= first_day::timestamp AT TIME ZONE 'America/Sao_Paulo' AND started_at < last_day::timestamp AT TIME ZONE 'America/Sao_Paulo' GROUP BY 1) d),
 'rows', (SELECT COALESCE(jsonb_agg(r ORDER BY r.started_at DESC,r.id DESC),'[]') FROM (
 SELECT v.id,v.started_at,v.last_seen_at,v.active_seconds,v.user_id,
 CASE WHEN v.user_id IS NULL THEN 'Visitante sem login' ELSE COALESCE(NULLIF(p.nome,''),'Usuário sem nome cadastrado') END AS nome,
 CASE WHEN v.user_id IS NULL THEN NULL ELSE u.email END AS email,
 CASE WHEN v.user_id IS NULL THEN NULL ELSE NULLIF(p.telefone,'') END AS telefone
 FROM public.visitor_sessions v LEFT JOIN public.profiles p ON p.id=v.user_id LEFT JOIN auth.users u ON u.id=v.user_id
 WHERE v.started_at >= first_day::timestamp AT TIME ZONE 'America/Sao_Paulo' AND v.started_at < last_day::timestamp AT TIME ZONE 'America/Sao_Paulo' AND (_day IS NULL OR _day = '' OR (v.started_at AT TIME ZONE 'America/Sao_Paulo')::date = chosen)
 ORDER BY v.started_at DESC,v.id DESC LIMIT 25 OFFSET GREATEST(COALESCE(_offset,0),0)
 ) r)
 ) INTO result;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.admin_visit_report(text,text,integer) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.admin_visit_report(text,text,integer) TO authenticated;