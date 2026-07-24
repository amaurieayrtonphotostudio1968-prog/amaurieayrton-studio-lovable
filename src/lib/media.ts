import { supabase } from "@/integrations/supabase/client";

export type MediaItem = {
  id: string;
  title: string;
  alt_text: string;
  category: string;
  storage_path: string;
  watermarked_path: string | null;
  watermarked_at: string | null;
  position: number;
  is_active: boolean;
  is_featured: boolean;
  focal_x: number;
  focal_y: number;
  usage_locations: string[];
  show_in_portfolio: boolean;
  show_in_home: boolean;
  source_key: string | null;
  row_break: boolean;
  created_at: string;
  updated_at: string;
};

export const CATEGORIES: { key: string; label: string }[] = [
  { key: "home", label: "Home" },
  { key: "sobre", label: "Sobre" },
  { key: "estudio", label: "Estúdio" },
  { key: "gestante", label: "Gestante" },
  { key: "familia", label: "Família" },
  { key: "infantil", label: "Infantil" },
  { key: "moda", label: "Moda" },
  { key: "cosplay", label: "Cosplay" },
  { key: "artistas", label: "Bandas e Artistas" },
  { key: "corporativo", label: "Corporativo" },
  { key: "retratos", label: "Retratos Profissionais" },
  { key: "marcas", label: "Marcas e Redes Sociais" },
  { key: "aluguel", label: "Aluguel do Estúdio" },
];

export const ACCEPTED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

const urlCache = new Map<string, { url: string; exp: number }>();

export async function getMediaUrl(path: string): Promise<string | null> {
  const cached = urlCache.get(path);
  if (cached && cached.exp > Date.now()) return cached.url;
  const { data, error } = await supabase.storage.from("media").createSignedUrl(path, 60 * 60 * 24 * 7);
  if (error || !data) return null;
  urlCache.set(path, { url: data.signedUrl, exp: Date.now() + 6 * 24 * 60 * 60 * 1000 });
  return data.signedUrl;
}

/**
 * Public consumers MUST call this instead of getMediaUrl(storage_path).
 * Returns a signed URL ONLY for the pixel-baked watermarked derivative.
 * Never falls back to the private original — if the watermark has not
 * been generated yet the function returns null and the UI must render a
 * placeholder rather than expose the unmarked photo.
 */
export async function getPublicMediaUrl(item: Pick<MediaItem, "watermarked_path">): Promise<string | null> {
  if (!item.watermarked_path) return null;
  return getMediaUrl(item.watermarked_path);
}

export async function withUrls(items: MediaItem[]): Promise<(MediaItem & { url: string })[]> {
  const out = await Promise.all(
    items.map(async (m) => ({ ...m, url: (await getPublicMediaUrl(m)) ?? "" })),
  );
  return out.filter((m) => m.url);
}
