ALTER TABLE public.world_settings DROP CONSTRAINT IF EXISTS world_settings_id_check;
INSERT INTO public.world_settings (city_id) SELECT c.id FROM public.cities c
  WHERE NOT EXISTS (SELECT 1 FROM public.world_settings w WHERE w.city_id = c.id);
INSERT INTO public.screens (id, label, city_id) SELECT c.id || '-main', 'Main screen', c.id FROM public.cities c
  WHERE c.id <> 'main' AND NOT EXISTS (SELECT 1 FROM public.screens s WHERE s.id = c.id || '-main');