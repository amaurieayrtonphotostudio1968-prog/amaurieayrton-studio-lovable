import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Camera, Compass, Sparkles, Users, MapPin, Phone, Mail, ArrowRight, Instagram, FileText } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { getCoverUrl, type Guide } from "@/lib/guides";
import { supabase } from "@/integrations/supabase/client";
import { getPublicMediaUrl, type MediaItem } from "@/lib/media";
import { fetchPortfolioItems, PORTFOLIO_QUERY_KEY } from "@/lib/portfolio-gallery";
import { useActiveGalleryCategories } from "@/lib/gallery-categories";


import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { WhatsAppFloat } from "@/components/site/WhatsAppFloat";
import { Lightbox } from "@/components/site/Lightbox";
import { BrandMonogram } from "@/components/site/BrandMonogram";
import { LocationLogo } from "@/components/site/LocationLogo";
import { TestimonialsSection } from "@/components/site/TestimonialsSection";
import { FeaturedProjectsSection } from "@/components/site/FeaturedProjectsSection";
import { JustifiedRowsGallery } from "@/components/site/JustifiedRowsGallery";


import hero from "@/assets/hero-photographer.jpg";
import amauriPortrait from "@/assets/amauri-portrait.jpg";
import studioInterior from "@/assets/studio-interior.jpg";
import studioRental from "@/assets/studio-rental.jpg";
import catGestante from "@/assets/cat-gestante.jpg";
import catModa from "@/assets/cat-moda.jpg";
import catCosplay from "@/assets/cat-cosplay.jpg";
import catRetratos from "@/assets/cat-retratos.jpg";
import catMarcas from "@/assets/cat-marcas.jpg";

export const Route = createFileRoute("/")({
  component: Index,
});

const WHATSAPP_AMAURI = "https://wa.me/5521996725993";
const WHATSAPP_AYRTON = "https://wa.me/5521968381432";
const EMAIL_AMAURI = "amaurimanso@gmail.com";
const waLink = (msg: string) => `${WHATSAPP_AMAURI}?text=${encodeURIComponent(msg)}`;
const WA_MSG = {
  agendar: "Olá, gostaria de agendar um ensaio no Amauri & Ayrton Photo Studio.",
  gestante: "Olá, gostaria de informações sobre ensaio gestante no Amauri & Ayrton Photo Studio.",
  familia: "Olá, gostaria de saber valores e disponibilidade para um ensaio família.",
  infantil: "Olá, gostaria de informações sobre ensaio infantil.",
  feminino: "Olá, gostaria de informações sobre ensaio feminino.",
  sensual: "Olá, gostaria de conversar sobre um ensaio sensual artístico e personalizado.",
  moda: "Olá, gostaria de informações sobre ensaio de moda/editorial.",
  retratos: "Olá, gostaria de informações sobre um ensaio de retratos profissionais.",
  marcas: "Olá, gostaria de informações sobre produção de imagens para marca.",
  aluguel: "Olá, gostaria de consultar disponibilidade para aluguel do estúdio.",
};
const AGENDAR = waLink(WA_MSG.agendar);
const ALUGUEL = waLink(WA_MSG.aluguel);

// ensaioGroups é montado dentro do componente para resolver URLs administráveis por source_key.

// Fallback estático removido: o Portfólio público agora consome exclusivamente
// media_items (fonte única de dados compartilhada com /admin/curadoria).


// Filtros da galeria pública são derivados dinamicamente das categorias
// cadastradas em /admin/categorias (ativas e com pelo menos uma foto
// publicada). "Todos" é sempre a primeira opção.


function Index() {
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [portfolioFilter, setPortfolioFilter] = useState<string>("all");
  const [dbItems, setDbItems] = useState<MediaItem[]>([]);
  const [dbUrlById, setDbUrlById] = useState<Record<string, string>>({});
  const [dbLoaded, setDbLoaded] = useState(false);

  // Fetch all active media items (used only for source_key asset overrides
  // like hero, retratos, etc.). The portfolio gallery below uses its own
  // dedicated query so ordering matches /admin/curadoria exactly.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase.from("media_items").select("*").eq("is_active", true).order("position").order("id");
      if (cancelled) return;
      const items = (data ?? []) as MediaItem[];
      const entries = await Promise.all(
        items.map(async (m) => [m.id, (await getPublicMediaUrl(m)) ?? ""] as const),
      );
      if (cancelled) return;
      setDbItems(items);
      setDbUrlById(Object.fromEntries(entries));
      setDbLoaded(true);
    })();
    return () => { cancelled = true; };
  }, []);

  // Fonte única do Portfólio: mesma query usada em /admin/curadoria.
  // Ordem definida pelo admin (media_items.position) é preservada 1:1.
  const { data: portfolioItems = [] } = useQuery({
    queryKey: PORTFOLIO_QUERY_KEY,
    queryFn: fetchPortfolioItems,
    staleTime: 0,
  });
  const [portfolioUrlById, setPortfolioUrlById] = useState<Record<string, string>>({});
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const entries = await Promise.all(
        portfolioItems.map(async (m) => [m.id, (await getPublicMediaUrl(m)) ?? ""] as const),
      );
      if (cancelled) return;
      setPortfolioUrlById(Object.fromEntries(entries));
    })();
    return () => { cancelled = true; };
  }, [portfolioItems]);


  // URL protegida por source_key (fotos migradas do código para a biblioteca).
  const dbBySourceKey = useMemo(() => {
    const map: Record<string, string> = {};
    for (const it of dbItems) {
      if (it.source_key && dbUrlById[it.id]) map[it.source_key] = dbUrlById[it.id];
    }
    return map;
  }, [dbItems, dbUrlById]);

  const pick = (key: string, fallback: string) => dbBySourceKey[key] ?? fallback;

  // Slots institucionais: banco é a fonte definitiva. Enquanto o fetch
  // assíncrono não conclui, exibe placeholder neutro (evita flash do
  // fallback local). Só usa fallback local se o registro realmente não
  // existir no banco após o carregamento — nunca compartilhado entre slots.
  const INSTITUTIONAL_PLACEHOLDER =
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 3'><rect width='4' height='3' fill='%230a0a0a'/></svg>";
  const pickInstitutional = (key: string, fallback: string) => {
    const fromDb = dbBySourceKey[key];
    if (fromDb) return fromDb;
    if (!dbLoaded) return INSTITUTIONAL_PLACEHOLDER;
    return fallback;
  };

  const heroSrc = pick("static:hero-photographer", hero);
  const amauriSrc = pick("static:amauri-portrait", amauriPortrait);
  const studioInteriorSrc = pickInstitutional("static:studio-interior", studioInterior);
  const studioStructureSrc = pickInstitutional("static:studio-structure", INSTITUTIONAL_PLACEHOLDER);
  const studioRentalSrc = pickInstitutional("static:studio-rental", studioRental);
  const catGestanteSrc = pick("static:cat-gestante", catGestante);
  const catModaSrc = pick("static:cat-moda", catModa);
  const catCosplaySrc = pick("static:cat-cosplay", catCosplay);
  const catRetratosSrc = pick("static:cat-retratos", catRetratos);
  const catMarcasSrc = pick("static:cat-marcas", catMarcas);


