
CREATE TABLE public.gallery_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.gallery_categories TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gallery_categories TO authenticated;
GRANT ALL ON public.gallery_categories TO service_role;

ALTER TABLE public.gallery_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public reads active gallery categories"
  ON public.gallery_categories FOR SELECT TO anon
  USING (is_active = true);

CREATE POLICY "Authenticated reads all gallery categories"
  ON public.gallery_categories FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Admins insert gallery categories"
  ON public.gallery_categories FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins update gallery categories"
  ON public.gallery_categories FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins delete gallery categories"
  ON public.gallery_categories FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER set_gallery_categories_updated_at
  BEFORE UPDATE ON public.gallery_categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.gallery_categories (name, slug, display_order, is_active) VALUES
  ('Gestante', 'gestante', 1, true),
  ('Retratos', 'retratos', 2, true),
  ('Moda',     'moda',     3, true),
  ('Cosplay',  'cosplay',  4, true),
  ('Marcas',   'marcas',   5, true),
  ('Família',  'familia',  6, true),
  ('Estúdio',  'estudio',  7, true)
ON CONFLICT (slug) DO NOTHING;
