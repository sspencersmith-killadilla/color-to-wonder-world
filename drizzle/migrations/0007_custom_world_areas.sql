ALTER TABLE public.custom_worlds ADD COLUMN areas jsonb;
COMMENT ON COLUMN public.custom_worlds.areas IS 'Normalized staff-defined space, sky, land and sea bands; null preserves the original layout.';