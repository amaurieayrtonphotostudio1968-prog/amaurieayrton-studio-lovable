import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  Camera,
  Lightbulb,
  Users,
  Building2,
  ArrowRight,
  ChevronDown,
  MapPin,
  Aperture,
  Palette,
  Ruler,
  Wallet,
  Sparkles,
} from "lucide-react";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { WhatsAppFloat } from "@/components/site/WhatsAppFloat";

import heroImg from "@/assets/aluguel/hero.jpg";
import ambiente1 from "@/assets/aluguel/ambiente-1.jpg";
import ambiente2 from "@/assets/aluguel/ambiente-2.jpg";
import ambiente3 from "@/assets/aluguel/ambiente-3.jpg";
import ambiente4 from "@/assets/aluguel/ambiente-4.jpg";
import beneficio1 from "@/assets/aluguel/beneficio-1.jpg";
import beneficio2 from "@/assets/aluguel/beneficio-2.jpg";
import beneficio3 from "@/assets/aluguel/beneficio-3.jpg";
import beneficio4 from "@/assets/aluguel/beneficio-4.jpg";
import perfil1 from "@/assets/aluguel/perfil-1.jpg";
import perfil2 from "@/assets/aluguel/perfil-2.jpg";
import perfil3 from "@/assets/aluguel/perfil-3.jpg";
import perfil4 from "@/assets/aluguel/perfil-4.jpg";
import possibilidade1 from "@/assets/aluguel/possibilidade-1.jpg";
import possibilidade2 from "@/assets/aluguel/possibilidade-2.jpg";
import possibilidade3 from "@/assets/aluguel/possibilidade-3.jpg";
import possibilidade4 from "@/assets/aluguel/possibilidade-4.jpg";
import impactoImg from "@/assets/aluguel/impacto.jpg";
import ctaImg from "@/assets/aluguel/cta.jpg";

