import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Quote } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getPublicMediaUrl } from "@/lib/media";
import type { PublicTestimonial } from "@/lib/testimonials";

type WithImage = PublicTestimonial & { imageUrl: string | null };

export function TestimonialsSection() {
  const [items, setItems] = useState<WithImage[] | null>(null);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.rpc("get_public_testimonials");
      if (error || !data) {
        setItems([]);
        return;
      }
      const approved = (data as PublicTestimonial[])
        .filter((t) => t.featured)
        .sort((a, b) => {
          if (a.display_order !== b.display_order)
            return a.display_order - b.display_order;
          return (b.approved_at ?? "").localeCompare(a.approved_at ?? "");
        })
        .slice(0, 3);

      const withImages: WithImage[] = await Promise.all(
        approved.map(async (t) => {
          if (t.consent_to_use_photo && t.media_item_id) {
            const { data: mi } = await supabase
              .from("media_items")
              .select("watermarked_path, is_active")
              .eq("id", t.media_item_id)
              .maybeSingle();
            if (mi?.is_active && mi.watermarked_path) {
              const url = await getPublicMediaUrl({ watermarked_path: mi.watermarked_path });
              return { ...t, imageUrl: url };
            }
          }
          return { ...t, imageUrl: null };
        }),
      );
      setItems(withImages);
    })();
  }, []);

  // Hide entirely when nothing to show — no empty state, no placeholders.
  if (!items || items.length === 0) return null;

  return (
    <section id="depoimentos" className="py-24 md:py-32">
      <div className="container-x">
        <div className="max-w-3xl mb-14">
          <p className="eyebrow mb-4">Depoimentos</p>
          <h2 className="font-serif text-4xl md:text-5xl leading-tight">
            Experiências que ficaram na <em className="text-gold not-italic">memória</em>
          </h2>
          <span className="gold-rule mt-6 mb-8" />
          <p className="text-foreground/80 leading-relaxed">
            Histórias reais de pessoas que estiveram diante das nossas lentes.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-10">
          {items.map((t) => (
            <article key={t.id} className="flex flex-col bg-background border border-border">
              {t.imageUrl && (
                <div className="aspect-[4/5] overflow-hidden bg-secondary">
                  <img
                    src={t.imageUrl}
                    alt={`Ensaio ${t.session_type} — ${t.public_name}`}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="p-6 md:p-8 flex flex-col flex-1">
                <Quote size={22} className="text-gold" />
                <p className="mt-4 text-foreground/85 leading-[1.7] flex-1 whitespace-pre-line">
                  {t.testimonial_text}
                </p>
                <div className="mt-6 pt-4 border-t border-border">
                  <p className="font-serif text-lg">{t.public_name}</p>
                  <p className="text-[11px] tracking-[0.22em] uppercase text-muted-foreground mt-1">
                    Ensaio {t.session_type}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-16 border-t border-border pt-12 text-center max-w-2xl mx-auto">
          <p className="font-serif text-2xl md:text-3xl leading-snug">
            Já fotografamos sua história?{" "}
            <em className="text-gold not-italic">
              Compartilhe sua experiência conosco.
            </em>
          </p>
          <p className="mt-4 text-sm text-foreground/70 leading-relaxed">
            Os depoimentos são recebidos por meio de um convite exclusivo enviado a
            clientes que já vivenciaram uma sessão no estúdio.
          </p>
          <Link
            to="/compartilhe-sua-experiencia"
            className="mt-8 inline-flex items-center gap-2 bg-gold text-ink px-7 py-4 text-xs tracking-[0.25em] uppercase font-semibold hover:bg-foreground hover:text-background transition"
          >
            Enviar meu depoimento <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </section>
  );
}
