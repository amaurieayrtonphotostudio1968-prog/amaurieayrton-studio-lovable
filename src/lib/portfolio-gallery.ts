// Fonte única de dados para a galeria do Portfólio.
// Consumida por:
//   - /admin/curadoria (reordenação drag & drop)
//   - Home pública (seção Portfólio)
//
// Ordem canônica: `media_items.position` ASC, com `id` como tiebreaker
// determinístico. Nenhum agrupamento por categoria, data ou nome do arquivo
// é aplicado — a sequência exibida ao público é exatamente a mesma
// persistida pelo administrador na Curadoria.

import { supabase } from "@/integrations/supabase/client";
import type { MediaItem } from "@/lib/media";

export async function fetchPortfolioItems(): Promise<MediaItem[]> {
  const { data, error } = await supabase
    .from("media_items")
    .select("*")
    .eq("is_active", true)
    .eq("show_in_portfolio", true);
  if (error) throw error;
  const items = (data ?? []) as MediaItem[];
  // Ordenação defensiva no cliente:
  //  1) itens com position válida (> 0) primeiro, por position ASC;
  //  2) itens com position NULL ou <= 0 no final;
  //  3) id ASC como critério de desempate.
  return items.sort((a, b) => {
    const pa = typeof a.position === "number" ? a.position : null;
    const pb = typeof b.position === "number" ? b.position : null;
    const aInvalid = pa === null || pa <= 0;
    const bInvalid = pb === null || pb <= 0;
    if (aInvalid !== bInvalid) return aInvalid ? 1 : -1;
    if (!aInvalid && pa !== pb) return (pa as number) - (pb as number);
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}

export const PORTFOLIO_QUERY_KEY = ["portfolio-gallery"] as const;
