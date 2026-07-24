import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { ArrowRight, Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getPublicMediaUrl } from "@/lib/media";
import { InvitationArtCard } from "@/components/site/InvitationArtCard";

const searchSchema = z.object({
  invite: z.string().trim().min(4).max(120).optional(),
});

type Preview = {
  valid: boolean;
  client_first_name: string | null;
  session_type: string | null;
  watermarked_path: string | null;
  phrase_text: string | null;
};


type LoadState =
  | { status: "loading" }
  | { status: "invalid" }
  | { status: "ready"; preview: Preview; photoUrl: string | null };

export const Route = createFileRoute("/convite-depoimento")({
  validateSearch: searchSchema,
  component: InvitePage,
  head: () => ({
    meta: [
      { title: "Um convite pessoal — Amauri & Ayrton Photo Studio" },
      {
        name: "description",
        content:
          "Você faz parte da nossa história. Compartilhe como foi seu ensaio no Amauri & Ayrton Photo Studio.",
      },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Um convite pessoal — Amauri & Ayrton" },
      {
        property: "og:description",
        content: "Você faz parte da nossa história.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

function InvitePage() {
  const { invite } = Route.useSearch();
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    if (!invite) {
      setState({ status: "invalid" });
      return;
    }
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase.rpc("get_invite_preview", {
        _token: invite,
      });
      if (cancelled) return;
      const row = Array.isArray(data) ? (data[0] as Preview | undefined) : undefined;
      if (error || !row || !row.valid) {
        setState({ status: "invalid" });
        return;
      }
      const url = row.watermarked_path
        ? await getPublicMediaUrl({ watermarked_path: row.watermarked_path })
        : null;
      if (cancelled) return;
      setState({ status: "ready", preview: row, photoUrl: url });
    })();
    return () => {
      cancelled = true;
    };
  }, [invite]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <main className="flex-1 flex items-center justify-center px-4 py-16 md:py-24">
        <div className="w-full max-w-xl">
          {state.status === "loading" && (
            <p className="text-center text-sm text-muted-foreground">
              Preparando seu convite...
            </p>
          )}

          {state.status === "invalid" && <InvalidInvite />}

          {state.status === "ready" && (
            <ReadyInvite
              invite={invite!}
              photoUrl={state.photoUrl}
              clientFirstName={state.preview.client_first_name}
              sessionType={state.preview.session_type}
              phrase={state.preview.phrase_text}
            />
          )}
        </div>
      </main>
    </div>
  );
}

function ReadyInvite({
  invite,
  photoUrl,
  clientFirstName,
  sessionType,
  phrase,
}: {
  invite: string;
  photoUrl: string | null;
  clientFirstName: string | null;
  sessionType: string | null;
  phrase: string | null;
}) {
  return (
    <div className="flex flex-col items-center">
      <p className="eyebrow mb-3 text-center">Um convite pessoal</p>
      <h1 className="sr-only">Convite para compartilhar sua experiência</h1>

      <InvitationArtCard
        photoUrl={photoUrl}
        clientFirstName={clientFirstName}
        sessionType={sessionType}
        phrase={phrase}
      />


      <p className="mt-8 text-center text-foreground/80 leading-relaxed max-w-md">
        Sua história ajuda outras pessoas a conhecerem nosso trabalho.
        Ficaremos muito felizes em ouvir sobre o seu ensaio.
      </p>

      <Link
        to="/compartilhe-sua-experiencia"
        search={{ invite }}
        className="mt-8 inline-flex items-center gap-2 bg-gold text-ink px-7 py-4 text-xs tracking-[0.25em] uppercase font-semibold hover:bg-foreground hover:text-background transition"
      >
        Compartilhar minha experiência <ArrowRight size={14} />
      </Link>

      <p className="mt-6 text-[10px] tracking-[0.3em] uppercase text-muted-foreground">
        Link exclusivo · uso único
      </p>
    </div>
  );
}

function InvalidInvite() {
  return (
    <div className="border border-border p-6 md:p-8 bg-secondary/40 text-center">
      <Lock className="text-gold mx-auto mb-4" size={22} />
      <h2 className="font-serif text-2xl">
        Este convite não está mais disponível
      </h2>
      <p className="mt-4 text-sm text-foreground/80 leading-relaxed">
        O link pode ter expirado ou já ter sido utilizado. Se você fotografou
        conosco e gostaria de compartilhar sua experiência, entre em contato
        que enviaremos um novo convite.
      </p>
      <a
        href="https://wa.me/5521996725993?text=Ol%C3%A1%21+J%C3%A1+fotografei+com+voc%C3%AAs+e+gostaria+de+compartilhar+minha+experi%C3%AAncia."
        target="_blank"
        rel="noopener noreferrer"
        className="mt-6 inline-flex items-center gap-2 bg-gold text-ink px-6 py-3 text-xs tracking-[0.25em] uppercase hover:bg-foreground hover:text-background transition"
      >
        Falar pelo WhatsApp <ArrowRight size={14} />
      </a>
    </div>
  );
}
