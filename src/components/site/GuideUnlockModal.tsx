import { useEffect, useMemo, useRef, useState } from "react";
import { X, Instagram, ExternalLink, Share2, Check, Download, Copy, Loader2, FileDown, RefreshCw } from "lucide-react";
import { trackGuideStat, type Guide } from "@/lib/guides";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  getGuideDownloadUrl,
  startGuideUnlock,
  openGuideInstagramStep,
  openGuidePostStep,
  recordGuideShareStep,
  confirmGuideUnlock,
  recordGuideDownloadStart,
} from "@/lib/guide-download.functions";

// Fire-and-forget: never awaited, never preventDefault. Preserves the mobile
// "real second tap" navigation and the desktop navigation timing.
function fireDownloadStart(guideId: string, attemptId: string | null) {
  try {
    void recordGuideDownloadStart({
      data: { guideId, ...(attemptId ? { attemptId } : {}) },
    });
  } catch { /* ignore */ }
}

type StepKey = "instagram" | "post" | "share" | "confirm";

const SIGNED_URL_TTL_MS = 5 * 60 * 1000;

export function GuideUnlockModal({ guide, onClose }: { guide: Guide; onClose: () => void }) {
  const isMobile = useIsMobile();
  const [done, setDone] = useState<Record<StepKey, boolean>>({
    instagram: false,
    post: false,
    share: false,
    confirm: false,
  });
  const [preparing, setPreparing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [unlockTracked, setUnlockTracked] = useState(false);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [urlExpired, setUrlExpired] = useState(false);
  const expiryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const required: StepKey[] = useMemo(() => {
    const r: StepKey[] = [];
    if (guide.require_instagram) r.push("instagram");
    if (guide.require_post) r.push("post");
    if (guide.require_share) r.push("share");
    // Confirmação só faz sentido se existir ao menos uma ação social anterior.
    const hasSocial = guide.require_instagram || guide.require_post || guide.require_share;
    if (guide.require_confirm && hasSocial) r.push("confirm");
    return r;
  }, [guide]);

  const showConfirm = guide.require_confirm && (guide.require_instagram || guide.require_post || guide.require_share);

  const allDone = required.every((k) => done[k]);

  useEffect(() => {
    trackGuideStat(guide.id, "modal_open_count");
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    (async () => {
      try {
        const res = await startGuideUnlock({ data: { guideId: guide.id } });
        setAttemptId(res.attemptId);
      } catch (e) {
        console.error(e);
        setError("Não foi possível iniciar o desbloqueio. Recarregue a página.");
      }
    })();
    return () => { document.body.style.overflow = prev; };
  }, [guide.id]);

  // unlock_count is now incremented server-side inside getGuideDownloadUrl,
  // only after the backend validates every required event. The client no
  // longer self-reports "unlock" based on React state (which could be forged).
  useEffect(() => {
    if (allDone && !unlockTracked) setUnlockTracked(true);
  }, [allDone, unlockTracked]);

  async function markServer(step: StepKey, fn: (args: { data: { attemptId: string } }) => Promise<unknown>) {
    if (!attemptId) return;
    try {
      await fn({ data: { attemptId } });
      setDone((d) => ({ ...d, [step]: true }));
    } catch (e) {
      console.error(e);
      setError("Não foi possível registrar a etapa. Tente novamente.");
    }
  }

  async function openInstagram() {
    trackGuideStat(guide.id, "instagram_click_count");
    if (guide.instagram_url) window.open(guide.instagram_url, "_blank", "noopener,noreferrer");
    await markServer("instagram", openGuideInstagramStep);
  }

  async function openPost() {
    trackGuideStat(guide.id, "post_click_count");
    if (guide.post_url) window.open(guide.post_url, "_blank", "noopener,noreferrer");
    await markServer("post", openGuidePostStep);
  }

  async function doShare() {
    trackGuideStat(guide.id, "share_count");
    const shareData = {
      title: guide.title,
      text: guide.share_message || `Confira o guia "${guide.title}" da Amauri & Ayrton Photo Studio.`,
      url: guide.share_url || window.location.href,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(`${shareData.text} ${shareData.url}`);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    } catch {
      // user cancelled — still count as acionado
    }
    await markServer("share", recordGuideShareStep);
  }

  async function toggleConfirm(checked: boolean) {
    if (!checked) {
      // We don't unrecord server-side; simply reflect UI. Server state remains valid.
      setDone((d) => ({ ...d, confirm: false }));
      return;
    }
    await markServer("confirm", confirmGuideUnlock);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(guide.share_url || window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch { /* ignore */ }
  }

  function scheduleExpiry() {
    if (expiryTimerRef.current) clearTimeout(expiryTimerRef.current);
    expiryTimerRef.current = setTimeout(() => setUrlExpired(true), SIGNED_URL_TTL_MS);
  }

  useEffect(() => {
    return () => { if (expiryTimerRef.current) clearTimeout(expiryTimerRef.current); };
  }, []);

  async function download() {
    if (!guide.pdf_path || !attemptId) return;
    setPreparing(true);
    setError(null);
    setUrlExpired(false);
    try {
      const res = await getGuideDownloadUrl({
        data: { guideId: guide.id, attemptId },
      });
      if (res?.url) {
        if (isMobile) {
          // No mobile: NÃO forçar navegação após await. Exige segundo toque real
          // do usuário sobre um <a> real renderizado abaixo.
          setSignedUrl(res.url);
          setLinkCopied(false);
          scheduleExpiry();
        } else {
          // Desktop: registrar acionamento do link final (fire-and-forget) ANTES
          // de navegar, para não bloquear o comportamento existente.
          fireDownloadStart(guide.id, attemptId);
          window.location.href = res.url;
        }
      }
    } catch (e) {
      console.error(e);
      setError("Não foi possível preparar o arquivo.");
    } finally {
      setTimeout(() => setPreparing(false), 800);
    }
  }

  async function copySignedUrl() {
    if (!signedUrl || urlExpired) return;
    try {
      await navigator.clipboard.writeText(signedUrl);
      setLinkCopied(true);
      // Copiar o link autorizado equivale a acionar o acesso final ao PDF.
      // Idempotente no backend: não duplica se download_started_at já estiver preenchido.
      fireDownloadStart(guide.id, attemptId);
      setTimeout(() => setLinkCopied(false), 2500);
    } catch { /* ignore */ }
  }


  const canShareNative = typeof navigator !== "undefined" && !!(navigator as Navigator).share;

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-start md:items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="bg-cream text-ink max-w-lg w-full my-4 md:my-8 border border-gold/40 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between p-5 md:p-6 border-b border-ink/10">
          <div className="pr-4">
            <p className="text-[10px] tracking-[0.3em] uppercase text-gold mb-2">Guia gratuito</p>
            <h2 className="font-serif text-2xl md:text-3xl leading-tight">Libere seu guia gratuito</h2>
            <p className="text-sm text-ink/70 mt-2 leading-relaxed">
              Conclua as etapas abaixo para liberar automaticamente o download.
            </p>
          </div>
          <button onClick={onClose} className="p-2 -mr-2 -mt-1 hover:bg-ink/5 shrink-0" aria-label="Fechar">
            <X size={20} />
          </button>
        </div>

        <div className="p-5 md:p-6 space-y-4">
          {guide.require_instagram && (
            <Step
              index={idxOf(required, "instagram")}
              icon={<Instagram size={16} />}
              title="Siga nosso trabalho no Instagram"
              done={done.instagram}
              actionLabel={done.instagram ? "Instagram aberto" : "Abrir Instagram"}
              onAction={openInstagram}
            />
          )}

          {guide.require_post && (
            <Step
              index={idxOf(required, "post")}
              icon={<ExternalLink size={16} />}
              title="Curta a publicação indicada"
              done={done.post}
              actionLabel={done.post ? "Publicação aberta" : "Abrir publicação"}
              onAction={openPost}
            />
          )}

          {guide.require_share && (
            <Step
              index={idxOf(required, "share")}
              icon={<Share2 size={16} />}
              title="Compartilhe"
              done={done.share}
              actionLabel={done.share ? "Compartilhamento acionado" : "Compartilhar"}
              onAction={doShare}
              extra={
                !canShareNative && (
                  <button
                    onClick={copyLink}
                    className="mt-2 inline-flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase text-ink/60 hover:text-gold transition"
                  >
                    <Copy size={12} /> {copied ? "Link copiado" : "Copiar link"}
                  </button>
                )
              }
            />
          )}

          {showConfirm && (
            <label
              className={`flex items-start gap-3 p-4 border cursor-pointer transition ${
                done.confirm ? "border-gold bg-gold/5" : "border-ink/15 hover:border-ink/30"
              }`}
            >
              <input
                type="checkbox"
                checked={done.confirm}
                onChange={(e) => toggleConfirm(e.target.checked)}
                className="mt-1 accent-gold w-4 h-4"
              />
              <span className="text-sm leading-relaxed">
                <span className="block text-[10px] tracking-[0.3em] uppercase text-ink/50 mb-1">
                  {idxOf(required, "confirm")}. Confirmação
                </span>
                Confirmo que concluí as ações solicitadas acima.
              </span>
            </label>
          )}
        </div>

        <div className="p-5 md:p-6 border-t border-ink/10 bg-ink/[0.02]">
          {error && (
            <div className="mb-3">
              <p className="text-center text-sm text-red-600">{error}</p>
              {allDone && (
                <button
                  onClick={download}
                  className="mt-3 w-full inline-flex items-center justify-center gap-2 border border-ink text-ink px-6 py-3 text-[11px] tracking-[0.28em] uppercase font-semibold hover:bg-ink hover:text-cream transition"
                >
                  <RefreshCw size={14} /> Tentar novamente
                </button>
              )}
            </div>
          )}

          {allDone && !error && (
            <p className="text-center text-sm text-gold font-medium mb-3 tracking-wide">
              ✓ Seu guia está liberado.
            </p>
          )}

          {/* MOBILE: link real tocável após signed URL chegar */}
          {isMobile && signedUrl && !urlExpired && !error && (
            <div className="mb-3">
              <p className="text-center text-sm text-ink mb-3 font-medium">
                Seu arquivo está pronto.
              </p>
              <a
                href={signedUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => fireDownloadStart(guide.id, attemptId)}
                className="w-full inline-flex items-center justify-center gap-2 bg-ink text-cream px-6 py-4 text-xs tracking-[0.28em] uppercase font-semibold hover:bg-gold hover:text-ink transition"
              >
                <FileDown size={14} /> Abrir ou baixar PDF
              </a>
              <button
                onClick={copySignedUrl}
                className="mt-3 w-full inline-flex items-center justify-center gap-2 border border-ink/30 text-ink/80 px-4 py-2 text-[11px] tracking-[0.22em] uppercase hover:border-gold hover:text-gold transition"
              >
                <Copy size={12} /> {linkCopied ? "Link copiado" : "Copiar link temporário"}
              </button>
              {linkCopied && (
                <p className="text-center text-[11px] text-ink/60 mt-2">
                  Link copiado. Ele expira em alguns minutos.
                </p>
              )}
              <p className="text-center text-[11px] text-ink/50 mt-3 leading-relaxed">
                Se o arquivo não abrir, abra esta página no navegador do celular.
              </p>
            </div>
          )}

          {/* MOBILE: URL expirada */}
          {isMobile && signedUrl && urlExpired && !error && (
            <div className="mb-3">
              <p className="text-center text-sm text-ink mb-3">Este link expirou.</p>
              <button
                onClick={download}
                disabled={preparing}
                className="w-full inline-flex items-center justify-center gap-2 bg-ink text-cream px-6 py-4 text-xs tracking-[0.28em] uppercase font-semibold hover:bg-gold hover:text-ink transition disabled:opacity-40"
              >
                {preparing ? <><Loader2 size={14} className="animate-spin" /> Preparando...</> : <><RefreshCw size={14} /> Gerar novo link</>}
              </button>
            </div>
          )}

          {/* Botão principal: some no mobile quando já temos link válido pronto */}
          {!(isMobile && signedUrl && !urlExpired) && (
            <button
              onClick={download}
              disabled={!allDone || preparing || !guide.pdf_path || !attemptId}
              className="w-full inline-flex items-center justify-center gap-2 bg-ink text-cream px-6 py-4 text-xs tracking-[0.28em] uppercase font-semibold hover:bg-gold hover:text-ink transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {preparing ? (
                <><Loader2 size={14} className="animate-spin" /> {isMobile ? "Preparando seu arquivo..." : "Preparando..."}</>
              ) : allDone ? (
                <><Download size={14} /> Baixar PDF</>
              ) : (
                "Conclua as etapas"
              )}
            </button>
          )}

          {!allDone && !error && (
            <p className="text-center text-[11px] text-ink/50 mt-3 leading-relaxed">
              O download será liberado automaticamente após a conclusão das etapas obrigatórias.
            </p>
          )}
        </div>

      </div>
    </div>
  );
}

function idxOf(list: StepKey[], k: StepKey) {
  return list.indexOf(k) + 1;
}

function Step({
  index, icon, title, done, actionLabel, onAction, extra,
}: {
  index: number;
  icon: React.ReactNode;
  title: string;
  done: boolean;
  actionLabel: string;
  onAction: () => void;
  extra?: React.ReactNode;
}) {
  return (
    <div className={`p-4 border transition ${done ? "border-gold bg-gold/5" : "border-ink/15"}`}>
      <div className="flex items-start gap-3">
        <span className={`shrink-0 w-6 h-6 rounded-full border flex items-center justify-center text-[11px] ${
          done ? "border-gold bg-gold text-ink" : "border-ink/30 text-ink/60"
        }`}>
          {done ? <Check size={12} /> : index}
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium leading-tight">{title}</p>
          <button
            onClick={onAction}
            className={`mt-3 inline-flex items-center gap-2 px-4 py-2 text-[11px] tracking-[0.22em] uppercase border transition ${
              done
                ? "border-gold text-gold"
                : "border-ink text-ink hover:bg-ink hover:text-cream"
            }`}
          >
            {icon} {actionLabel}
          </button>
          {extra}
        </div>
      </div>
    </div>
  );
}
