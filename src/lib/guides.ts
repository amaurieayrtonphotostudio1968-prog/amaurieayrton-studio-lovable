import { supabase } from "@/integrations/supabase/client";
import { trackGuideStatServer } from "@/lib/guide-stats.functions";

export type GuideUnlockMode = "direct" | "social";

export type Guide = {
  id: string;
  title: string;
  slug: string;
  category: string;
  short_description: string;
  full_description: string;
  cover_path: string | null;
  pdf_path: string | null;
  page_count: number | null;
  featured: boolean;
  active: boolean;
  sort_order: number;
  download_count: number;
  created_at: string;
  updated_at: string;
  unlock_mode: GuideUnlockMode;
  require_instagram: boolean;
  require_post: boolean;
  require_share: boolean;
  require_confirm: boolean;
  instagram_url: string;
  post_url: string;
  share_url: string;
  share_message: string;
  view_count: number;
  modal_open_count: number;
  instagram_click_count: number;
  post_click_count: number;
  share_count: number;
  unlock_count: number;
  show_public_counter: boolean;
};

export type GuideStat =
  | "view_count"
  | "modal_open_count"
  | "instagram_click_count"
  | "post_click_count"
  | "share_count"
  | "unlock_count"
  | "download_count";

export async function trackGuideStat(guideId: string, stat: GuideStat) {
  try {
    await trackGuideStatServer({ data: { guideId, stat } });
  } catch {
    // fire and forget
  }
}

export const GUIDE_CATEGORIES: { key: string; label: string }[] = [
  { key: "gestante", label: "Gestante" },
  { key: "familia", label: "Família" },
  { key: "infantil", label: "Infantil" },
  { key: "retratos", label: "Retrato Profissional" },
  { key: "corporativo", label: "Corporativo" },
  { key: "moda", label: "Moda" },
  { key: "cosplay", label: "Cosplay" },
  { key: "artistas", label: "Bandas e Artistas" },
  { key: "marcas", label: "Marcas e Redes Sociais" },
  { key: "preparacao", label: "Preparação para Ensaio" },
  { key: "outros", label: "Outros" },
];

export const COVER_BUCKET = "guide-covers";
export const PDF_BUCKET = "guide-pdfs";

export const ACCEPTED_COVER_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
export const ACCEPTED_PDF_TYPE = "application/pdf";
export const MAX_PDF_MB = 50;
export const MAX_COVER_MB = 8;

const urlCache = new Map<string, { url: string; exp: number }>();

export async function getSignedUrl(bucket: string, path: string, expiresInSec = 60 * 60 * 24 * 7): Promise<string | null> {
  if (!path) return null;
  const key = `${bucket}:${path}`;
  const cached = urlCache.get(key);
  if (cached && cached.exp > Date.now()) return cached.url;
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, expiresInSec);
  if (error || !data) return null;
  urlCache.set(key, { url: data.signedUrl, exp: Date.now() + (expiresInSec - 3600) * 1000 });
  return data.signedUrl;
}

export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "")
    .slice(0, 80);
}

export async function getCoverUrl(path: string | null | undefined) {
  return path ? getSignedUrl(COVER_BUCKET, path) : null;
}

export async function getPdfDownloadUrl(path: string | null | undefined) {
  if (!path) return null;
  const { data, error } = await supabase.storage.from(PDF_BUCKET).createSignedUrl(path, 60 * 5, { download: true });
  if (error || !data) return null;
  return data.signedUrl;
}
