// Catálogo de fotografias estáticas usadas no site.
// Este arquivo é a única fonte de verdade para importar fotos que
// historicamente ficaram embutidas no código para dentro da biblioteca
// administrável (media_items). Cada entrada possui um `source_key` estável
// usado para evitar duplicação em importações repetidas.

import hero from "@/assets/hero-photographer.jpg";
import amauriPortrait from "@/assets/amauri-portrait.jpg";
import studioInterior from "@/assets/studio-interior.jpg";
import studioRental from "@/assets/studio-rental.jpg";
import catGestante from "@/assets/cat-gestante.jpg";
import catModa from "@/assets/cat-moda.jpg";
import catCosplay from "@/assets/cat-cosplay.jpg";
import catRetratos from "@/assets/cat-retratos.jpg";
import catMarcas from "@/assets/cat-marcas.jpg";

export type StaticSitePhoto = {
  source_key: string;
  asset: string;
  title: string;
  alt_text: string;
  category: string;
  usage_locations: string[];
  show_in_portfolio: boolean;
  show_in_home: boolean;
  is_featured?: boolean;
};

export const SITE_PHOTOS_CATALOG: StaticSitePhoto[] = [
  {
    source_key: "static:hero-photographer",
    asset: hero,
    title: "Hero — Fotógrafo em ação",
    alt_text: "Amauri Manso fotografando",
    category: "retratos",
    usage_locations: ["hero", "chamada"],
    show_in_portfolio: false,
    show_in_home: true,
    is_featured: true,
  },
  {
    source_key: "static:amauri-portrait",
    asset: amauriPortrait,
    title: "Retrato — Amauri Manso",
    alt_text: "Amauri Manso",
    category: "retratos",
    usage_locations: ["sobre"],
    show_in_portfolio: false,
    show_in_home: true,
  },
  {
    source_key: "static:studio-interior",
    asset: studioInterior,
    title: "Estúdio — Interior",
    alt_text: "Interior do estúdio",
    category: "estudio",
    usage_locations: ["estudio"],
    show_in_portfolio: false,
    show_in_home: true,
  },
  {
    source_key: "static:studio-structure",
    asset: studioInterior,
    title: "Estúdio — Estrutura técnica",
    alt_text: "Estrutura técnica do estúdio fotográfico com iluminação profissional",
    category: "estudio",
    usage_locations: ["estrutura"],
    show_in_portfolio: false,
    show_in_home: true,
  },
  {
    source_key: "static:studio-rental",
    asset: studioRental,
    title: "Estúdio — Aluguel",
    alt_text: "Espaço disponível para aluguel",
    category: "estudio",
    usage_locations: ["estudio", "aluguel"],
    show_in_portfolio: false,
    show_in_home: true,
  },
  { source_key: "static:cat-gestante", asset: catGestante, title: "Ensaio — Gestante", alt_text: "Ensaio gestante", category: "gestante", usage_locations: ["ensaio-card", "portfolio"], show_in_portfolio: true, show_in_home: true, is_featured: true },
  { source_key: "static:cat-retratos", asset: catRetratos, title: "Ensaio — Retratos", alt_text: "Retratos profissionais", category: "retratos", usage_locations: ["ensaio-card", "portfolio"], show_in_portfolio: true, show_in_home: true, is_featured: true },
  { source_key: "static:cat-moda", asset: catModa, title: "Ensaio — Moda", alt_text: "Ensaio de moda", category: "moda", usage_locations: ["ensaio-card", "portfolio"], show_in_portfolio: true, show_in_home: true, is_featured: true },
  { source_key: "static:cat-cosplay", asset: catCosplay, title: "Ensaio — Cosplay", alt_text: "Ensaio cosplay", category: "cosplay", usage_locations: ["ensaio-card", "portfolio"], show_in_portfolio: true, show_in_home: true, is_featured: true },
  { source_key: "static:cat-marcas", asset: catMarcas, title: "Ensaio — Marcas e Redes", alt_text: "Marcas e redes sociais", category: "marcas", usage_locations: ["ensaio-card", "portfolio"], show_in_portfolio: true, show_in_home: true, is_featured: true },
];

export const USAGE_LOCATIONS: { key: string; label: string }[] = [
  { key: "hero", label: "Hero (página inicial)" },
  { key: "sobre", label: "Sobre o fotógrafo" },
  { key: "estudio", label: "O Estúdio" },
  { key: "estrutura", label: "Estrutura técnica" },
  { key: "aluguel", label: "Aluguel do estúdio" },
  { key: "chamada", label: "Chamada emocional" },
  { key: "ensaio-card", label: "Card de Ensaios" },
  { key: "portfolio", label: "Portfólio / Lightbox" },
];

export function usageLabel(key: string): string {
  return USAGE_LOCATIONS.find((u) => u.key === key)?.label ?? key;
}
