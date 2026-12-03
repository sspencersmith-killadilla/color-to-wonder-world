ALTER TABLE public.world_settings ADD COLUMN theme text NOT NULL DEFAULT 'storybook';

CREATE TABLE public.custom_characters (
  id text PRIMARY KEY,
  label text NOT NULL,
  zone text NOT NULL,
  motion text NOT NULL,
  size real NOT NULL DEFAULT 0.12,
  art_data text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.custom_characters TO service_role;
ALTER TABLE public.custom_characters ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER custom_characters_ring AFTER INSERT OR UPDATE OR DELETE ON public.custom_characters
  FOR EACH STATEMENT EXECUTE FUNCTION public.ring_world();