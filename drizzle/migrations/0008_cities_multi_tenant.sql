CREATE TABLE public.cities (
  id text PRIMARY KEY,
  name text NOT NULL,
  pin_hash text,
  pin_salt text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.cities TO service_role;
ALTER TABLE public.cities ENABLE ROW LEVEL SECURITY;
INSERT INTO public.cities (id, name) VALUES ('main', 'StoryWorld Live') ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.screens ADD COLUMN city_id text NOT NULL DEFAULT 'main';
ALTER TABLE public.scans ADD COLUMN city_id text NOT NULL DEFAULT 'main';
ALTER TABLE public.custom_characters ADD COLUMN city_id text NOT NULL DEFAULT 'main';
ALTER TABLE public.custom_worlds ADD COLUMN city_id text NOT NULL DEFAULT 'main';
ALTER TABLE public.world_settings ADD COLUMN city_id text NOT NULL DEFAULT 'main';
CREATE UNIQUE INDEX world_settings_city_id_key ON public.world_settings (city_id);
CREATE SEQUENCE IF NOT EXISTS public.world_settings_id_seq START 1000 OWNED BY public.world_settings.id;
ALTER TABLE public.world_settings ALTER COLUMN id SET DEFAULT nextval('public.world_settings_id_seq');
GRANT USAGE ON SEQUENCE public.world_settings_id_seq TO service_role;
CREATE INDEX scans_city_idx ON public.scans (city_id);
CREATE INDEX screens_city_idx ON public.screens (city_id);