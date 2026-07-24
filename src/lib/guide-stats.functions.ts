import { createServerFn } from "@tanstack/react-start";

const ALLOWED = new Set([
  "view_count",
  "modal_open_count",
  "instagram_click_count",
  "post_click_count",
  "share_count",
  "unlock_count",
  "download_count",
]);

export const trackGuideStatServer = createServerFn({ method: "POST" })
  .inputValidator((input: { guideId: string; stat: string }) => {
    if (typeof input?.guideId !== "string" || !/^[0-9a-f-]{36}$/i.test(input.guideId)) {
      throw new Error("Invalid guideId");
    }
    if (typeof input?.stat !== "string" || !ALLOWED.has(input.stat)) {
      throw new Error("Invalid stat");
    }
    return input;
  })
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.rpc("increment_guide_stat", {
      _guide_id: data.guideId,
      _stat: data.stat,
    });
    return { ok: true };
  });
