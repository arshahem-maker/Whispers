-- A deliberately separate sink for public, synthetic-only Neon write demos.
-- It cannot store a narrative, identity, precise location, photo, or real report.
CREATE TABLE public.whispers_public_demo_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scenario text NOT NULL CHECK (scenario IN (
    'water_point_unavailable',
    'clinic_service_delayed',
    'shelter_damage'
  )),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '24 hours',
  CHECK (expires_at > created_at AND expires_at <= created_at + interval '25 hours')
);

CREATE INDEX whispers_public_demo_submissions_expiry_idx
  ON public.whispers_public_demo_submissions (expires_at);

ALTER TABLE public.whispers_public_demo_submissions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.whispers_public_demo_submissions FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.whispers_public_demo_submissions TO service_role;
