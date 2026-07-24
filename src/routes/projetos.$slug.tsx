import { createFileRoute, Link, notFound, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getPublicMediaUrl, type MediaItem } from "@/lib/media";
import { categoryLabel, type PortfolioProject } from "@/lib/portfolio-projects";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { WhatsAppFloat } from "@/components/site/WhatsAppFloat";
import { Lightbox } from "@/components/site/Lightbox";

type LoadedProject = {
  project: PortfolioProject;
  photos: { id: string; url: string; alt: string }[];
  coverUrl: string | null;
};

async function loadProject(slug: string): Promise<LoadedProject> {
  const { data: project, error } = await supabase
    .from("portfolio_projects")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (error) throw error;
  if (!project) throw notFound();

  const { data: itemRows } = await supabase
    .from("portfolio_project_items")
    .select("media_item_id, display_order")
    .eq("project_id", project.id)
    .order("display_order", { ascending: true });

  const ids = (itemRows ?? []).map((r) => r.media_item_id);
  const coverIdCandidate = project.cover_media_item_id;
  const mediaIds = Array.from(new Set([...(coverIdCandidate ? [coverIdCandidate] : []), ...ids]));

  const mediaById = new Map<string, MediaItem>();
  if (mediaIds.length) {
    const { data: media } = await supabase.from("media_items").select("*").in("id", mediaIds);
    for (const m of (media ?? []) as MediaItem[]) mediaById.set(m.id, m);
  }

  const orderedItems = (itemRows ?? [])
    .map((r) => mediaById.get(r.media_item_id))
    .filter((m): m is MediaItem => !!m);

  const photos: { id: string; url: string; alt: string }[] = [];
  for (const m of orderedItems) {
    const url = await getPublicMediaUrl(m);
    if (url) photos.push({ id: m.id, url, alt: m.alt_text || m.title || project.title });
  }

  let coverItem: MediaItem | null = null;
  if (coverIdCandidate) coverItem = mediaById.get(coverIdCandidate) ?? null;
  if (!coverItem && orderedItems.length > 0) coverItem = orderedItems[0];
  const coverUrl = coverItem ? await getPublicMediaUrl(coverItem) : null;

  return { project: project as PortfolioProject, photos, coverUrl };
}

export const Route = createFileRoute("/projetos/$slug")({
  loader: ({ params }) => loadProject(params.slug),
  head: ({ loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Projeto não encontrado — Amauri & Ayrton" }, { name: "robots", content: "noindex" }] };
    }
    const { project, coverUrl } = loaderData;
    const title = `${project.title} — Amauri & Ayrton Photo Studio`;
    const description =
      project.short_description ||
      `Ensaio ${categoryLabel(project.category)} realizado no Amauri & Ayrton Photo Studio.`;
    const meta: { title?: string; name?: string; property?: string; content?: string }[] = [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ];
    if (coverUrl) {
      meta.push({ property: "og:image", content: coverUrl });
      meta.push({ name: "twitter:image", content: coverUrl });
    }
    return { meta };
  },
  component: ProjectPage,
  errorComponent: ProjectError,
  notFoundComponent: ProjectNotFound,
});

