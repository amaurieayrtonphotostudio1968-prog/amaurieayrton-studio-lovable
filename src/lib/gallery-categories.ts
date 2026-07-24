// Categorias da galeria — fonte única, administrável em /admin/categorias.
// Substitui a lista fixa `CATEGORIES` de `src/lib/media.ts` para os locais
// que precisam refletir alterações do painel em tempo real.

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type GalleryCategory = {
  id: string;
  name: string;
  slug: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export const GALLERY_CATEGORIES_QUERY_KEY = ["gallery-categories"] as const;
export const GALLERY_CATEGORIES_PUBLIC_QUERY_KEY = ["gallery-categories-public"] as const;

export async function fetchAllGalleryCategories(): Promise<GalleryCategory[]> {
  const { data, error } = await supabase
    .from("gallery_categories")
    .select("*")
    .order("display_order", { ascending: true })
    .order("name", { ascending: true });
  if (error) throw error;
  return (data ?? []) as GalleryCategory[];
}

export async function fetchActiveGalleryCategories(): Promise<GalleryCategory[]> {
  const { data, error } = await supabase
    .from("gallery_categories")
    .select("*")
    .eq("is_active", true)
    .order("display_order", { ascending: true })
    .order("name", { ascending: true });
  if (error) throw error;
  return (data ?? []) as GalleryCategory[];
}

/** Slug determinístico compatível com PostgREST (a-z0-9-). */
export function toCategorySlug(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/** Hook: todas as categorias (admin). */
export function useAllGalleryCategories() {
  return useQuery({
    queryKey: GALLERY_CATEGORIES_QUERY_KEY,
    queryFn: fetchAllGalleryCategories,
    staleTime: 30_000,
  });
}

/** Hook: apenas categorias ativas (uso público/admin em selects). */
export function useActiveGalleryCategories() {
  return useQuery({
    queryKey: GALLERY_CATEGORIES_PUBLIC_QUERY_KEY,
    queryFn: fetchActiveGalleryCategories,
    staleTime: 30_000,
  });
}
