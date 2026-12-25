ALTER TABLE public.scans ADD COLUMN world_theme text;
COMMENT ON COLUMN public.scans.world_theme IS 'World the screen was showing at submission; used only to bucket anonymous report tallies.';

CREATE TABLE public.scan_stats (
  city_id text NOT NULL,
  day date NOT NULL,
  hour smallint NOT NULL CHECK (hour BETWEEN 0 AND 23),
  character_id text NOT NULL,
  screen_id text NOT NULL,
  theme text NOT NULL,
  submitted integer NOT NULL DEFAULT 0,
  auto_approved integer NOT NULL DEFAULT 0,
  held_approval integer NOT NULL DEFAULT 0,
  held_low_match integer NOT NULL DEFAULT 0,
  held_wrong_sheet integer NOT NULL DEFAULT 0,
  held_not_sheet integer NOT NULL DEFAULT 0,
  staff_approved integer NOT NULL DEFAULT 0,
  rejected integer NOT NULL DEFAULT 0,
  removed integer NOT NULL DEFAULT 0,
  named integer NOT NULL DEFAULT 0,
  qr_launch integer NOT NULL DEFAULT 0,
  keepsake_opens integer NOT NULL DEFAULT 0,
  score_sum double precision NOT NULL DEFAULT 0,
  score_count integer NOT NULL DEFAULT 0,
  wait_seconds bigint NOT NULL DEFAULT 0,
  wait_count integer NOT NULL DEFAULT 0,
  PRIMARY KEY (city_id, day, hour, character_id, screen_id, theme)
);
COMMENT ON TABLE public.scan_stats IS 'Anonymous aggregate tallies for staff reports. Never holds drawings, names or per-person data; survives nightly cleanup.';
GRANT ALL ON public.scan_stats TO service_role;
ALTER TABLE public.scan_stats ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.bump_scan_stats(p_city text, p_day date, p_hour integer, p_character text, p_screen text, p_theme text, p_delta jsonb)
RETURNS void LANGUAGE sql SET search_path = public AS $$
  INSERT INTO public.scan_stats AS s (city_id, day, hour, character_id, screen_id, theme,
    submitted, auto_approved, held_approval, held_low_match, held_wrong_sheet, held_not_sheet,
    staff_approved, rejected, removed, named, qr_launch, keepsake_opens, score_sum, score_count, wait_seconds, wait_count)
  VALUES (p_city, p_day, p_hour::smallint, p_character, p_screen, p_theme,
    coalesce((p_delta->>'submitted')::int, 0), coalesce((p_delta->>'auto_approved')::int, 0),
    coalesce((p_delta->>'held_approval')::int, 0), coalesce((p_delta->>'held_low_match')::int, 0),
    coalesce((p_delta->>'held_wrong_sheet')::int, 0), coalesce((p_delta->>'held_not_sheet')::int, 0),
    coalesce((p_delta->>'staff_approved')::int, 0), coalesce((p_delta->>'rejected')::int, 0),
    coalesce((p_delta->>'removed')::int, 0), coalesce((p_delta->>'named')::int, 0),
    coalesce((p_delta->>'qr_launch')::int, 0), coalesce((p_delta->>'keepsake_opens')::int, 0),
    coalesce((p_delta->>'score_sum')::double precision, 0), coalesce((p_delta->>'score_count')::int, 0),
    coalesce((p_delta->>'wait_seconds')::bigint, 0), coalesce((p_delta->>'wait_count')::int, 0))
  ON CONFLICT (city_id, day, hour, character_id, screen_id, theme) DO UPDATE SET
    submitted = s.submitted + excluded.submitted, auto_approved = s.auto_approved + excluded.auto_approved,
    held_approval = s.held_approval + excluded.held_approval, held_low_match = s.held_low_match + excluded.held_low_match,
    held_wrong_sheet = s.held_wrong_sheet + excluded.held_wrong_sheet, held_not_sheet = s.held_not_sheet + excluded.held_not_sheet,
    staff_approved = s.staff_approved + excluded.staff_approved, rejected = s.rejected + excluded.rejected,
    removed = s.removed + excluded.removed, named = s.named + excluded.named,
    qr_launch = s.qr_launch + excluded.qr_launch, keepsake_opens = s.keepsake_opens + excluded.keepsake_opens,
    score_sum = s.score_sum + excluded.score_sum, score_count = s.score_count + excluded.score_count,
    wait_seconds = s.wait_seconds + excluded.wait_seconds, wait_count = s.wait_count + excluded.wait_count;
