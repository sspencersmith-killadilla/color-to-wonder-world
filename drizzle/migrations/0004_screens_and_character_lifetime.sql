CREATE TABLE public.screens (
  id text PRIMARY KEY,
  label text NOT NULL,
  theme text NOT NULL DEFAULT 'storybook',
  show_samples boolean NOT NULL DEFAULT true,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.screens TO service_role;
ALTER TABLE public.screens ENABLE ROW LEVEL SECURITY;
INSERT INTO public.screens (id, label, theme, show_samples)
  SELECT 'main', 'Main screen', theme, show_samples FROM public.world_settings WHERE id = 1;
INSERT INTO public.screens (id, label) VALUES ('main', 'Main screen') ON CONFLICT (id) DO NOTHING;
CREATE TRIGGER screens_ring AFTER INSERT OR UPDATE OR DELETE ON public.screens
  FOR EACH STATEMENT EXECUTE FUNCTION public.ring_world();
ALTER TABLE public.scans ADD COLUMN screen_id text NOT NULL DEFAULT 'main';
ALTER TABLE public.world_settings ADD COLUMN character_minutes integer NOT NULL DEFAULT 5;
COMMENT ON COLUMN public.world_settings.theme IS 'DEPRECATED: replaced by screens.theme';
COMMENT ON COLUMN public.world_settings.show_samples IS 'DEPRECATED: replaced by screens.show_samples';