export const Route = createFileRoute("/aluguel-estudio")({
  component: AluguelEstudioPage,
  head: () => ({
    meta: [
      { title: "Alugue Nosso Estúdio — Amauri & Ayrton Photo Studio" },
      {
        name: "description",
        content:
          "Aluguel de estúdio fotográfico no Méier, Rio de Janeiro. Estrutura completa para fotógrafos, criadores de conteúdo e marcas.",
      },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

const WHATSAPP = "https://wa.me/5521996725993";
const waLink = (msg: string) =>
  `${WHATSAPP}?text=${encodeURIComponent(msg)}`;
const CTA_CONSULTA = waLink(
  "Olá, gostaria de consultar disponibilidade para aluguel do estúdio.",
);
const CTA_WHATSAPP = waLink(
  "Olá, gostaria de falar sobre o aluguel do estúdio.",
);

/* --- Reveal on scroll (respeita prefers-reduced-motion) --- */
function Reveal({
  children,
  delay = 0,
  as: Tag = "div",
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  as?: React.ElementType;
  className?: string;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            setVisible(true);
            io.disconnect();
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -60px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag
      ref={ref as never}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
        visible
          ? "opacity-100 translate-y-0"
          : "opacity-0 translate-y-6 motion-reduce:opacity-100 motion-reduce:translate-y-0"
      } ${className}`}
    >
      {children}
    </Tag>
  );
}

/* --- Frame visual premium para imagens conceituais --- */
function ConceptImage({
  src,
  alt,
  aspect = "aspect-[4/3]",
  priority = false,
}: {
  src: string;
  alt: string;
  aspect?: string;
  priority?: boolean;
}) {
  return (
    <div
      className={`relative w-full ${aspect} overflow-hidden bg-ink border border-gold/20 group transition-[border-color,box-shadow] duration-500 hover:border-gold/50 hover:shadow-[0_20px_60px_-30px_rgba(200,164,92,0.35)]`}
    >
      <img
        src={src}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        draggable={false}
        className="absolute inset-0 w-full h-full object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/0 to-ink/10 pointer-events-none" />
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none bg-gradient-to-t from-ink/50 to-transparent" />
      <div className="absolute bottom-3 left-3 text-[9px] tracking-[0.28em] uppercase text-cream/40">
        conceito
      </div>
    </div>
  );
}

function SectionTag({ children }: { children: React.ReactNode }) {
  return (
    <div className="inline-flex items-center gap-2 border border-gold/40 text-gold px-3 py-1 text-[10px] tracking-[0.32em] uppercase mb-6">
      <Sparkles size={12} /> {children}
    </div>
  );
}

function AluguelEstudioPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const beneficios = [
    { icon: Aperture, img: beneficio1, title: "Estrutura profissional pronta", desc: "Tochas, softboxes e modificadores de luz montados para você chegar e fotografar." },
    { icon: Lightbulb, img: beneficio2, title: "Iluminação pensada para resultado", desc: "Set de luz ajustado para retrato, moda, produto e conteúdo digital." },
    { icon: Wallet, img: beneficio3, title: "Produza sem investir em equipamento próprio", desc: "Use uma estrutura de estúdio sem comprar tochas, fundos ou acessórios." },
    { icon: Palette, img: beneficio4, title: "Ambiente preparado para diferentes estilos", desc: "Espaço versátil para ensaios, campanhas e produções de diversos segmentos." },
  ];

  const paraQuem = [
    { icon: Camera, img: perfil1, title: "Fotógrafo profissional", desc: "Locação por hora ou diária para ensaios autorais, comerciais e campanhas." },
    { icon: Lightbulb, img: perfil2, title: "Fotógrafo iniciante", desc: "Ambiente controlado para praticar iluminação, direção e composição." },
    { icon: Users, img: perfil3, title: "Criador de conteúdo", desc: "Cenários prontos para reels, ensaios pessoais, branding e redes sociais." },
    { icon: Building2, img: perfil4, title: "Marcas e empresas", desc: "Produções de catálogo, campanhas e conteúdo institucional com padrão profissional." },
  ];

  const possibilidades = [
    { icon: Aperture, img: possibilidade1, title: "Retrato profissional", desc: "Ensaios autorais, perfis, books e produções com direção de luz precisa." },
    { icon: Palette, img: possibilidade2, title: "Moda editorial", desc: "Lookbooks, editoriais de moda e campanhas com conceito visual definido." },
    { icon: Ruler, img: possibilidade3, title: "Produto", desc: "Fotografia técnica com fundo controlado, detalhamento e acabamento comercial." },
    { icon: Camera, img: possibilidade4, title: "Conteúdo digital", desc: "Reels, vídeos, entrevistas, podcasts e material para redes sociais." },
  ];

  const passos = [
    { n: "01", title: "Escolha sua data", desc: "Envie a data e o horário que você pretende usar o estúdio." },
    { n: "02", title: "Consulte disponibilidade", desc: "Retornamos via WhatsApp com as opções disponíveis para o período." },
    { n: "03", title: "Receba confirmação", desc: "Confirmamos valor, condições e enviamos as orientações do espaço." },
    { n: "04", title: "Prepare sua produção", desc: "Organize sua equipe, equipamentos, conceito e referências visuais." },
    { n: "05", title: "Venha fotografar", desc: "Chegue no horário reservado e produza com estrutura pronta." },
  ];

  const faq = [
    {
      q: "Como funciona o aluguel do estúdio?",
      a: "Você escolhe a data, consulta disponibilidade pelo WhatsApp e recebe a confirmação com valor e condições. No dia reservado, o espaço estará pronto para sua produção.",
    },
    {
      q: "Quais equipamentos estão inclusos na locação?",
      a: "A estrutura já inclui tochas, softboxes, modificadores de luz e fundos preparados. Equipamentos específicos podem ser combinados durante a consulta.",
    },
    {
      q: "Posso levar minha equipe e cliente?",
      a: "Sim, o espaço acomoda equipe de produção, cliente e apoio. Combinamos previamente o número de pessoas para garantir conforto e organização.",
    },
    {
      q: "Existe tempo mínimo de locação?",
      a: "Sim, o tempo mínimo e as condições variam conforme o tipo de produção. Envie sua demanda e retornamos com o formato ideal.",
    },
    {
      q: "Onde fica o estúdio?",
      a: "No Méier, Rio de Janeiro. O endereço completo é enviado após a confirmação da reserva.",
    },
  ];

  const btnPrimary =
    "group relative inline-flex items-center gap-2 bg-gold text-ink px-7 py-3.5 text-xs tracking-[0.28em] uppercase overflow-hidden transition-all duration-500 hover:shadow-[0_18px_50px_-18px_rgba(200,164,92,0.6)] hover:-translate-y-0.5 motion-reduce:hover:translate-y-0";
  const btnPrimaryShine =
    "before:content-[''] before:absolute before:inset-0 before:-translate-x-full hover:before:translate-x-full before:transition-transform before:duration-[900ms] before:ease-out before:bg-gradient-to-r before:from-transparent before:via-cream/40 before:to-transparent motion-reduce:before:hidden";
  const btnGhost =
    "group inline-flex items-center gap-2 border border-gold/60 text-gold px-8 py-4 text-xs tracking-[0.32em] uppercase transition-all duration-500 hover:bg-gold hover:text-ink hover:-translate-y-0.5 hover:shadow-[0_18px_50px_-18px_rgba(200,164,92,0.55)] backdrop-blur-sm motion-reduce:hover:translate-y-0";

  return (
    <div className="min-h-screen bg-ink text-cream flex flex-col">
      <Header />
      <main className="flex-1">
        {/* 1. HERO */}
        <section className="relative pt-32 pb-20 md:pt-44 md:pb-32 px-6 md:px-12 overflow-hidden">
          {/* halo dourado sutil */}
          <div
            aria-hidden
            className="pointer-events-none absolute -top-40 -right-40 h-[520px] w-[520px] rounded-full bg-gold/10 blur-3xl"
          />
          <div className="relative max-w-7xl mx-auto grid md:grid-cols-2 gap-12 md:gap-16 items-center">
            <Reveal>
              <SectionTag>Aluguel de estúdio</SectionTag>
              <h1 className="font-serif text-4xl md:text-6xl lg:text-7xl leading-[1.05] tracking-tight mb-6">
                Traga sua câmera. A <span className="text-gold">estrutura</span> já está pronta.
              </h1>
              <p className="text-cream/70 text-base md:text-lg leading-relaxed mb-10 max-w-xl">
                Tochas profissionais, modificadores de luz, softboxes e fundos
                preparados para retratos, moda, produtos e conteúdo digital —
                você chega, monta sua ideia e fotografa.
              </p>
              <div className="flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-6">
                <a
                  href={CTA_CONSULTA}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${btnPrimary} ${btnPrimaryShine}`}
                >
                  <span className="relative z-10 flex items-center gap-2">
                    Consultar disponibilidade
                    <ArrowRight
                      size={14}
                      className="transition-transform duration-500 group-hover:translate-x-1"
                    />
                  </span>
                </a>
                <span className="text-cream/50 text-[11px] tracking-[0.24em] uppercase">
                  Resposta em até 4 horas úteis
                </span>
              </div>
            </Reveal>
            <Reveal delay={150}>
              <ConceptImage
                src={heroImg}
                alt="Fotógrafo profissional produzindo em estúdio"
                aspect="aspect-[4/5]"
                priority
              />
            </Reveal>
          </div>

          {/* Specs strip — reforço de valor imediato */}
          <Reveal delay={200}>
            <div className="max-w-7xl mx-auto mt-20 md:mt-28 border-y border-cream/10">
              <dl className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-cream/10">
                {[
                  { k: "Localização", v: "Méier — Rio de Janeiro" },
                  { k: "Estrutura", v: "Iluminação e fundos prontos" },
                  { k: "Resposta", v: "Até 4 horas úteis" },
                ].map((s) => (
                  <div key={s.k} className="px-6 py-7 sm:py-9">
                    <dt className="text-[10px] tracking-[0.32em] uppercase text-gold/80 mb-2">{s.k}</dt>
                    <dd className="font-serif text-lg md:text-xl text-cream">{s.v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </Reveal>
        </section>

        {/* 2. APRESENTAÇÃO */}
        <section className="py-20 md:py-32 px-6 md:px-12 border-t border-cream/10">
          <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-12 md:gap-16 items-center">
            <Reveal className="order-2 md:order-1">
              <div className="grid grid-cols-2 gap-4">
                <ConceptImage src={ambiente1} alt="Estúdio amplo e organizado" />
                <ConceptImage src={ambiente2} alt="Fundo branco montado com iluminação" aspect="aspect-[3/4]" />
                <ConceptImage src={ambiente3} alt="Detalhe do set de iluminação profissional" aspect="aspect-[3/4]" />
                <ConceptImage src={ambiente4} alt="Área de preparação e camarim" />
              </div>
            </Reveal>
            <Reveal delay={120} className="order-1 md:order-2">
              <SectionTag>O espaço</SectionTag>
              <h2 className="font-serif text-3xl md:text-5xl leading-[1.1] mb-8">
                Não alugamos apenas um espaço. Oferecemos uma estrutura profissional para fotógrafos criarem imagens de alto nível.
              </h2>
              <p className="text-cream/70 leading-relaxed mb-4">
                O Amauri & Ayrton Photo Studio nasceu para produzir imagens de
                alto nível — e é isso que continuamos fazendo em cada ensaio que
                realizamos aqui dentro.
              </p>
              <p className="text-cream/70 leading-relaxed mb-4">
                Com o tempo, percebemos que a estrutura que construímos para o
                nosso próprio trabalho podia servir a mais gente: fotógrafos que
                precisam de um espaço confiável, criadores que querem elevar o
                padrão do que produzem, marcas que precisam de resultado
                consistente.
              </p>
              <p className="text-cream/60 leading-relaxed">
                Por isso abrimos as portas do estúdio. Não como uma sala vazia
                para alugar, mas como o mesmo ambiente que usamos para os nossos
                próprios projetos — equipado, testado e pronto para qualquer
                produção que exija qualidade de verdade.
              </p>
              <div className="mt-10 inline-flex items-center gap-2 text-gold/80 text-xs tracking-[0.28em] uppercase">
                <MapPin size={14} /> Méier — Rio de Janeiro
              </div>
            </Reveal>
          </div>
        </section>

        {/* 3. BENEFÍCIOS */}
        <section className="py-20 md:py-32 px-6 md:px-12 border-t border-cream/10">
          <div className="max-w-7xl mx-auto">
            <Reveal>
              <div className="text-center max-w-2xl mx-auto mb-16">
                <SectionTag>Benefícios</SectionTag>
                <h2 className="font-serif text-3xl md:text-5xl leading-[1.1]">
                  Estrutura pronta para você focar na produção.
                </h2>
              </div>
            </Reveal>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {beneficios.map(({ icon: Icon, img, title, desc }, i) => (
                <Reveal key={title} delay={i * 90}>
                  <div className="group border border-cream/10 hover:border-gold/40 transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_30px_70px_-40px_rgba(200,164,92,0.45)] h-full flex flex-col motion-reduce:hover:translate-y-0">
                    <ConceptImage src={img} alt={title} aspect="aspect-square" />
                    <div className="p-6">
                      <Icon size={20} className="text-gold mb-3 transition-transform duration-500 group-hover:-rotate-6" />
                      <h3 className="font-serif text-lg mb-2 transition-colors duration-300 group-hover:text-gold">
                        {title}
                      </h3>
                      <p className="text-cream/60 text-sm leading-relaxed">{desc}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* 4. PARA QUEM */}
        <section className="py-20 md:py-32 px-6 md:px-12 border-t border-cream/10">
          <div className="max-w-7xl mx-auto">
            <Reveal>
              <div className="text-center max-w-2xl mx-auto mb-16">
                <SectionTag>Para quem é</SectionTag>
                <h2 className="font-serif text-3xl md:text-5xl leading-[1.1]">
                  Um espaço para diferentes tipos de produção.
                </h2>
              </div>
            </Reveal>
            <Reveal>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-px bg-cream/10 border border-cream/10">
                {paraQuem.map(({ icon: Icon, title, desc }, i) => (
                  <div
                    key={title}
                    className="group relative bg-ink p-8 md:p-10 hover:bg-ink/50 transition-colors duration-500 flex flex-col min-h-[260px] overflow-hidden"
                  >
                    <span
                      aria-hidden
                      className="absolute left-0 top-0 h-[2px] w-0 bg-gold/70 transition-all duration-700 group-hover:w-full"
                    />
                    <div className="flex items-center justify-between mb-10">
                      <span className="font-serif text-gold/70 text-sm tracking-[0.2em]">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <Icon
                        size={22}
                        className="text-gold transition-transform duration-500 group-hover:scale-110"
                        strokeWidth={1.25}
                      />
                    </div>
                    <h3 className="font-serif text-xl md:text-2xl mb-3 group-hover:text-gold transition-colors duration-300">
                      {title}
                    </h3>
                    <p className="text-cream/60 text-sm leading-relaxed">{desc}</p>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* 5. POSSIBILIDADES */}
        <section className="py-20 md:py-32 px-6 md:px-12 border-t border-cream/10">
          <div className="max-w-7xl mx-auto">
            <Reveal>
              <div className="text-center max-w-2xl mx-auto mb-16">
                <SectionTag>Possibilidades</SectionTag>
                <h2 className="font-serif text-3xl md:text-5xl leading-[1.1]">
                  O que você pode produzir por aqui.
                </h2>
              </div>
            </Reveal>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {possibilidades.map(({ img, title, desc }, i) => (
                <Reveal key={title} delay={i * 90}>
                  <div className="group h-full">
                    <ConceptImage src={img} alt={title} aspect="aspect-[3/4]" />
                    <h3 className="font-serif text-lg mt-5 mb-2 group-hover:text-gold transition-colors duration-300">
                      {title}
                    </h3>
                    <p className="text-cream/60 text-sm leading-relaxed">{desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* 6. SEÇÃO DE IMPACTO */}
        <section className="relative border-t border-cream/10 overflow-hidden">
          <div className="absolute inset-0">
            <img
              src={impactoImg}
              alt="Bastidores de uma produção fotográfica"
              loading="lazy"
              className="w-full h-full object-cover scale-105 animate-[kenburns_28s_ease-in-out_infinite_alternate] motion-reduce:animate-none"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-ink/85 via-ink/70 to-ink/95" />
          </div>
          <div className="relative py-28 md:py-48 px-6 md:px-12">
            <Reveal>
              <div className="max-w-5xl mx-auto text-center">
                <SectionTag>Posicionamento</SectionTag>
                <h2 className="font-serif text-4xl md:text-7xl leading-[1.05] tracking-tight mb-8">
                  Você traz a câmera, <span className="text-gold">nós preparamos o ambiente.</span>
                </h2>
                <p className="text-cream/70 text-base md:text-lg max-w-2xl mx-auto leading-relaxed mb-12">
                  Iluminação, fundos, espaço e apoio estruturados para que você
                  chegue e produza com qualidade de estúdio profissional.
                </p>
                <a
                  href={CTA_CONSULTA}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={btnGhost}
                >
                  Consultar disponibilidade
                  <ArrowRight
                    size={14}
                    className="transition-transform duration-500 group-hover:translate-x-1"
                  />
                </a>
              </div>
            </Reveal>
          </div>
        </section>

        {/* 7. COMO FUNCIONA */}
        <section id="como-funciona" className="py-20 md:py-32 px-6 md:px-12 border-t border-cream/10">
          <div className="max-w-7xl mx-auto">
            <Reveal>
              <div className="text-center max-w-2xl mx-auto mb-16">
                <SectionTag>Como funciona</SectionTag>
                <h2 className="font-serif text-3xl md:text-5xl leading-[1.1]">
                  Cinco passos para reservar o estúdio.
                </h2>
              </div>
            </Reveal>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-6">
              {passos.map((p, i) => (
                <Reveal key={p.n} delay={i * 80}>
                  <div className="group relative p-7 border border-cream/10 h-full overflow-hidden transition-all duration-500 hover:border-gold/40 hover:-translate-y-1 motion-reduce:hover:translate-y-0">
                    <span
                      aria-hidden
                      className="absolute left-0 top-0 h-full w-[2px] bg-gold/60 scale-y-0 origin-top transition-transform duration-500 group-hover:scale-y-100"
                    />
                    <div className="text-gold font-serif text-3xl mb-3">{p.n}</div>
                    <h3 className="font-serif text-lg mb-2 group-hover:text-gold transition-colors duration-300">
                      {p.title}
                    </h3>
                    <p className="text-cream/60 text-sm leading-relaxed">{p.desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* 8. FAQ */}
        <section className="py-20 md:py-32 px-6 md:px-12 border-t border-cream/10">
          <div className="max-w-3xl mx-auto">
            <Reveal>
              <div className="text-center mb-16">
                <SectionTag>Perguntas frequentes</SectionTag>
                <h2 className="font-serif text-3xl md:text-5xl leading-[1.1]">
                  Dúvidas comuns sobre o aluguel.
                </h2>
              </div>
            </Reveal>
            <Reveal>
              <div className="divide-y divide-cream/10 border-y border-cream/10">
                {faq.map((item, i) => {
                  const isOpen = openFaq === i;
                  return (
                    <button
                      key={i}
                      onClick={() => setOpenFaq(isOpen ? null : i)}
                      className="w-full text-left py-6 flex items-start gap-4 group"
                      aria-expanded={isOpen}
                    >
                      <span className="flex-1">
                        <span className="block font-serif text-lg group-hover:text-gold transition-colors duration-300">
                          {item.q}
                        </span>
                        <span
                          className={`grid transition-[grid-template-rows,opacity,margin] duration-500 ease-out ${
                            isOpen
                              ? "grid-rows-[1fr] opacity-100 mt-3"
                              : "grid-rows-[0fr] opacity-0 mt-0"
                          }`}
                        >
                          <span className="overflow-hidden">
                            <span className="block text-cream/60 text-sm leading-relaxed">
                              {item.a}
                            </span>
                          </span>
                        </span>
                      </span>
                      <ChevronDown
                        size={20}
                        className={`text-gold shrink-0 mt-1 transition-transform duration-500 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </Reveal>
          </div>
        </section>

        {/* 9. CTA FINAL */}
        <section className="relative border-t border-cream/10 overflow-hidden">
          <div className="absolute inset-0">
            <img
              src={ctaImg}
              alt="Estúdio pronto para receber uma produção"
              loading="lazy"
              className="w-full h-full object-cover scale-105 animate-[kenburns_32s_ease-in-out_infinite_alternate] motion-reduce:animate-none"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-ink/90 via-ink/80 to-ink/95" />
          </div>
          <div className="relative py-24 md:py-40 px-6 md:px-12">
            <Reveal>
              <div className="max-w-4xl mx-auto text-center">
                <SectionTag>Vamos produzir?</SectionTag>
                <h2 className="font-serif text-3xl md:text-6xl leading-[1.05] tracking-tight mb-6">
                  Pronto para levar sua próxima produção para um ambiente profissional?
                </h2>
                <p className="text-cream/70 leading-relaxed mb-12 max-w-2xl mx-auto">
                  Envie sua data preferida e o tipo de produção. Retornamos com
                  disponibilidade, valor e condições.
                </p>
                <div className="flex flex-wrap justify-center gap-4">
                  <a
                    href={CTA_WHATSAPP}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 border border-cream/20 text-cream px-8 py-4 text-xs tracking-[0.32em] uppercase hover:border-gold/60 hover:text-gold transition-all duration-500 bg-ink/40 backdrop-blur-sm hover:-translate-y-0.5 motion-reduce:hover:translate-y-0"
                  >
                    Falar no WhatsApp
                  </a>
                  <a
                    href={CTA_CONSULTA}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${btnPrimary} ${btnPrimaryShine} py-4 px-8 tracking-[0.32em]`}
                  >
                    <span className="relative z-10 flex items-center gap-2">
                      Consultar disponibilidade
                      <ArrowRight
                        size={14}
                        className="transition-transform duration-500 group-hover:translate-x-1"
                      />
                    </span>
                  </a>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      </main>
      <Footer />
      <WhatsAppFloat />
    </div>
  );
}
