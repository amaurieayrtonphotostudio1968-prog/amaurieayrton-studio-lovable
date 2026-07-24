import { createServerFn } from "@tanstack/react-start";
import { getCookie, setCookie } from "@tanstack/react-start/server";

const VISITOR_COOKIE = "guide_visitor";
const ATTEMPT_TTL_MIN = 20;
const SIGNED_URL_SECONDS = 60 * 5;
type Step = "instagram" | "post" | "share" | "confirm";

function getOrSetVisitorToken(): string {
  const existing = getCookie(VISITOR_COOKIE);
  if (existing && /^[a-f0-9-]{16,}$/i.test(existing)) return existing;
  const token = crypto.randomUUID() + "-" + crypto.randomUUID();
  setCookie(VISITOR_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return token;
}

async function loadActiveGuide(guideId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("guides")
    .select(
      "id, active, pdf_path, unlock_mode, require_instagram, require_post, require_share, require_confirm",
    )
    .eq("id", guideId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data || !data.active) throw new Error("Guia indisponível.");
  return data;
}

async function loadOwnedAttempt(attemptId: string, visitorToken: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("guide_unlock_attempts" as never)
    .select("id, guide_id, visitor_token, expires_at, completed_at")
    .eq("id", attemptId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Tentativa inválida.");
  const row = data as { id: string; guide_id: string; visitor_token: string; expires_at: string; completed_at: string | null };
  if (row.visitor_token !== visitorToken) throw new Error("Tentativa inválida.");
  if (new Date(row.expires_at).getTime() < Date.now()) throw new Error("Tentativa expirada.");
  return row;
}

export const startGuideUnlock = createServerFn({ method: "POST" })
  .inputValidator((input: { guideId: string }) => input)
  .handler(async ({ data }) => {
    const guide = await loadActiveGuide(data.guideId);
    if (guide.unlock_mode !== "social") throw new Error("Guia não requer desbloqueio.");
    const visitorToken = getOrSetVisitorToken();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const expiresAt = new Date(Date.now() + ATTEMPT_TTL_MIN * 60_000).toISOString();
    const { data: inserted, error } = await supabaseAdmin
      .from("guide_unlock_attempts" as never)
      .insert({ guide_id: guide.id, visitor_token: visitorToken, expires_at: expiresAt } as never)
      .select("id, expires_at")
      .single();
    if (error || !inserted) throw new Error(error?.message ?? "Falha ao iniciar.");
    const row = inserted as { id: string; expires_at: string };
    return { attemptId: row.id, expiresAt: row.expires_at };
  });

async function recordStep(attemptId: string, step: Step) {
  const visitorToken = getOrSetVisitorToken();
  const attempt = await loadOwnedAttempt(attemptId, visitorToken);
  const guide = await loadActiveGuide(attempt.guide_id);
  const requiredMap: Record<Step, boolean> = {
    instagram: guide.require_instagram,
    post: guide.require_post,
    share: guide.require_share,
    confirm: guide.require_confirm,
  };
  if (!requiredMap[step]) throw new Error("Etapa não aplicável.");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin
    .from("guide_unlock_events" as never)
    .upsert({ attempt_id: attemptId, step } as never, { onConflict: "attempt_id,step" });
  if (error) throw new Error(error.message);
  return { ok: true };
}

export const openGuideInstagramStep = createServerFn({ method: "POST" })
  .inputValidator((i: { attemptId: string }) => i)
  .handler(({ data }) => recordStep(data.attemptId, "instagram"));

export const openGuidePostStep = createServerFn({ method: "POST" })
  .inputValidator((i: { attemptId: string }) => i)
  .handler(({ data }) => recordStep(data.attemptId, "post"));

export const recordGuideShareStep = createServerFn({ method: "POST" })
  .inputValidator((i: { attemptId: string }) => i)
  .handler(({ data }) => recordStep(data.attemptId, "share"));

export const confirmGuideUnlock = createServerFn({ method: "POST" })
  .inputValidator((i: { attemptId: string }) => i)
  .handler(({ data }) => recordStep(data.attemptId, "confirm"));

/**
 * Generates a short-lived signed URL for a guide PDF.
 * Authorization is based ONLY on server-side records — never on booleans
 * sent by the client.
 */
export const getGuideDownloadUrl = createServerFn({ method: "POST" })
  .inputValidator((input: { guideId: string; attemptId?: string }) => input)
  .handler(async ({ data }) => {
    const guide = await loadActiveGuide(data.guideId);
    if (!guide.pdf_path) throw new Error("Guia indisponível.");

    if (guide.unlock_mode === "social") {
      if (!data.attemptId) throw new Error("Tentativa ausente.");
      const visitorToken = getOrSetVisitorToken();
      const attempt = await loadOwnedAttempt(data.attemptId, visitorToken);
      if (attempt.guide_id !== guide.id) throw new Error("Tentativa inválida.");

      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: events, error: evErr } = await supabaseAdmin
        .from("guide_unlock_events" as never)
        .select("step")
        .eq("attempt_id", attempt.id);
      if (evErr) throw new Error(evErr.message);
      const done = new Set((events as { step: Step }[] | null ?? []).map((e) => e.step));
      const required: Step[] = [];
      if (guide.require_instagram) required.push("instagram");
      if (guide.require_post) required.push("post");
      if (guide.require_share) required.push("share");
      if (guide.require_confirm) required.push("confirm");
      const missing = required.filter((s) => !done.has(s));
      if (missing.length > 0) throw new Error("Etapas de desbloqueio pendentes.");

      // Idempotent completion: only mark completed_at on the first successful validation
      // for this attempt. Repeated calls (retry, refresh, new signed URL) do not duplicate.
      if (!attempt.completed_at) {
        const nowIso = new Date().toISOString();
        const { data: updated, error: updErr } = await supabaseAdmin
          .from("guide_unlock_attempts" as never)
          .update({ completed_at: nowIso } as never)
          .eq("id", attempt.id)
          .is("completed_at", null)
          .select("id");
        if (updErr) throw new Error(updErr.message);
        const didComplete = Array.isArray(updated) && updated.length > 0;
        if (didComplete) {
          // Count only completions that transitioned from NULL → now(); safe against races.
          // Unique visitor uniqueness is enforced at read time (see admin analytics),
          // by counting DISTINCT visitor_token WHERE completed_at IS NOT NULL.
          await supabaseAdmin.rpc("increment_guide_stat", {
            _guide_id: guide.id,
            _stat: "unlock_count",
          });
        }
      }
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: signed, error: signErr } = await supabaseAdmin.storage
      .from("guide-pdfs")
      .createSignedUrl(guide.pdf_path, SIGNED_URL_SECONDS, { download: true });
    if (signErr || !signed) throw new Error(signErr?.message ?? "Não foi possível gerar o link.");

    await supabaseAdmin.rpc("increment_guide_stat", {
      _guide_id: guide.id,
      _stat: "download_count",
    });

    return { url: signed.signedUrl, expiresIn: SIGNED_URL_SECONDS };
  });

/**
 * Records the moment the visitor actually activated the final PDF link
 * (mobile "Abrir ou baixar PDF" tap, desktop download button, or copying
 * the temporary link). Idempotent per attempt: only NULL → now() counts.
 * For direct-mode guides (no unlock flow) the attempt is optional.
 */
export const recordGuideDownloadStart = createServerFn({ method: "POST" })
  .inputValidator((input: { guideId: string; attemptId?: string }) => {
    if (typeof input?.guideId !== "string" || !/^[0-9a-f-]{36}$/i.test(input.guideId)) {
      throw new Error("Invalid guideId");
    }
    if (input.attemptId !== undefined && !/^[0-9a-f-]{36}$/i.test(input.attemptId)) {
      throw new Error("Invalid attemptId");
    }
    return input;
  })
  .handler(async ({ data }) => {
    const guide = await loadActiveGuide(data.guideId);

    // Social-mode guides MUST have a validated, completed attempt tied to this visitor.
    if (guide.unlock_mode === "social") {
      if (!data.attemptId) return { ok: false, reason: "missing_attempt" };
      const visitorToken = getOrSetVisitorToken();
      let attempt;
      try {
        attempt = await loadOwnedAttempt(data.attemptId, visitorToken);
      } catch {
        return { ok: false, reason: "invalid_attempt" };
      }
      if (attempt.guide_id !== guide.id) return { ok: false, reason: "guide_mismatch" };
      if (!attempt.completed_at) return { ok: false, reason: "not_completed" };

      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: updated, error } = await supabaseAdmin
        .from("guide_unlock_attempts" as never)
        .update({ download_started_at: new Date().toISOString() } as never)
        .eq("id", attempt.id)
        .is("download_started_at", null)
        .select("id");
      if (error) throw new Error(error.message);
      return { ok: true, firstTime: Array.isArray(updated) && updated.length > 0 };
    }

    // Direct-mode guides: no attempt / unlock flow; nothing to persist per-visitor.
    return { ok: true, firstTime: false, direct: true };
  });

