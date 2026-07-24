import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { FileText, Download, Star, Lock, X, FileDown, Copy, RefreshCw, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { GUIDE_CATEGORIES, getCoverUrl, trackGuideStat, type Guide } from "@/lib/guides";
import { getGuideDownloadUrl } from "@/lib/guide-download.functions";
import { useIsMobile } from "@/hooks/use-mobile";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { WhatsAppFloat } from "@/components/site/WhatsAppFloat";
import { GuideUnlockModal } from "@/components/site/GuideUnlockModal";


export const Route = createFileRoute("/guias")({
  component: GuiasPage,
  head: () => ({
    meta: [
      { title: "Guias | Amauri & Ayrton Photo Studio" },
      { name: "description", content: "Conteúdos e guias em PDF preparados para ajudar você em ensaios, imagem profissional, produção e preparação fotográfica." },
      { property: "og:title", content: "Guias | Amauri & Ayrton Photo Studio" },
      { property: "og:description", content: "Conteúdos e guias em PDF para ensaios, imagem profissional e preparação fotográfica." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

type DirectDownload = { guide: Guide; url: string; expired: boolean };

function formatBrCount(n: number): string {
  if (n < 1000) return String(n);
  if (n < 10000) {
    const v = n / 1000;
    const rounded = Math.floor(v * 10) / 10;
    return `${rounded.toLocaleString("pt-BR", { minimumFractionDigits: rounded % 1 === 0 ? 0 : 1, maximumFractionDigits: 1 })} mil`;
  }
  return `${Math.floor(n / 1000)} mil+`;
}

function GuiasPage() {
  const isMobile = useIsMobile();
  const [guides, setGuides] = useState<Guide[]>([]);
  const [covers, setCovers] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [unlockGuide, setUnlockGuide] = useState<Guide | null>(null);
  const [viewsTracked, setViewsTracked] = useState(false);
  const [directDownload, setDirectDownload] = useState<DirectDownload | null>(null);
  const [directError, setDirectError] = useState<string | null>(null);
  const [directCopied, setDirectCopied] = useState(false);
  const [publicCounts, setPublicCounts] = useState<Record<string, number>>({});


  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("guides")
        .select("*")
        .eq("active", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });
      const list = (data ?? []) as Guide[];
      setGuides(list);
      const entries = await Promise.all(
        list.map(async (g) => [g.id, (await getCoverUrl(g.cover_path)) ?? ""] as const),
      );
      setCovers(Object.fromEntries(entries));
      setLoading(false);
      // Fetch public social-proof counters (aggregate only, no PII).
      const { data: counts } = await supabase.rpc("public_guide_completion_counts");
      if (counts) {
        const map: Record<string, number> = {};
        for (const r of counts as { guide_id: string; unique_completed_visitors: number }[]) {
          map[r.guide_id] = Number(r.unique_completed_visitors) || 0;
        }
        setPublicCounts(map);
      }
    })();
  }, []);

  useEffect(() => {
    if (!viewsTracked && guides.length > 0) {
      guides.forEach((g) => trackGuideStat(g.id, "view_count"));
      setViewsTracked(true);
    }
  }, [guides, viewsTracked]);

  const filtered = useMemo(() => {
    if (filter === "all") return guides;
    if (filter === "featured") return guides.filter((g) => g.featured);
    return guides.filter((g) => g.category === filter);
  }, [guides, filter]);

  const activeCategories = useMemo(() => {
    const set = new Set(guides.map((g) => g.category));
    return GUIDE_CATEGORIES.filter((c) => set.has(c.key));
  }, [guides]);

  async function requestDirect(g: Guide) {
    setDownloadingId(g.id);
    setDirectError(null);
    try {
      const res = await getGuideDownloadUrl({ data: { guideId: g.id } });
      if (res?.url) {
        if (isMobile) {
          // Mobile: exige segundo toque real do usuário em <a> renderizado.
          setDirectDownload({ guide: g, url: res.url, expired: false });
          setDirectCopied(false);
          setTimeout(() => {
            setDirectDownload((cur) =>
              cur && cur.guide.id === g.id && cur.url === res.url ? { ...cur, expired: true } : cur,
            );
          }, 5 * 60 * 1000);
        } else {
          window.location.href = res.url;
        }
      }
    } catch (e) {
      console.error(e);
      setDirectError("Não foi possível preparar o arquivo.");
      if (isMobile) setDirectDownload({ guide: g, url: "", expired: false });
    } finally {
      setTimeout(() => setDownloadingId(null), 800);
    }
  }

  async function handleClick(g: Guide) {
    if (!g.pdf_path) return;
    if (g.unlock_mode === "social") {
      setUnlockGuide(g);
      return;
    }
    await requestDirect(g);
  }

  async function copyDirectUrl() {
    if (!directDownload || !directDownload.url || directDownload.expired) return;
    try {
      await navigator.clipboard.writeText(directDownload.url);
      setDirectCopied(true);
      setTimeout(() => setDirectCopied(false), 2500);
    } catch { /* ignore */ }
  }



  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <WhatsAppFloat />

      <section className="pt-32 md:pt-40 pb-16 md:pb-24">
        <div className="container-x max-w-4xl">
          <p className="eyebrow mb-4">Conteúdos</p>
          <h1 className="font-serif text-4xl md:text-6xl leading-tight">
            Guias para aproveitar melhor <br className="hidden md:block" />
            <em className="text-gold not-italic">cada experiência.</em>
          </h1>
          <span className="gold-rule mt-6 mb-8" />
          <p className="text-foreground/80 leading-[1.7] max-w-2xl text-lg">
            Conteúdos preparados para ajudar você em ensaios, imagem profissional,
            produção e preparação fotográfica.
          </p>
        </div>
      </section>

      {activeCategories.length > 0 && (
        <div className="container-x pb-8">
          <div className="flex flex-wrap gap-2 md:gap-3">
            <FilterChip active={filter === "all"} onClick={() => setFilter("all")}>Todos</FilterChip>
            {guides.some((g) => g.featured) && (
              <FilterChip active={filter === "featured"} onClick={() => setFilter("featured")}>
                <Star size={12} className="inline mr-1" /> Destaques
              </FilterChip>
            )}
            {activeCategories.map((c) => (
              <FilterChip key={c.key} active={filter === c.key} onClick={() => setFilter(c.key)}>
                {c.label}
              </FilterChip>
            ))}
          </div>
        </div>
      )}

      <section className="pb-32">
        <div className="container-x">
          {loading ? (
            <p className="text-muted-foreground py-16 text-center">Carregando guias...</p>
          ) : filtered.length === 0 ? (
            <div className="py-20 text-center border border-dashed border-foreground/20 max-w-2xl mx-auto">
              <FileText size={32} className="mx-auto text-gold mb-4" />
              <p className="font-serif text-2xl mb-2">Em breve.</p>
              <p className="text-muted-foreground max-w-md mx-auto">
                Novos guias estão sendo preparados. Volte em breve para conferir os conteúdos.
              </p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
              {filtered.map((g) => {
                const cover = covers[g.id];
                const category = GUIDE_CATEGORIES.find((c) => c.key === g.category)?.label ?? g.category;
                return (
                  <article key={g.id} className={`group border border-foreground/10 bg-background flex flex-col ${g.featured ? "ring-1 ring-gold/60" : ""}`}>
                    <div className="relative aspect-[4/5] bg-secondary overflow-hidden">
                      {cover ? (
                        <img src={cover} alt={g.title} loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-foreground/30">
                          <FileText size={48} />
                        </div>
                      )}
                      {g.featured && (
                        <span className="absolute top-3 left-3 bg-gold text-ink px-3 py-1 text-[10px] tracking-[0.2em] uppercase font-semibold">
                          Destaque
                        </span>
                      )}
                      <span className="absolute top-3 right-3 bg-ink/85 text-cream px-2 py-1 text-[10px] tracking-[0.2em] uppercase">
                        PDF{g.page_count ? ` · ${g.page_count} pág.` : ""}
                      </span>
                    </div>
                    <div className="p-6 flex flex-col flex-1">
                      <p className="eyebrow mb-2">{category}</p>
                      <h2 className="font-serif text-2xl leading-snug mb-3">{g.title}</h2>
                      {g.short_description && (
                        <p className="text-sm text-muted-foreground leading-[1.65] mb-4">{g.short_description}</p>
                      )}
                      {g.show_public_counter && publicCounts[g.id] > 0 && (
                        <p className="text-[11px] tracking-[0.18em] uppercase text-foreground/60 mb-5 flex items-center gap-2">
                          <span className="inline-block w-4 h-px bg-gold" aria-hidden="true" />
                          <span>
                            <span className="text-gold font-semibold">{formatBrCount(publicCounts[g.id])}</span>{" "}
                            {publicCounts[g.id] === 1 ? "pessoa já acessou este guia" : "pessoas já acessaram este guia"}
                          </span>
                        </p>
                      )}
                      <button
                        onClick={() => handleClick(g)}
                        disabled={!g.pdf_path || downloadingId === g.id}
                        className="mt-auto inline-flex items-center justify-center gap-2 bg-ink text-cream px-5 py-3 text-xs tracking-[0.25em] uppercase font-semibold hover:bg-gold hover:text-ink transition disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        {g.unlock_mode === "social" ? <Lock size={14} /> : <Download size={14} />}
                        {downloadingId === g.id ? "Preparando..." : "Baixar guia"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <Footer />

      {unlockGuide && (
        <GuideUnlockModal guide={unlockGuide} onClose={() => setUnlockGuide(null)} />
      )}

      {directDownload && (
        <div
          className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => { setDirectDownload(null); setDirectError(null); }}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-cream text-ink max-w-md w-full border border-gold/40 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between p-5 border-b border-ink/10">
              <div className="pr-4">
                <p className="text-[10px] tracking-[0.3em] uppercase text-gold mb-2">Download</p>
                <h3 className="font-serif text-xl leading-tight">{directDownload.guide.title}</h3>
              </div>
              <button
                onClick={() => { setDirectDownload(null); setDirectError(null); }}
                className="p-2 -mr-2 -mt-1 hover:bg-ink/5 shrink-0"
                aria-label="Fechar"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-5 bg-ink/[0.02]">
              {directError ? (
                <>
                  <p className="text-center text-sm text-red-600 mb-3">{directError}</p>
                  <button
                    onClick={() => requestDirect(directDownload.guide)}
                    disabled={downloadingId === directDownload.guide.id}
                    className="w-full inline-flex items-center justify-center gap-2 bg-ink text-cream px-6 py-4 text-xs tracking-[0.28em] uppercase font-semibold hover:bg-gold hover:text-ink transition disabled:opacity-40"
                  >
                    {downloadingId === directDownload.guide.id
                      ? <><Loader2 size={14} className="animate-spin" /> Preparando...</>
                      : <><RefreshCw size={14} /> Tentar novamente</>}
                  </button>
                </>
              ) : directDownload.expired ? (
                <>
                  <p className="text-center text-sm text-ink mb-3">Este link expirou.</p>
                  <button
                    onClick={() => requestDirect(directDownload.guide)}
                    disabled={downloadingId === directDownload.guide.id}
                    className="w-full inline-flex items-center justify-center gap-2 bg-ink text-cream px-6 py-4 text-xs tracking-[0.28em] uppercase font-semibold hover:bg-gold hover:text-ink transition disabled:opacity-40"
                  >
                    {downloadingId === directDownload.guide.id
                      ? <><Loader2 size={14} className="animate-spin" /> Preparando...</>
                      : <><RefreshCw size={14} /> Gerar novo link</>}
                  </button>
                </>
              ) : (
                <>
                  <p className="text-center text-sm text-ink mb-3 font-medium">Seu arquivo está pronto.</p>
                  <a
                    href={directDownload.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 bg-ink text-cream px-6 py-4 text-xs tracking-[0.28em] uppercase font-semibold hover:bg-gold hover:text-ink transition"
                  >
                    <FileDown size={14} /> Abrir ou baixar PDF
                  </a>
                  <button
                    onClick={copyDirectUrl}
                    className="mt-3 w-full inline-flex items-center justify-center gap-2 border border-ink/30 text-ink/80 px-4 py-2 text-[11px] tracking-[0.22em] uppercase hover:border-gold hover:text-gold transition"
                  >
                    <Copy size={12} /> {directCopied ? "Link copiado" : "Copiar link temporário"}
                  </button>
                  {directCopied && (
                    <p className="text-center text-[11px] text-ink/60 mt-2">
                      Link copiado. Ele expira em alguns minutos.
                    </p>
                  )}
                  <p className="text-center text-[11px] text-ink/50 mt-3 leading-relaxed">
                    Se o arquivo não abrir, abra esta página no navegador do celular.
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 text-[11px] tracking-[0.22em] uppercase border transition ${
        active ? "bg-gold text-ink border-gold" : "border-foreground/20 text-foreground/70 hover:border-gold hover:text-gold"
      }`}
    >
      {children}
    </button>
  );
}
