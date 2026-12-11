ALTER TABLE public.screens ADD COLUMN archived boolean NOT NULL DEFAULT false;
ALTER TABLE public.world_settings ADD COLUMN archived_worlds jsonb NOT NULL DEFAULT '[]'::jsonb;
COMMENT ON COLUMN public.screens.archived IS 'Temporarily unavailable screen; restoring retains ID, theme, samples setting and existing drawings.';
COMMENT ON COLUMN public.world_settings.archived_worlds IS 'World theme IDs hidden from this library theme picker; existing screen assignments remain unchanged.';