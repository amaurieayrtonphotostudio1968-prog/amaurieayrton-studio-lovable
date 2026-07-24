import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import { ArrowRight, ChevronLeft, ChevronRight, Lock, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getPublicMediaUrl, type MediaItem } from "@/lib/media";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { WhatsAppFloat } from "@/components/site/WhatsAppFloat";
import { Lightbox } from "@/components/site/Lightbox";

export const Route = createFileRoute("/portfolio/sensual")({
  component: SensualPage,
  head: () => ({
    meta: [
      { title: "Ensaio Sensual — Amauri & Ayrton Photo Studio" },
      { name: "description", content: "Galeria exclusiva de ensaios sensuais sofisticados e elegantes. Acesso restrito a clientes cadastrados." },
      { name: "robots", content: "noindex" },
    ],
  }),
});

type SensualItem = MediaItem & { url: string };

async function fetchSensualItems(): Promise<SensualItem[]> {
  const { data, error } = await supabase
    .from("media_items")
    .select("*")
    .eq("is_active", true)
    .eq("category", "sensual")
    .order("position", { ascending: true })
    .order("id", { ascending: true });
  if (error) throw error;
  const rows = (data ?? []) as MediaItem[];
  const withUrls = await Promise.all(
    rows.map(async (m) => ({ ...m, url: (await getPublicMediaUrl(m)) ?? "" })),
  );
  return withUrls.filter((m) => m.url);
}

function SensualPage() {
  const [session, setSession] = useState<{ ok: boolean } | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession({ ok: !!data.session }));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession({ ok: !!s }));
    return () => sub.subscription.unsubscribe();
  }, []);

  return (
    <div className="min-h-screen bg-ink text-cream flex flex-col">
      <Header />
      <main className="flex-1">
        <section className="pt-32 pb-10 md:pt-40 md:pb-14 px-6 md:px-12">
          <div className="max-w-6xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 border border-gold/40 text-gold px-3 py-1 text-[10px] tracking-[0.28em] uppercase mb-6">
              <ShieldCheck size={12} /> Acesso restrito
            </div>
            <h1 className="font-serif text-4xl md:text-6xl leading-[1.05] mb-6">Ensaio Sensual</h1>
            <p className="text-cream/70 max-w-2xl mx-auto leading-[1.7]">
              Ensaios sensuais sofisticados e elegantes — uma seleção autoral, íntima e reservada.
              Conteúdo disponível somente para clientes cadastrados.
            </p>
          </div>
        </section>

        {session === null ? (
          <div className="py-20 text-center text-cream/50 text-sm">Verificando acesso…</div>
        ) : session.ok ? (
          <SensualCarousel />
        ) : (
          <SensualLockedPreview />
        )}
      </main>
      <Footer />
      <WhatsAppFloat />
    </div>
  );
}

