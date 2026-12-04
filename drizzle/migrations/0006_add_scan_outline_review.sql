ALTER TABLE public.scans
  ADD COLUMN outline_score REAL,
  ADD COLUMN review_reason TEXT;

COMMENT ON COLUMN public.scans.outline_score IS 'On-device overlap score between photographed dark lines and the selected sheet outline; null for demo submissions and older scans.';
COMMENT ON COLUMN public.scans.review_reason IS 'Optional staff-review reason, such as outline-mismatch.';