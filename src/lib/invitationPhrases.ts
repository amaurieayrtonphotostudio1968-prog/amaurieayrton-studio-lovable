export const PHRASE_CATEGORIES = [
  "Gestante",
  "Família",
  "Retratos",
  "Feminino",
  "Infantil",
  "Moda",
  "Corporativo",
  "Geral",
] as const;

export type PhraseCategory = (typeof PHRASE_CATEGORIES)[number];

export const DEFAULT_INVITATION_PHRASE = "Você faz parte da nossa história.";

/**
 * Mapeia o tipo de ensaio (session_type usado nos convites) para a categoria
 * mais provável de frases. Usado apenas como sugestão de filtro inicial no
 * formulário de "Novo convite".
 */
export function suggestCategoryForSession(
  sessionType: string | null | undefined,
): PhraseCategory {
  const s = (sessionType ?? "").toLowerCase();
  if (!s) return "Geral";
  if (s.includes("gestante") || s.includes("gestação") || s.includes("gravid"))
    return "Gestante";
  if (s.includes("família") || s.includes("familia")) return "Família";
  if (s.includes("infantil") || s.includes("criança") || s.includes("crianca"))
    return "Infantil";
  if (s.includes("corporativ") || s.includes("marca") || s.includes("produto"))
    return "Corporativo";
  if (s.includes("moda") || s.includes("editorial") || s.includes("fashion"))
    return "Moda";
  if (
    s.includes("pin-up") ||
    s.includes("pin up") ||
    s.includes("sensual") ||
    s.includes("boudoir") ||
    s.includes("feminino")
  )
    return "Feminino";
  if (
    s.includes("retrato") ||
    s.includes("portrait") ||
    s.includes("cosplay") ||
    s.includes("artista") ||
    s.includes("banda") ||
    s.includes("autoral")
  )
    return "Retratos";
  return "Geral";
}