function ProjectPage() {
  const { project, photos, coverUrl } = Route.useLoaderData() as LoadedProject;
  const [lightbox, setLightbox] = useState<number | null>(null);
  const urls = photos.map((p) => p.url);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <WhatsAppFloat />

      {coverUrl && (
        <section className="relative w-full h-[70vh] md:h-[85vh] overflow-hidden">
          <img src={coverUrl} alt={project.title} className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-ink/20 via-ink/10 to-ink/70" />
          <div className="absolute bottom-0 left-0 right-0 pb-14 md:pb-20">
            <div className="container-x text-cream">
              <p className="eyebrow mb-4 text-gold">{categoryLabel(project.category)}</p>
              <h1 className="font-serif text-4xl md:text-6xl leading-[1.05] max-w-3xl">
                {project.title}
              </h1>
              {project.short_description && (
                <p className="mt-6 max-w-2xl text-cream/85 leading-relaxed">
                  {project.short_description}
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {!coverUrl && (
        <section className="pt-32 pb-12">
          <div className="container-x">
            <p className="eyebrow mb-4">{categoryLabel(project.category)}</p>
            <h1 className="font-serif text-4xl md:text-6xl leading-tight max-w-3xl">{project.title}</h1>
            {project.short_description && (
              <p className="mt-6 max-w-2xl text-foreground/70 leading-relaxed">{project.short_description}</p>
            )}
          </div>
        </section>
      )}

      <section className="py-16 md:py-24">
        <div className="container-x">
          {photos.length === 0 ? (
            <p className="text-center text-foreground/60">Este projeto ainda não tem fotografias publicadas.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-6 gap-4 md:gap-6">
              {photos.map((p, i) => {
                const pattern = i % 6;
                const span =
                  pattern === 0 || pattern === 3
                    ? "md:col-span-4"
                    : pattern === 1 || pattern === 4
                    ? "md:col-span-2"
                    : "md:col-span-3";
                const aspect =
                  pattern === 0 ? "aspect-[4/3]" : pattern === 3 ? "aspect-[3/4]" : "aspect-[4/5]";
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setLightbox(i)}
                    className={`${span} block group overflow-hidden bg-neutral-100 focus:outline-none focus:ring-2 focus:ring-gold`}
                    aria-label={`Ampliar ${p.alt}`}
                  >
                    <img
                      src={p.url}
                      alt={p.alt}
                      loading="lazy"
                      className={`w-full ${aspect} object-cover transition-transform duration-700 group-hover:scale-[1.02]`}
                    />
                  </button>
                );
              })}
            </div>
          )}

          <div className="mt-16 md:mt-24 flex flex-col sm:flex-row items-center justify-between gap-6 border-t border-foreground/10 pt-10">
            <Link to="/" className="inline-flex items-center gap-2 text-xs tracking-[0.25em] uppercase text-foreground/70 hover:text-gold transition">
              <ArrowLeft size={14} /> Voltar
            </Link>
            <a
              href="https://wa.me/5521996725993?text=Ol%C3%A1%2C+gostaria+de+planejar+um+ensaio."
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-gold text-ink px-8 py-4 text-xs tracking-[0.25em] uppercase hover:bg-cream transition"
            >
              Planejar meu ensaio <ArrowRight size={14} />
            </a>
          </div>
        </div>
      </section>

      {lightbox !== null && urls.length > 0 && (
        <Lightbox
          images={urls}
          index={lightbox}
          onClose={() => setLightbox(null)}
          onPrev={() => setLightbox((i) => (i! - 1 + urls.length) % urls.length)}
          onNext={() => setLightbox((i) => (i! + 1) % urls.length)}
        />
      )}

      <Footer />
    </div>
  );
}

function ProjectNotFound() {
  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <p className="eyebrow mb-4">Projeto não encontrado</p>
        <h1 className="font-serif text-3xl mb-6">Este projeto não está publicado.</h1>
        <Link to="/" className="inline-flex items-center gap-2 text-xs tracking-[0.25em] uppercase text-foreground/70 hover:text-gold">
          <ArrowLeft size={14} /> Voltar para o site
        </Link>
      </div>
    </div>
  );
}

function ProjectError({ error }: { error: Error }) {
  const router = useRouter();
  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center px-4">
      <div className="text-center max-w-md" role="alert">
        <p className="eyebrow mb-4">Erro</p>
        <h1 className="font-serif text-3xl mb-4">Não foi possível carregar o projeto.</h1>
        <p className="text-foreground/60 mb-6 text-sm">{error.message}</p>
        <button
          onClick={() => router.invalidate()}
          className="border border-foreground/30 px-6 py-3 text-xs tracking-[0.25em] uppercase hover:bg-foreground hover:text-background transition"
        >
          Tentar novamente
        </button>
      </div>
    </div>
  );
}