$$;

CREATE FUNCTION public.scan_stats_report(p_city text, p_from date, p_to date)
RETURNS jsonb LANGUAGE sql STABLE SET search_path = public AS $$
  WITH r AS (SELECT * FROM public.scan_stats WHERE city_id = p_city AND day BETWEEN p_from AND p_to)
  SELECT jsonb_build_object(
    'totals', (SELECT jsonb_build_object(
      'submitted', coalesce(sum(submitted), 0), 'auto_approved', coalesce(sum(auto_approved), 0),
      'held_approval', coalesce(sum(held_approval), 0), 'held_low_match', coalesce(sum(held_low_match), 0),
      'held_wrong_sheet', coalesce(sum(held_wrong_sheet), 0), 'held_not_sheet', coalesce(sum(held_not_sheet), 0),
      'staff_approved', coalesce(sum(staff_approved), 0), 'rejected', coalesce(sum(rejected), 0),
      'removed', coalesce(sum(removed), 0), 'named', coalesce(sum(named), 0),
      'qr_launch', coalesce(sum(qr_launch), 0), 'keepsake_opens', coalesce(sum(keepsake_opens), 0),
      'score_sum', coalesce(sum(score_sum), 0), 'score_count', coalesce(sum(score_count), 0),
      'wait_seconds', coalesce(sum(wait_seconds), 0), 'wait_count', coalesce(sum(wait_count), 0)) FROM r),
    'by_day', coalesce((SELECT jsonb_agg(to_jsonb(x) ORDER BY x.day) FROM (
      SELECT day, sum(submitted) AS submitted, sum(auto_approved) AS auto_approved,
        sum(held_approval + held_low_match + held_wrong_sheet + held_not_sheet) AS held,
        sum(staff_approved) AS staff_approved, sum(rejected) AS rejected, sum(removed) AS removed,
        sum(named) AS named, sum(qr_launch) AS qr_launch, sum(keepsake_opens) AS keepsake_opens
      FROM r GROUP BY day) x), '[]'::jsonb),
    'by_hour', coalesce((SELECT jsonb_agg(to_jsonb(x) ORDER BY x.hour) FROM (
      SELECT hour, sum(submitted) AS submitted FROM r GROUP BY hour) x), '[]'::jsonb),
    'by_weekday', coalesce((SELECT jsonb_agg(to_jsonb(x) ORDER BY x.weekday) FROM (
      SELECT extract(dow FROM day)::int AS weekday, sum(submitted) AS submitted, count(DISTINCT day) AS days FROM r GROUP BY 1) x), '[]'::jsonb),
    'by_character', coalesce((SELECT jsonb_agg(to_jsonb(x) ORDER BY x.submitted DESC, x.id) FROM (
      SELECT character_id AS id, sum(submitted) AS submitted, sum(auto_approved) AS auto_approved,
        sum(held_approval + held_low_match + held_wrong_sheet + held_not_sheet) AS held,
        sum(rejected) AS rejected, sum(score_sum) AS score_sum, sum(score_count) AS score_count
      FROM r GROUP BY character_id) x), '[]'::jsonb),
    'by_screen', coalesce((SELECT jsonb_agg(to_jsonb(x) ORDER BY x.submitted DESC, x.id) FROM (
      SELECT screen_id AS id, sum(submitted) AS submitted FROM r GROUP BY screen_id) x), '[]'::jsonb),
    'by_theme', coalesce((SELECT jsonb_agg(to_jsonb(x) ORDER BY x.submitted DESC, x.id) FROM (
      SELECT theme AS id, sum(submitted) AS submitted FROM r GROUP BY theme) x), '[]'::jsonb)
  );
$$;

CREATE FUNCTION public.scan_stats_city_totals(p_cities text[], p_from date)
RETURNS TABLE (city_id text, submitted bigint) LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT s.city_id, sum(s.submitted)::bigint FROM public.scan_stats s
  WHERE s.city_id = ANY (p_cities) AND s.day >= p_from GROUP BY s.city_id;
$$;

REVOKE EXECUTE ON FUNCTION public.bump_scan_stats(text, date, integer, text, text, text, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.scan_stats_report(text, date, date) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.scan_stats_city_totals(text[], date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.bump_scan_stats(text, date, integer, text, text, text, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.scan_stats_report(text, date, date) TO service_role;
GRANT EXECUTE ON FUNCTION public.scan_stats_city_totals(text[], date) TO service_role;