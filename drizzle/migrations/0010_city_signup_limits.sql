CREATE TABLE public.city_signups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_hash text NOT NULL,
  city_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX city_signups_ip_created ON public.city_signups (ip_hash, created_at DESC);
GRANT ALL ON public.city_signups TO service_role;
ALTER TABLE public.city_signups ENABLE ROW LEVEL SECURITY;