type Universe = {
  key: string;
  eyebrow: string;
  title: string;
  desc: string;
  cover: string;
  coverFit?: "cover" | "contain";
  coverAspect?: string;
  coverPosition?: string;
  imageCols?: number;
  textCols?: number;
  secondary?: string;
  secondaryFit?: "cover" | "contain";
  secondaryAspect?: string;
  cats: string[];
  cta: string;
  filter: string;
  waMsg: string;
};

  // Universos editoriais. Cada CTA leva ao portfólio filtrado; o botão
  // secundário abre WhatsApp com mensagem contextual do universo.
  const universos: Universe[] = [
    {
      key: "retratos-presenca",
      eyebrow: "Universo 01",
      title: "Retratos e Presença",
      desc: "Para quem deseja transmitir presença, confiança, personalidade e autenticidade — na vida pessoal, profissional ou na construção de uma marca.",
      cover: catRetratosSrc,
      coverFit: "cover" as const,
      coverPosition: "center 50%",
      cats: ["Retratos", "Corporativo", "Marca pessoal", "Feminino"],
      cta: "Ver retratos",
      filter: "retratos",
      waMsg: WA_MSG.retratos,
    },
    {
      key: "memorias",
      eyebrow: "Universo 02",
      title: "Memórias e Fases da Vida",
      desc: "Para registrar vínculos, transformações e fases importantes da vida com cuidado, direção e uma linguagem visual construída para cada história.",
      cover: catGestanteSrc,
      coverFit: "contain" as const,
      coverAspect: "aspect-[3/4]",
      cats: ["Gestante", "Família", "Infantil"],
      cta: "Ver ensaios gestante",
      filter: "gestante",
      waMsg: WA_MSG.gestante,
    },
    {
      key: "criatividade",
      eyebrow: "Universo 03",
      title: "Moda, Arte e Criatividade",
      desc: "Para ideias que pedem conceito, atitude, personagem, estética e liberdade criativa. Ensaios construídos em colaboração, com atenção especial à luz e à linguagem visual.",
      cover: catModaSrc,
      coverFit: "contain",
      coverAspect: "aspect-[1600/1325]",
      imageCols: 8,
      textCols: 4,
      cats: ["Moda", "Editorial", "Artístico", "Sensual"],
      cta: "Ver ensaios de moda",
      filter: "moda",
      waMsg: WA_MSG.moda,
    },
    {
      key: "marcas",
      eyebrow: "Universo 04",
      title: "Marcas e Produção",
      desc: "Para profissionais e marcas que precisam de imagens coerentes, bem produzidas e alinhadas à forma como desejam se apresentar ao público.",
      cover: catMarcasSrc,
      coverFit: "contain" as const,
      coverAspect: "aspect-[1600/1066]",
      cats: ["Marcas", "Conteúdo", "Redes sociais"],
      cta: "Ver produções para marcas",
      filter: "marcas",
      waMsg: WA_MSG.marcas,
    },
  ];

  // Portfólio público — fonte única: media_items via fetchPortfolioItems.
  // A ordem é ditada 1:1 pela Curadoria (position ASC, id como tiebreaker).
  // Nenhum reagrupamento por categoria, data ou nome de arquivo é aplicado.
  // "Sensual" é excluído da galeria pública — acesso via /portfolio/sensual (restrito a usuários cadastrados).
  const allPortfolio = portfolioItems
    .filter((m) => portfolioUrlById[m.id] && m.category !== "sensual")
    .map((m) => ({
      src: portfolioUrlById[m.id],
      cat: m.category,
      label: m.alt_text || m.title,
      sourceKey: m.source_key,
      rowBreak: m.row_break,
    }));

  // Filtros dinâmicos: categorias ativas com pelo menos uma foto publicada.
  // "Todos" é sempre a primeira opção. Ordem definida em /admin/categorias.
  const { data: activeCategories = [] } = useActiveGalleryCategories();
  const categoriesWithPhotos = useMemo(() => {
    const inUse = new Set(allPortfolio.map((p) => p.cat));
    return activeCategories.filter((c) => inUse.has(c.slug));
  }, [activeCategories, allPortfolio]);
  const filters = useMemo(
    () => [{ key: "all", label: "Todos" }, ...categoriesWithPhotos.map((c) => ({ key: c.slug, label: c.name }))],
    [categoriesWithPhotos],
  );
  // Se a categoria selecionada some da lista dinâmica, volta para "Todos".
  useEffect(() => {
    if (portfolioFilter !== "all" && !filters.some((f) => f.key === portfolioFilter)) {
      setPortfolioFilter("all");
    }
  }, [filters, portfolioFilter]);


  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <WhatsAppFloat />

      {/* HERO */}
      <section id="inicio" className="relative min-h-screen flex items-center pt-24 pb-16 overflow-hidden">
        <div className="absolute inset-0">
          <img src={heroSrc} alt="Amauri Manso fotografando" className="w-full h-full object-cover" width={1600} height={1920} />
          <div className="absolute inset-0 bg-gradient-to-r from-ink/95 via-ink/70 to-ink/30" />
        </div>
        <div className="container-x relative z-10 grid md:grid-cols-2 gap-8 items-center">
          <div className="text-cream max-w-xl">
            <p className="eyebrow mb-6 text-gold/80">Retrato · Moda · Gestante · Projetos Criativos</p>
            <h1 className="font-serif text-[clamp(40px,11vw,54px)] md:text-6xl leading-[1.05] text-cream">
              O fotógrafo que vai revelar a sua <em className="text-gold not-italic">melhor versão</em>.
            </h1>
            <p className="mt-6 text-cream/85 text-[clamp(16px,4vw,18px)] md:text-[19px] leading-[1.55] max-w-md">
              Retratos pessoais, profissionais e criativos com direção completa, iluminação cuidadosamente
              construída e uma experiência pensada para você se sentir confiante diante da câmera.
            </p>
            <p className="mt-5 flex items-center gap-2 text-cream/60 text-[11px] tracking-[0.25em] uppercase">
              <MapPin size={14} className="text-gold shrink-0" />
              Estúdio próprio no Méier · Rio de Janeiro
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3 sm:gap-4">
              <a href={AGENDAR} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 bg-gold text-ink px-7 py-4 text-xs tracking-[0.25em] uppercase font-semibold hover:bg-cream transition w-full sm:w-auto">
                AGENDAR MEU ENSAIO <ArrowRight size={14} />
              </a>
              <a href="#portfolio" className="inline-flex items-center justify-center gap-2 border border-cream/40 text-cream/90 px-7 py-4 text-xs tracking-[0.25em] uppercase hover:bg-cream hover:text-ink transition w-full sm:w-auto">
                Ver portfólio
              </a>
            </div>
          </div>
        </div>
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 text-cream/40 text-[10px] tracking-[0.4em] uppercase">
          Scroll
        </div>
      </section>

      <BrandMonogram />

      {/* SOBRE */}
      <section id="sobre" className="pt-4 md:pt-8 pb-24 md:pb-32">
        <div className="container-x grid md:grid-cols-2 gap-16 items-center">
          <div className="relative">
            <img src={amauriSrc} alt="Amauri Manso" className="w-full aspect-square object-cover" loading="lazy" width={1200} height={1200} />
            <div className="absolute -bottom-6 -right-6 hidden md:block border border-gold p-6 bg-background">
              <p className="font-serif text-2xl md:text-3xl text-foreground leading-none">Desde 2018</p>
              <p className="text-[10px] tracking-[0.25em] uppercase text-muted-foreground mt-2">Construindo experiência de estúdio</p>
            </div>
          </div>
          <div>
            <p className="eyebrow mb-4">Sobre o fotógrafo</p>
            <h2 className="font-serif text-4xl md:text-5xl leading-tight">
              Quem está por trás <br /><em className="text-gold not-italic">das lentes</em>
            </h2>
            <span className="gold-rule mt-6 mb-8" />
            <div className="space-y-5 text-foreground/80 leading-relaxed">
              <p className="text-lg text-foreground">
                <strong>Amauri Manso</strong> é o fotógrafo à frente do
                Amauri &amp; Ayrton Photo Studio — direção, estudo constante da luz e
                atenção à individualidade de cada pessoa diante da câmera.
              </p>
              <p>
                Formação em contínuo aprofundamento — estudos, workshops e congressos com nomes como
                <em> Márcia Costa, Leandro Duarte, Alex Curty, Augusto Ribeiro e Rodolfo Santos</em>.
                Uma abordagem que combina técnica, sensibilidade e direção durante todo o ensaio.
              </p>
              <p className="text-sm text-muted-foreground border-l-2 border-gold/60 pl-4">
                O nome <span className="text-gold">Amauri e Ayrton Photo Studio</span> representa uma história
                construída através da fotografia, da dedicação e da paixão por registrar momentos únicos.
                Ayrton continua fazendo parte dessa trajetória, participando de trabalhos especiais e
                projetos pontuais, trazendo seu olhar criativo e sua identidade fotográfica através do
                perfil <span className="text-foreground">@ayrtondphotos</span>.
              </p>
            </div>
            <a href="#historia" className="mt-10 inline-flex items-center gap-2 border-b border-gold pb-1 text-xs tracking-[0.25em] uppercase text-foreground hover:text-gold transition">
              Conheça o estúdio <ArrowRight size={14} />
            </a>
          </div>
        </div>
      </section>

      {/* HISTÓRIA / ESTÚDIO */}
      <section id="historia" className="py-24 md:py-32 bg-secondary/50">
        <div className="container-x">
          <div className="max-w-3xl">
            <p className="eyebrow mb-4">O espaço</p>
            <h2 className="font-serif text-4xl md:text-5xl leading-tight">
              Um espaço criado para fotografar com <em className="text-gold not-italic">conforto, estrutura e criatividade</em>
            </h2>
            <span className="gold-rule mt-6 mb-8" />
            <div className="space-y-5 text-foreground/80 leading-relaxed">
              <p>
                O primeiro estúdio foi montado em 2018, em um espaço alugado. Com o crescimento do trabalho
                e da visão profissional, o projeto evoluiu.
              </p>
              <p>
                Hoje, o Amauri e Ayrton Photo Studio está em um espaço próprio, localizado no coração do Méier,
                preparado para receber clientes, famílias, marcas, artistas e fotógrafos que buscam um ambiente
                profissional para suas produções.
              </p>
              <p>
                A parceria entre Amauri e Ayrton segue presente na essência da marca. Ayrton participa de trabalhos
                especiais e projetos pontuais, contribuindo com sua experiência, criatividade e olhar fotográfico.
                Uma história de tradição e continuidade, construída com respeito à raiz familiar do estúdio.
              </p>
            </div>
          </div>

          <figure className="mt-16 group animate-fade-in">
            <div className="rounded-md shadow-[0_30px_80px_-30px_rgba(0,0,0,0.45)] bg-ink/5">
              <img
                src={studioInteriorSrc}
                alt="Sala de estar do estúdio com poltrona Chesterfield e galeria de retratos"
                className="block w-full h-auto object-contain transition-transform duration-[1200ms] ease-out group-hover:scale-[1.01]"
                loading="lazy"
              />
            </div>
            <figcaption className="mt-4 text-[10px] tracking-[0.3em] uppercase text-muted-foreground">
              Sala autoral — pensada para receber e criar
            </figcaption>
          </figure>

          <div className="mt-12 md:mt-16 grid md:grid-cols-12 gap-8 md:gap-12 items-center animate-fade-in">
            <div className="md:col-span-5 group rounded-md shadow-[0_20px_60px_-25px_rgba(0,0,0,0.4)]">
              <img
                src={studioStructureSrc}
                alt="Estrutura técnica do estúdio fotográfico com iluminação profissional"
                className="w-full h-auto object-contain transition-transform duration-[1200ms] ease-out group-hover:scale-[1.03]"
                loading="lazy"
              />
            </div>
            <div className="md:col-span-7">
              <p className="eyebrow mb-4">Estrutura técnica</p>
              <h3 className="font-serif text-2xl md:text-3xl leading-tight">
                Equipamentos profissionais, <em className="text-gold not-italic">luz sob medida</em>
              </h3>
              <span className="gold-rule mt-5 mb-6" />
              <p className="text-foreground/80 leading-relaxed">
                Iluminação contínua e flash, softbox, refletores e fundos intercambiáveis. Um set
                preparado para cada tipo de ensaio — do retrato editorial ao lookbook de marca —
                com precisão técnica e liberdade criativa.
              </p>
            </div>
          </div>

          <div className="mt-16 grid md:grid-cols-4 gap-6">
            {[
              { icon: Sparkles, title: "Conforto", desc: "Ambiente pensado para você se sentir à vontade." },
              { icon: Camera, title: "Estrutura", desc: "Iluminação, cenários e equipamentos profissionais." },
              { icon: Compass, title: "Direção", desc: "Você não precisa saber posar — nós te guiamos." },
              { icon: Users, title: "Criatividade", desc: "Cada ensaio é planejado de forma personalizada." },
            ].map((f) => (
              <div key={f.title} className="bg-background border border-border p-8">
                <f.icon size={24} className="text-gold" />
                <h3 className="font-serif text-xl mt-4">{f.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ENSAIOS */}
      <section id="ensaios" className="py-24 md:py-32">
        <div className="container-x">
          <div className="max-w-3xl mb-16">
            <p className="eyebrow mb-4">Ensaios</p>
            <h2 className="font-serif text-4xl md:text-5xl leading-tight">
              Um estúdio versátil, <em className="text-gold not-italic">quatro universos de ensaio</em>
            </h2>
            <span className="gold-rule mt-6 mb-8" />
            <p className="text-foreground/80 leading-relaxed">
              O Amauri &amp; Ayrton Photo Studio é preparado para praticamente todos os tipos de ensaio realizados
              em estúdio. A especialização está no modo de fotografar — direção, luz, presença e cuidado — e não
              em um único nicho.
            </p>
          </div>

          <div className="space-y-16 md:space-y-24">
            {universos.map((u, idx) => {
              const reverse = idx % 2 === 1;
              const imageColClass = u.imageCols === 8 ? "md:col-span-8" : "md:col-span-7";
              const textColClass = u.textCols === 4 ? "md:col-span-4" : "md:col-span-5";
              return (
                <article
                  key={u.key}
                  className="grid md:grid-cols-12 gap-8 md:gap-12 items-center"
                >
                  <div className={`${imageColClass} ${reverse ? "md:order-2" : ""}`}>
                    <div className="relative">
                      <div className={`relative overflow-hidden ${u.coverAspect ?? "aspect-[4/3] md:aspect-[5/4]"} bg-secondary`}>
                        <img
                          src={u.cover}
                          alt={u.title}
                          loading="lazy"
                          style={u.coverPosition ? { objectPosition: u.coverPosition } : undefined}
                          className={`w-full h-full ${u.coverFit === "contain" ? "object-contain" : "object-cover"}`}
                        />
                      </div>
                      {u.secondary && (
                        <div className={`hidden md:block absolute -bottom-8 -right-8 w-40 lg:w-52 ${u.secondaryAspect ?? "aspect-[3/4]"} overflow-hidden border-4 border-background shadow-xl bg-secondary`}>
                          <img src={u.secondary} alt="" loading="lazy" className={`w-full h-full ${u.secondaryFit === "contain" ? "object-contain" : "object-cover"}`} />
                        </div>
                      )}
                    </div>
                  </div>
                  <div className={`${textColClass} ${reverse ? "md:order-1" : ""}`}>
                    <p className="eyebrow mb-3">{u.eyebrow}</p>
                    <h3 className="font-serif text-3xl md:text-4xl leading-tight">
                      {u.title}
                    </h3>
                    <span className="gold-rule mt-5 mb-6" />
                    <p className="text-foreground/80 leading-relaxed">{u.desc}</p>
                    <ul className="mt-6 flex flex-wrap gap-x-4 gap-y-1 text-[11px] tracking-[0.22em] uppercase text-muted-foreground">
                      {u.cats.map((c, i) => (
                        <li key={`${u.key}-${i}`} className="flex items-center gap-2">
                          {i > 0 && <span className="text-gold/60">·</span>}
                          {c}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
                      <a
                        href="#portfolio"
                        onClick={() => setPortfolioFilter(u.filter)}
                        className="inline-flex items-center gap-2 text-xs tracking-[0.25em] uppercase text-foreground hover:text-gold border-b border-gold pb-1 transition"
                      >
                        {u.cta} <ArrowRight size={14} />
                      </a>
                      <a
                        href={waLink(u.waMsg)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-xs tracking-[0.25em] uppercase text-muted-foreground hover:text-gold transition"
                      >
                        Falar no WhatsApp <ArrowRight size={14} />
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Ensaio Sensual — vertente artística e autoral do estúdio */}
          <article className="mt-20 md:mt-24 border-t border-border pt-12 md:pt-16 max-w-3xl">
            <p className="eyebrow mb-3 text-gold">Vertente autoral</p>
            <h3 className="font-serif text-3xl md:text-4xl leading-tight">
              Ensaio <em className="text-gold not-italic">Sensual</em>
            </h3>
            <span className="gold-rule mt-5 mb-6" />
            <p className="text-foreground/80 leading-relaxed">
              Um olhar sensível sobre a beleza, a personalidade e a confiança. Ensaios sensuais construídos
              com direção, cuidado e respeito, valorizando cada história de forma única.
            </p>
            <ul className="mt-6 flex flex-wrap gap-x-4 gap-y-1 text-[11px] tracking-[0.22em] uppercase text-muted-foreground">
              {["Autoestima", "Confiança", "Expressão pessoal", "Direção fotográfica"].map((c, i) => (
                <li key={c} className="flex items-center gap-2">
                  {i > 0 && <span className="text-gold/60">·</span>}
                  {c}
                </li>
              ))}
            </ul>
            <a
              href={waLink(WA_MSG.sensual)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 inline-flex items-center gap-2 text-xs tracking-[0.25em] uppercase text-foreground hover:text-gold border-b border-gold pb-1 transition"
            >
              Conversar sobre um ensaio sensual <ArrowRight size={14} />
            </a>
          </article>

          {/* Separador para o público de aluguel — outro público, outro contexto. */}
          <div className="mt-20 md:mt-24 border-t border-border pt-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <p className="text-xs tracking-[0.25em] uppercase text-muted-foreground">
              Para outro público — fotógrafos e produtoras
            </p>
            <a
              href="#aluguel"
              className="inline-flex items-center gap-2 text-xs tracking-[0.25em] uppercase text-foreground hover:text-gold transition"
            >
              Aluguel do estúdio <ArrowRight size={14} />
            </a>
          </div>
        </div>
      </section>

      {/* DIREÇÃO — Você não precisa saber posar */}
      <section id="direcao" className="py-24 md:py-32 bg-secondary/40">
        <div className="container-x max-w-5xl">
          <p className="eyebrow mb-6 text-gold">Direção faz parte do ensaio</p>
          <h2 className="font-serif text-4xl md:text-5xl lg:text-6xl leading-[1.05]">
            Você não precisa <em className="text-gold not-italic">saber posar</em>.
          </h2>
          <span className="gold-rule mt-6 mb-10" />
          <div className="grid md:grid-cols-2 gap-10 md:gap-16">
            <p className="text-foreground/80 leading-[1.7] text-lg">
              Muita gente chega ao estúdio dizendo que não sabe o que fazer com as mãos,
              como ficar diante da câmera ou qual expressão funciona melhor. E tudo bem.
            </p>
            <p className="text-foreground/80 leading-[1.7]">
              Durante o ensaio, você recebe direção de postura, expressão e movimento.
              A luz, o enquadramento e o ritmo da sessão são construídos para que você
              se sinta seguro diante da câmera — sem precisar interpretar um personagem
              que não é você.
            </p>
          </div>

          {/* Microjornada 01 → 05 */}
          <ol className="mt-16 md:mt-20 grid gap-10 md:gap-6 md:grid-cols-5 md:border-t md:border-gold/30 md:pt-10">
            {[
              { n: "01", t: "Conversamos", d: "Entendemos o objetivo das fotos, seu estilo e o que você deseja comunicar." },
              { n: "02", t: "Planejamos", d: "Alinhamos referências, roupas, proposta visual e atmosfera do ensaio." },
              { n: "03", t: "Dirigimos", d: "Você recebe orientação de postura, expressão, mãos e movimento durante a sessão." },
              { n: "04", t: "Fotografamos", d: "A luz e o enquadramento são construídos de acordo com a proposta e com cada pessoa." },
              { n: "05", t: "Você escolhe", d: "As imagens seguem o processo de seleção e entrega conforme o ensaio contratado." },
            ].map((s) => (
              <li key={s.n} className="md:pr-4">
                <p className="font-serif text-3xl md:text-4xl text-gold">{s.n}</p>
                <h3 className="font-serif text-xl mt-3">{s.t}</h3>
                <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{s.d}</p>
              </li>
            ))}
          </ol>

          <div className="mt-16">
            <a
              href={AGENDAR}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-gold text-ink px-8 py-4 text-xs tracking-[0.25em] uppercase font-semibold hover:bg-foreground hover:text-background transition"
            >
              Quero planejar meu ensaio <ArrowRight size={14} />
            </a>
          </div>
        </div>
      </section>

      {/* PORTFOLIO */}
      <section id="portfolio" className="py-24 md:py-32 bg-ink text-cream">
        <div className="container-x">
          <div className="max-w-3xl mb-12">
            <p className="eyebrow mb-4">Portfólio</p>
            <h2 className="font-serif text-4xl md:text-5xl leading-tight text-cream">
              Trabalhos que traduzem <em className="text-gold not-italic">presença e verdade</em>
            </h2>
            <span className="gold-rule mt-6 mb-8" />
            <p className="text-cream/75 leading-[1.65]">
              Uma seleção de imagens de diferentes ensaios. Filtre por categoria e clique para ampliar.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 md:gap-3 mb-10">
            {filters.map((f) => {
              const active = portfolioFilter === f.key;
              return (
                <button
                  key={f.key}
                  onClick={() => setPortfolioFilter(f.key)}
                  className={`px-4 py-2 text-[11px] tracking-[0.22em] uppercase border transition ${
                    active
                      ? "bg-gold text-ink border-gold"
                      : "border-cream/25 text-cream/75 hover:border-gold hover:text-gold"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          {(() => {
            const filtered = portfolioFilter === "all"
              ? allPortfolio
              : allPortfolio.filter((p) => p.cat === portfolioFilter);
            const sources = filtered.map((p) => p.src);
            return (
              <>
                <JustifiedRowsGallery
                  items={filtered.map((p) => ({ src: p.src, label: p.label, rowBreak: p.rowBreak }))}
                  onOpen={(i: number) => setLightbox(i)}

                />
                {filtered.length === 0 && (
                  <p className="text-cream/60 text-center py-16">Em breve novos trabalhos nesta categoria.</p>
                )}
                {lightbox !== null && sources[lightbox] && (
                  <Lightbox
                    images={sources}
                    index={lightbox}
                    onClose={() => setLightbox(null)}
                    onPrev={() => setLightbox((i) => (i! - 1 + sources.length) % sources.length)}
                    onNext={() => setLightbox((i) => (i! + 1) % sources.length)}
                  />
                )}
              </>
            );
          })()}


          <Link
            to="/portfolio/sensual"
            className="mt-14 md:mt-20 group block border border-cream/15 hover:border-gold/60 transition-colors bg-ink/40 px-6 py-8 md:px-10 md:py-10"
          >
            <div className="flex flex-col md:flex-row md:items-center gap-6 md:gap-10">
              <div className="flex-1">
                <p className="text-[11px] tracking-[0.28em] uppercase text-gold/80 mb-3">Acesso restrito</p>
                <h3 className="font-serif text-2xl md:text-3xl text-cream mb-3">Ensaio Sensual</h3>
                <p className="text-cream/70 leading-[1.65] max-w-2xl">
                  Uma seleção exclusiva de ensaios sensuais sofisticados e elegantes. Visualização disponível apenas para clientes cadastrados.
                </p>
              </div>
              <div className="inline-flex items-center gap-2 text-[11px] tracking-[0.25em] uppercase text-cream group-hover:text-gold transition-colors whitespace-nowrap">
                Entrar para ver <ArrowRight size={14} />
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* PROJETOS EM DESTAQUE — oculta quando não houver projetos publicados+destacados */}
      <FeaturedProjectsSection />

      {/* DEPOIMENTOS — oculta automaticamente quando não houver aprovados em destaque */}
      <TestimonialsSection />

      {/* GUIAS — teaser */}
      <GuiasTeaserSection />

      {/* ALUGUEL */}
      <section id="aluguel" className="py-24 md:py-32">
        <div className="container-x grid lg:grid-cols-2 gap-16 items-center">
          <img src={studioRentalSrc} alt="Aluguel do estúdio" loading="lazy" className="w-full h-auto object-contain mx-auto" />
          <div>
            <p className="eyebrow mb-4">Para fotógrafos</p>
            <h2 className="font-serif text-4xl md:text-5xl leading-tight">
              Também alugamos o espaço para <em className="text-gold not-italic">fotógrafos</em>
            </h2>
            <span className="gold-rule mt-6 mb-8" />
            <div className="space-y-4 text-foreground/80 leading-relaxed">
              <p>
                Além dos ensaios próprios, o estúdio também está disponível para fotógrafos que ainda não possuem
                espaço físico ou que desejam realizar trabalhos específicos em um ambiente estruturado.
              </p>
              <p>
                Se você é fotógrafo e precisa de um local adequado para atender seus clientes, produzir editoriais,
                ensaios profissionais ou conteúdos criativos, o Amauri e Ayrton Photo Studio pode ser o espaço ideal
                para o seu próximo trabalho.
              </p>
            </div>
            <ul className="mt-8 grid sm:grid-cols-2 gap-3 text-sm">
              {["Iluminação profissional", "Fundos e cenários", "Ambiente climatizado", "Localização acessível"].map((b) => (
                <li key={b} className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-gold rounded-full" />
                  {b}
                </li>
              ))}
            </ul>
            <a href={ALUGUEL} target="_blank" rel="noopener noreferrer" className="mt-10 inline-flex items-center gap-2 bg-foreground text-background px-8 py-4 text-xs tracking-[0.25em] uppercase hover:bg-gold hover:text-ink transition">
              Consultar disponibilidade <ArrowRight size={14} />
            </a>
          </div>
        </div>
      </section>

      {/* DIFERENCIAIS */}
      <section className="py-24 md:py-32 bg-secondary/50">
        <div className="container-x">
          <div className="max-w-3xl mb-16">
            <p className="eyebrow mb-4">Diferenciais</p>
            <h2 className="font-serif text-4xl md:text-5xl leading-tight">
              Por que escolher o <em className="text-gold not-italic">Amauri e Ayrton</em>?
            </h2>
            <span className="gold-rule mt-6" />
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-x-12 gap-y-10">
            {[
              { n: "01", t: "Planejamento antes da sessão", d: "Objetivo, referências, roupas e proposta visual podem ser alinhados antes do ensaio para que a sessão tenha um norte desde o início." },
              { n: "02", t: "Iluminação construída para cada proposta", d: "A luz é pensada de acordo com a pessoa, o objetivo das imagens e a atmosfera que queremos construir." },
              { n: "03", t: "Estúdio próprio no Méier", d: "Um espaço preparado para diferentes tipos de ensaio, com mais controle, privacidade e liberdade de criação." },
              { n: "04", t: "Cada ensaio parte de uma proposta", d: "Não trabalhamos com uma única fórmula visual. A sessão é adaptada ao objetivo, ao perfil e ao tipo de imagem que você deseja construir." },
              { n: "05", t: "Do retrato à produção criativa", d: "Retratos, gestantes, moda, projetos criativos, marcas e outros formatos convivem no mesmo estúdio sem perder identidade e cuidado." },
              { n: "06", t: "Experiência para pessoas reais", d: "O ensaio é conduzido com atenção ao ritmo, à individualidade e ao nível de conforto de cada pessoa diante da câmera." },
            ].map((d) => (
              <div key={d.n}>
                <p className="font-serif text-gold text-3xl">{d.n}</p>
                <h3 className="font-serif text-xl mt-3">{d.t}</h3>
                <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{d.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CHAMADA EMOCIONAL */}
      <section className="relative py-32 md:py-40 overflow-hidden">
        <div className="absolute inset-0">
          <img src={catGestanteSrc} alt="" className="w-full h-full object-cover" loading="lazy" />
          <div className="absolute inset-0 bg-ink/80" />
        </div>
        <div className="relative container-x text-center max-w-3xl mx-auto text-cream">
          <p className="eyebrow mb-6">Um convite</p>
          <h2 className="font-serif text-3xl md:text-5xl leading-[1.2]">
            Você não precisa esperar o momento perfeito para fazer um ensaio.
            <em className="text-gold not-italic block mt-4">O momento perfeito pode ser justamente agora.</em>
          </h2>
          <p className="mt-8 text-cream/80 leading-relaxed">
            Seja para registrar sua família, sua gestação, sua marca, sua carreira ou sua arte,
            o Amauri e Ayrton Photo Studio está pronto para transformar sua ideia em imagem.
          </p>
          <a href={AGENDAR} target="_blank" rel="noopener noreferrer" className="mt-10 inline-flex items-center gap-2 bg-gold text-ink px-8 py-4 text-xs tracking-[0.25em] uppercase hover:bg-cream transition">
            Quero planejar meu ensaio <ArrowRight size={14} />
          </a>
        </div>
      </section>

      {/* LOCALIZAÇÃO */}
      <section id="localizacao" className="py-24 md:py-32">
        <div className="container-x grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <p className="eyebrow mb-4">Onde estamos</p>
            <h2 className="font-serif text-4xl md:text-5xl leading-tight">
              Estamos no coração do <em className="text-gold not-italic">Méier</em>
            </h2>
            <span className="gold-rule mt-6 mb-8" />
            <p className="text-foreground/80 leading-relaxed">
              Um espaço pensado para receber você com conforto, profissionalismo e atenção em cada detalhe.
            </p>
            <div className="mt-8 flex flex-col md:flex-row items-center md:items-center gap-8 md:gap-10">
              <LocationLogo />
              <div className="text-sm text-center md:text-left">
                <p className="flex items-start gap-3">
                  <MapPin size={18} className="text-gold mt-0.5 shrink-0" />
                  <span>
                    <strong className="block font-serif text-lg mb-1">Amauri e Ayrton Photo Studio</strong>
                    Rua Silva Rabelo, 21 — Sala 303<br />
                    Méier — Rio de Janeiro/RJ
                  </span>
                </p>
              </div>
            </div>
          </div>
          <div className="w-full aspect-[4/3] border border-border overflow-hidden">
            <iframe
              title="Localização do estúdio"
              src="https://www.google.com/maps?q=Rua+Silva+Rabelo+21+Meier+Rio+de+Janeiro&output=embed"
              className="w-full h-full"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </section>

      {/* CONTATO */}
      <section id="contato" className="py-24 md:py-32 bg-secondary/50">
        <div className="container-x grid lg:grid-cols-2 gap-16">
          <div>
            <p className="eyebrow mb-4">Contato</p>
            <h2 className="font-serif text-4xl md:text-5xl leading-tight">
              Fale conosco e <em className="text-gold not-italic">planeje seu ensaio</em>
            </h2>
            <span className="gold-rule mt-6 mb-10" />

            <div className="space-y-6">
              <div className="bg-background border border-border p-6">
                <p className="font-serif text-xl">Amauri Manso</p>
                <p className="text-sm text-muted-foreground mt-1">WhatsApp: (21) 99672-5993</p>
                <a href={`mailto:${EMAIL_AMAURI}`} className="text-sm text-muted-foreground mt-1 inline-flex items-center gap-2 hover:text-gold transition">
                  <Mail size={14} /> {EMAIL_AMAURI}
                </a>
                <a href={WHATSAPP_AMAURI} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 bg-foreground text-background px-6 py-3 text-xs tracking-[0.2em] uppercase hover:bg-gold hover:text-ink transition">
                  <Phone size={14} /> Chamar no WhatsApp
                </a>
              </div>

              <div className="bg-background border border-border p-6">
                <p className="font-serif text-xl">Ayrton Durães</p>
                <p className="text-sm text-muted-foreground mt-1">WhatsApp: (21) 96838-1432</p>
                <a href={WHATSAPP_AYRTON} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 bg-foreground text-background px-6 py-3 text-xs tracking-[0.2em] uppercase hover:bg-gold hover:text-ink transition">
                  <Phone size={14} /> Chamar no WhatsApp
                </a>
              </div>

              <div className="bg-background border border-border p-6">
                <p className="eyebrow mb-5">Acompanhe nosso trabalho</p>
                <div className="space-y-4">
                  <a
                    href="https://www.instagram.com/amauri.manso/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center gap-3 hover:text-gold transition"
                  >
                    <span className="inline-flex items-center justify-center w-10 h-10 border border-border group-hover:border-gold transition">
                      <Instagram size={18} className="text-gold" />
                    </span>
                    <span>
                      <span className="block text-sm font-medium">Amauri Manso</span>
                      <span className="text-xs text-muted-foreground">@amauri.manso</span>
                    </span>
                  </a>
                  <a
                    href="https://www.instagram.com/amaurieayrton.photostudio/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center gap-3 hover:text-gold transition"
                  >
                    <span className="inline-flex items-center justify-center w-10 h-10 border border-border group-hover:border-gold transition">
                      <Instagram size={18} className="text-gold" />
                    </span>
                    <span>
                      <span className="block text-sm font-medium">Amauri e Ayrton Photo Studio</span>
                      <span className="text-xs text-muted-foreground">@amaurieayrton.photostudio</span>
                    </span>
                  </a>
                  <a
                    href="https://www.instagram.com/ayrtondphotos/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center gap-3 hover:text-gold transition"
                  >
                    <span className="inline-flex items-center justify-center w-10 h-10 border border-border group-hover:border-gold transition">
                      <Instagram size={18} className="text-gold" />
                    </span>
                    <span>
                      <span className="block text-sm font-medium">Ayrton D. Photos</span>
                      <span className="text-xs text-muted-foreground">@ayrtondphotos</span>
                    </span>
                  </a>
                </div>
              </div>
            </div>
          </div>

          <ContactForm />
        </div>
      </section>

      <Footer />
    </div>
  );
}

function ContactForm() {
  const [sent, setSent] = useState(false);
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const msg = `Olá! Meu nome é ${data.get("nome")}.
WhatsApp: ${data.get("whatsapp")}
Tipo de ensaio: ${data.get("tipo")}
Data desejada: ${data.get("data")}
Mensagem: ${data.get("mensagem")}`;
    window.open(`https://wa.me/5521996725993?text=${encodeURIComponent(msg)}`, "_blank");
    setSent(true);
  }

  return (
    <form onSubmit={onSubmit} className="bg-background border border-border p-8 space-y-5">
      <div>
        <label className="block text-xs tracking-[0.2em] uppercase text-muted-foreground mb-2">Nome</label>
        <input name="nome" required className="w-full border-b border-border bg-transparent py-2 focus:border-gold outline-none" />
      </div>
      <div>
        <label className="block text-xs tracking-[0.2em] uppercase text-muted-foreground mb-2">WhatsApp</label>
        <input name="whatsapp" required className="w-full border-b border-border bg-transparent py-2 focus:border-gold outline-none" />
      </div>
      <div>
        <label className="block text-xs tracking-[0.2em] uppercase text-muted-foreground mb-2">Tipo de ensaio</label>
        <select name="tipo" required className="w-full border-b border-border bg-transparent py-2 focus:border-gold outline-none">
          <option value="">Selecione</option>
          <option>Gestante</option>
          <option>Família</option>
          <option>Infantil</option>
          <option>Moda</option>
          <option>Cosplay</option>
          <option>Bandas e Artistas</option>
          <option>Corporativo</option>
          <option>Retratos Profissionais</option>
          <option>Marcas e Redes Sociais</option>
          <option>Aluguel do estúdio</option>
        </select>
      </div>
      <div>
        <label className="block text-xs tracking-[0.2em] uppercase text-muted-foreground mb-2">Data desejada</label>
        <input name="data" type="date" className="w-full border-b border-border bg-transparent py-2 focus:border-gold outline-none" />
      </div>
      <div>
        <label className="block text-xs tracking-[0.2em] uppercase text-muted-foreground mb-2">Mensagem</label>
        <textarea name="mensagem" rows={4} className="w-full border-b border-border bg-transparent py-2 focus:border-gold outline-none resize-none" />
      </div>
      <button type="submit" className="w-full bg-gold text-ink px-6 py-4 text-xs tracking-[0.25em] uppercase hover:bg-foreground hover:text-background transition inline-flex items-center justify-center gap-2">
        <Mail size={14} /> Enviar mensagem
      </button>
      {sent && <p className="text-sm text-gold text-center">Abrindo WhatsApp para enviar sua mensagem…</p>}
    </form>
  );
}

function GuiasTeaserSection() {
  const { data: guides = [] } = useQuery({
    queryKey: ["guides", "home-teaser"],
    queryFn: async () => {
      const { data } = await supabase
        .from("guides")
        .select("*")
        .eq("active", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false })
        .limit(3);
      return (data ?? []) as Guide[];
    },
  });

  const [covers, setCovers] = useState<Record<string, string>>({});
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const entries = await Promise.all(
        guides.map(async (g) => [g.id, (await getCoverUrl(g.cover_path)) ?? ""] as const),
      );
      if (!cancelled) setCovers(Object.fromEntries(entries));
    })();
    return () => { cancelled = true; };
  }, [guides]);

  // Preenche até 3 slots com placeholders quando ainda não há guias reais publicados.
  const slots: (Guide | null)[] = [...guides];
  while (slots.length < 3) slots.push(null);

  return (
    <section id="guias" className="py-24 md:py-32 bg-background">
      <div className="container-x">
        <div className="max-w-3xl mb-14">
          <p className="eyebrow mb-4">Conteúdos</p>
          <h2 className="font-serif text-4xl md:text-5xl leading-tight">
            Guias para seu <em className="text-gold not-italic">ensaio fotográfico</em>
          </h2>
          <span className="gold-rule mt-6 mb-8" />
          <p className="text-foreground/80 leading-[1.75] text-lg">
            Materiais preparados pelo estúdio para ajudar você a chegar mais preparado no dia do ensaio —
            escolha de looks, cuidados prévios, direção de poses e o que esperar da experiência.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          {slots.map((g, i) => {
            if (!g) {
              return (
                <article key={`placeholder-${i}`} className="border border-foreground/10 bg-background/60 flex flex-col">
                  <div className="aspect-[4/5] bg-secondary flex items-center justify-center text-foreground/25">
                    <FileText size={40} />
                  </div>
                  <div className="p-6 flex flex-col flex-1">
                    <p className="eyebrow mb-2 text-foreground/50">Em breve</p>
                    <h3 className="font-serif text-xl leading-snug mb-3 text-foreground/70">Novo guia em preparação</h3>
                    <p className="text-sm text-muted-foreground leading-[1.65] mb-6">
                      Estamos preparando novos conteúdos para esta seção. Volte em breve.
                    </p>
                    <span className="mt-auto inline-flex items-center justify-center gap-2 border border-foreground/15 text-foreground/40 px-5 py-3 text-xs tracking-[0.25em] uppercase font-semibold cursor-not-allowed">
                      Em breve
                    </span>
                  </div>
                </article>
              );
            }
            const cover = covers[g.id];
            return (
              <article key={g.id} className="group border border-foreground/10 bg-background flex flex-col">
                <div className="relative aspect-[4/5] bg-secondary overflow-hidden">
                  {cover ? (
                    <img src={cover} alt={g.title} loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-foreground/30">
                      <FileText size={40} />
                    </div>
                  )}
                </div>
                <div className="p-6 flex flex-col flex-1">
                  <p className="eyebrow mb-2">Guia</p>
                  <h3 className="font-serif text-xl leading-snug mb-3">{g.title}</h3>
                  {g.short_description && (
                    <p className="text-sm text-muted-foreground leading-[1.65] mb-6 line-clamp-3">{g.short_description}</p>
                  )}
                  <Link
                    to="/guias"
                    className="mt-auto inline-flex items-center justify-center gap-2 bg-ink text-cream px-5 py-3 text-xs tracking-[0.25em] uppercase font-semibold hover:bg-gold hover:text-ink transition"
                  >
                    Ler guia <ArrowRight size={14} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-14 flex justify-center">
          <Link
            to="/guias"
            className="inline-flex items-center gap-3 bg-gold text-ink px-8 py-4 text-xs tracking-[0.28em] uppercase font-semibold hover:bg-cream transition"
          >
            Ver todos os guias <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </section>
  );
}
