CREATE TABLE public.scans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  character_id text NOT NULL,
  first_name text,
  image_path text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  name_hidden boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  approved_at timestamptz
);
GRANT ALL ON public.scans TO service_role;
ALTER TABLE public.scans ENABLE ROW LEVEL SECURITY;
CREATE INDEX scans_status_idx ON public.scans(status, approved_at);

CREATE TABLE public.world_settings (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  approval_mode boolean NOT NULL DEFAULT true,
  sound_on boolean NOT NULL DEFAULT false,
  reload_time text NOT NULL DEFAULT '03:00',
  cleanup_time text NOT NULL DEFAULT '21:00',
  timezone text NOT NULL DEFAULT 'America/New_York',
  last_cleanup_date date,
  scans_today int NOT NULL DEFAULT 0,
  scans_today_date date
);
GRANT ALL ON public.world_settings TO service_role;
ALTER TABLE public.world_settings ENABLE ROW LEVEL SECURITY;
INSERT INTO public.world_settings (id) VALUES (1);

CREATE OR REPLACE FUNCTION public.ring_world()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM realtime.send('{}'::jsonb, 'changed', 'world', false);
  RETURN NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.ring_world() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER scans_ring AFTER INSERT OR UPDATE OR DELETE ON public.scans
  FOR EACH STATEMENT EXECUTE FUNCTION public.ring_world();
CREATE TRIGGER settings_ring AFTER UPDATE ON public.world_settings
  FOR EACH STATEMENT EXECUTE FUNCTION public.ring_world();