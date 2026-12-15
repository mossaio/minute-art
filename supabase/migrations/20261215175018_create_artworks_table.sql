/*
# Create artworks table (single-tenant, no auth)

1. New Tables
- `artworks`: saved favorite compositions for the Minute Art app.
  - `id` (uuid, primary key)
  - `seed` (text, not null) — the deterministic seed used to regenerate the artwork
  - `title` (text) — optional label shown in the gallery
  - `created_at` (timestamptz, default now())
2. Security
- Enable RLS on `artworks`.
- Grant SELECT, INSERT, DELETE to `anon` + `authenticated` so the no-auth frontend can read and save compositions.
- Allow anon + authenticated CRUD because this is a single-tenant app with no sign-in; saved pieces are intentionally shared.
*/

CREATE TABLE IF NOT EXISTS artworks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seed text NOT NULL,
  title text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE artworks ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON artworks TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_artworks" ON artworks;
CREATE POLICY "anon_select_artworks" ON artworks FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_artworks" ON artworks;
CREATE POLICY "anon_insert_artworks" ON artworks FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_artworks" ON artworks;
CREATE POLICY "anon_delete_artworks" ON artworks FOR DELETE
TO anon, authenticated USING (true);
