import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type GuideStatsRow = {
  guide_id: string;
  attempts_total: number;
  completions_total: number;
  unique_completed_visitors: number;
  downloads_started_total: number;
  unique_download_visitors: number;
};

/**
 * Admin-only: returns aggregated stats for every guide.
 * - Requires a valid Supabase session (requireSupabaseAuth).
 * - The underlying RPC (admin_get_guide_stats) enforces has_role(auth.uid(), 'admin')
 *   server-side and raises 'Forbidden' otherwise. No visitor_token / cookie /
 *   attempt_id is ever returned — only aggregated numbers.
 */
export const getAllGuideStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc(
      "admin_get_guide_stats" as never,
    );
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as unknown as GuideStatsRow[];
    // Return as a map keyed by guide_id for cheap O(1) lookup on the client.
    const map: Record<string, GuideStatsRow> = {};
    for (const r of rows) map[r.guide_id] = r;
    return map;
  });
