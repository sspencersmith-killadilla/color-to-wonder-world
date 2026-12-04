ALTER TABLE public.world_settings ADD COLUMN zone_limit integer NOT NULL DEFAULT 0;
ALTER TABLE public.world_settings DROP CONSTRAINT IF EXISTS world_settings_character_minutes_check;