import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getPublicMediaUrl, type MediaItem } from "@/lib/media";
import { categoryLabel, type PortfolioProject } from "@/lib/portfolio-projects";

type Card = {
  project: PortfolioProject;
  coverUrl: string | null;
  photoCount: number;
};

export function FeaturedProjectsSection() {
  const [cards, setCards] = useState<Card[] | null>(null);

  useEffect(() => {
    (async () => {
      const { data: projects, error } = await supabase
        .from("portfolio_projects")
        .select("*")
        .eq("status", "published")
        .eq("featured", true)
        .order("display_order", { ascending: true })
        .order("published_at", { ascending: false })
        .limit(3);
      if (error || !projects || projects.length === 0) {
        setCards([]);
        return;
      }
      const ids = projects.map((p) => p.id);
      const { data: items } = await supabase
        .from("portfolio_project_items")
        .select("project_id, media_item_id, display_order")
        .in("project_id", ids)
        .order("display_order", { ascending: true });

      const mediaIds = Array.from(
        new Set([
          ...projects.map((p) => p.cover_media_item_id).filter(Boolean) as string[],
          ...(items ?? []).map((i) => i.media_item_id),
        ]),
      );
      const mediaById = new Map<string, MediaItem>();
      if (mediaIds.length) {
        const { data: media } = await supabase
          .from("media_items")
          .select("*")
          .in("id", mediaIds);
        for (const m of (media ?? []) as MediaItem[]) mediaById.set(m.id, m);
      }

      const built = await Promise.all(
        (projects as PortfolioProject[]).map(async (project) => {
          const projItems = (items ?? []).filter((i) => i.project_id === project.id);
          const coverId =
            project.cover_media_item_id ?? projItems[0]?.media_item_id ?? null;
          const coverItem = coverId ? mediaById.get(coverId) ?? null : null;
          const coverUrl = coverItem ? await getPublicMediaUrl(coverItem) : null;
          return { project, coverUrl, photoCount: projItems.length };
        }),
      );
      setCards(built.filter((c) => c.coverUrl));
    })();
  }, []);

  if (!cards || cards.length === 0) return null;

  return (
    <section id="projetos" className="py-24 md:py-32 bg-background">
      <div className="container-x">
        <div className="max-w-2xl mb-14 md:mb-20">
          <p className="eyebrow mb-4">Projetos em destaque</p>
          <h2 className="font-serif text-4xl md:text-5xl leading-tight">
            Ensaios construídos <em className="text-gold not-italic">como conjuntos</em>
          </h2>
          <span className="gold-rule mt-6 mb-6" />
          <p className="text-foreground/70 leading-relaxed">
            Direção, luz e linguagem próprias. Cada projeto reúne uma sequência
            pensada para contar uma narrativa completa.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-10">
          {cards.map(({ project, coverUrl, photoCount }) => (
            <Link
              key={project.id}
              to="/projetos/$slug"
              params={{ slug: project.slug }}
              className="group block"
            >
              <div className="relative aspect-[4/5] overflow-hidden bg-neutral-100">
                {coverUrl && (
                  <img
                    src={coverUrl}
                    alt={project.title}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-ink/50 via-transparent to-transparent" />
              </div>
              <div className="pt-6">
                <p className="text-[10px] tracking-[0.3em] uppercase text-gold mb-3">
                  {categoryLabel(project.category)} · {photoCount} {photoCount === 1 ? "foto" : "fotos"}
                </p>
                <h3 className="font-serif text-2xl md:text-3xl leading-tight text-foreground group-hover:text-gold transition-colors">
                  {project.title}
                </h3>
                {project.short_description && (
                  <p className="mt-3 text-foreground/70 text-sm leading-relaxed line-clamp-3">
                    {project.short_description}
                  </p>
                )}
                <span className="mt-5 inline-flex items-center gap-2 text-[11px] tracking-[0.25em] uppercase text-foreground/80 group-hover:text-gold transition-colors">
                  Ver projeto <ArrowRight size={12} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
