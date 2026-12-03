-- Run once on YOUR OWN Supabase after applying drizzle/migrations/*.sql in order.
-- Private bucket for the transparent cutouts (never the camera photo).
INSERT INTO storage.buckets (id, name, public) VALUES ('cutouts', 'cutouts', false)
ON CONFLICT (id) DO NOTHING;