function SensualLockedPreview() {
  return (
    <section className="pb-24 px-6 md:px-12">
      <div className="max-w-6xl mx-auto">
        <div
          className="relative overflow-hidden border border-cream/10 bg-neutral-900"
          onContextMenu={(e) => e.preventDefault()}
        >
          <div className="grid grid-cols-2 md:grid-cols-6 gap-2 blur-2xl select-none pointer-events-none opacity-60">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="aspect-[3/4] bg-gradient-to-br from-neutral-700 via-neutral-800 to-neutral-900" />
            ))}
          </div>
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-ink/60 backdrop-blur-sm p-8 text-center">
            <div className="w-14 h-14 rounded-full border border-gold/40 flex items-center justify-center mb-5">
              <Lock size={20} className="text-gold" />
            </div>
            <h2 className="font-serif text-2xl md:text-3xl mb-3">Conteúdo reservado</h2>
            <p className="text-cream/70 max-w-md mb-8 leading-[1.65]">
              Para preservar a intimidade dos ensaios, a galeria é visível apenas para clientes cadastrados.
              Crie sua conta gratuita — leva menos de um minuto.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                to="/auth"
                search={{ redirect: "/portfolio/sensual" }}
                className="inline-flex items-center gap-2 bg-gold text-ink px-6 py-3 text-xs tracking-[0.25em] uppercase font-semibold hover:opacity-90"
              >
                Criar conta / Entrar <ArrowRight size={14} />
              </Link>
              <Link
                to="/"
                className="inline-flex items-center gap-2 border border-cream/25 text-cream px-6 py-3 text-xs tracking-[0.25em] uppercase hover:border-gold hover:text-gold"
              >
                Voltar ao início
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function SensualCarousel() {
  const { data: items = [], isLoading } = useQuery({ queryKey: ["sensual-portfolio"], queryFn: fetchSensualItems });
  const [selected, setSelected] = useState(0);
  const [lightbox, setLightbox] = useState<number | null>(null);

  const [emblaRef, embla] = useEmblaCarousel(
    { loop: true, align: "center", containScroll: false, dragFree: false },
    [Autoplay({ delay: 8000, stopOnInteraction: false, stopOnMouseEnter: true })],
  );

  useEffect(() => {
    if (!embla) return;
    const onSelect = () => setSelected(embla.selectedScrollSnap());
    embla.on("select", onSelect);
    onSelect();
    return () => {
      embla.off("select", onSelect);
    };
  }, [embla]);

  const scrollPrev = useCallback(() => embla?.scrollPrev(), [embla]);
  const scrollNext = useCallback(() => embla?.scrollNext(), [embla]);
  const scrollTo = useCallback((i: number) => embla?.scrollTo(i), [embla]);

  const sources = useMemo(() => items.map((i) => i.url), [items]);

  if (isLoading) return <div className="py-24 text-center text-cream/50">Carregando galeria…</div>;
  if (items.length === 0) {
    return (
      <div className="py-24 text-center text-cream/60 text-sm">
        Em breve — novos ensaios sendo preparados para esta galeria.
      </div>
    );
  }

  return (
    <section className="pb-24 px-4 md:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-6">
          <h2
            className="text-cream"
            style={{ fontFamily: '"Playfair Display", serif', fontSize: 36, fontWeight: 500, letterSpacing: "-0.01em" }}
          >
            Galeria Sensual
          </h2>
          <p className="text-cream/60 text-sm mt-2 max-w-xl mx-auto">
            Ensaios sensuais sofisticados e elegantes — apenas clientes cadastrados.
          </p>
        </div>
        <div className="relative" style={{ perspective: "1200px" }}>
          <div
            className="PortfolioCarousel relative"
            onContextMenu={(e) => e.preventDefault()}
          >
            <div ref={emblaRef} className="overflow-hidden py-10">
              <div className="flex items-center" style={{ gap: 16 }}>
                {items.map((item, idx) => {
                  const isCenter = idx === selected;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => (isCenter ? setLightbox(idx) : scrollTo(idx))}
                      className={`slide shrink-0 focus:outline-none group rounded-[14px] w-[44vw] md:w-[30vw] lg:w-[15.5vw] max-w-[260px] ${isCenter ? "slide-central" : "slide-side"}`}
                      style={{ flex: "0 0 auto" }}
                      aria-label={isCenter ? `Ampliar ${item.alt_text || item.title}` : `Ir para ${item.alt_text || item.title}`}
                    >
                      <div className="relative aspect-[3/4] overflow-hidden bg-neutral-900 rounded-[14px]">
                        <img
                          src={item.url}
                          alt={item.alt_text || item.title}
                          draggable={false}
                          loading="lazy"
                          onDragStart={(e) => e.preventDefault()}
                          className="w-full h-full object-cover select-none pointer-events-none"
                        />
                        {isCenter && (
                          <div className="absolute inset-0 ring-2 ring-gold/60 rounded-[14px] pointer-events-none shadow-[0_0_24px_rgba(194,161,105,0.25)]" />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-ink/40 via-transparent to-transparent pointer-events-none" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              onClick={scrollPrev}
              aria-label="Anterior"
              className="absolute left-2 md:left-6 top-1/2 -translate-y-1/2 z-10 w-11 h-11 md:w-12 md:h-12 rounded-full bg-ink/70 border border-cream/20 text-cream hover:bg-gold hover:text-ink hover:border-gold transition flex items-center justify-center backdrop-blur"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              onClick={scrollNext}
              aria-label="Próximo"
              className="absolute right-2 md:right-6 top-1/2 -translate-y-1/2 z-10 w-11 h-11 md:w-12 md:h-12 rounded-full bg-ink/70 border border-cream/20 text-cream hover:bg-gold hover:text-ink hover:border-gold transition flex items-center justify-center backdrop-blur"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>

        <div className="flex justify-center gap-2 mt-8">
          {items.map((_, i) => (
            <button
              key={i}
              onClick={() => scrollTo(i)}
              aria-label={`Ir para foto ${i + 1}`}
              className={`h-[3px] transition-all ${i === selected ? "w-8 bg-gold" : "w-4 bg-cream/25 hover:bg-cream/50"}`}
            />
          ))}
        </div>

        <p className="text-center text-cream/40 text-[11px] tracking-[0.22em] uppercase mt-10">
          Imagens protegidas — download e uso não autorizados
        </p>

        {lightbox !== null && sources[lightbox] && (
          <Lightbox
            images={sources}
            index={lightbox}
            onClose={() => setLightbox(null)}
            onPrev={() => setLightbox((i) => (i! - 1 + sources.length) % sources.length)}
            onNext={() => setLightbox((i) => (i! + 1) % sources.length)}
            caption={`Ensaio Sensual — ${lightbox + 1} / ${sources.length}`}
          />
        )}
      </div>
    </section>
  );
}
