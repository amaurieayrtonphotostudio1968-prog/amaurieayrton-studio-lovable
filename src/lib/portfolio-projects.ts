import { supabase } from "@/integrations/supabase/client";
import { getPublicMediaUrl, getMediaUrl, type MediaItem } from "@/lib/media";

export type ProjectStatus = "draft" | "published" | "archived";

export type PortfolioProject = {
  id: string;
  title: string;
  slug: string;
  category: string;
  short_description: string;
  status: ProjectStatus;
  featured: boolean;
  display_order: number;
  cover_media_item_id: string | null;
  created_at: string;
  updated_at: string;
  published_at: string | null;
};

export type PortfolioProjectItem = {
  id: string;
  project_id: string;
  media_item_id: string;
  display_order: number;
  created_at: string;
};

export const PROJECT_CATEGORIES: { key: string; label: string }[] = [
  { key: "gestante", label: "Gestante" },
  { key: "familia", label: "Família" },
  { key: "infantil", label: "Infantil" },
  { key: "retratos", label: "Retrato" },
  { key: "corporativo", label: "Corporativo" },
  { key: "moda", label: "Moda" },
  { key: "cosplay", label: "Cosplay" },
  { key: "artistas", label: "Artista / Banda" },
  { key: "marcas", label: "Marca" },
  { key: "autoral", label: "Projeto autoral" },
  { key: "outro", label: "Outro" },
];

export function categoryLabel(key: string): string {
  return PROJECT_CATEGORIES.find((c) => c.key === key)?.label ?? key;
}

export function toSlug(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Returns first available signed URL for a project cover, preferring watermarked. */
export async function coverUrlFor(
  project: Pick<PortfolioProject, "cover_media_item_id">,
  fallbackItem?: MediaItem | null,
): Promise<string | null> {
  let item: MediaItem | null = null;
  if (project.cover_media_item_id) {
    const { data } = await supabase
      .from("media_items")
      .select("*")
      .eq("id", project.cover_media_item_id)
      .maybeSingle();
    if (data) item = data as MediaItem;
  }
  if (!item && fallbackItem) item = fallbackItem;
  if (!item) return null;
  return (await getPublicMediaUrl(item)) ?? (await getMediaUrl(item.storage_path));
}
