CREATE TABLE public.custom_worlds (
  id text PRIMARY KEY,
  label text NOT NULL,
  base_theme text NOT NULL DEFAULT 'storybook',
  image_data text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.custom_worlds TO service_role;
ALTER TABLE public.custom_worlds ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER custom_worlds_ring AFTER INSERT OR UPDATE OR DELETE ON public.custom_worlds
  FOR EACH STATEMENT EXECUTE FUNCTION public.ring_world();
ALTER TABLE public.world_settings ADD COLUMN character_worlds jsonb NOT NULL DEFAULT '{}'::jsonb;