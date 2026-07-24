import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { SESSION_TYPES } from "@/lib/testimonials";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { ArrowRight, CheckCircle2, Lock } from "lucide-react";

const searchSchema = z.object({ invite: z.string().trim().min(4).max(120).optional() });

export const Route = createFileRoute("/compartilhe-sua-experiencia")({
  validateSearch: searchSchema,
  component: SharePage,
  head: () => ({
    meta: [
      { title: "Compartilhe sua experiência — Amauri & Ayrton Photo Studio" },
      {
        name: "description",
        content:
          "Cada fotografia carrega uma história. Compartilhe como foi seu ensaio no Amauri & Ayrton Photo Studio.",
      },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Compartilhe sua experiência — Amauri & Ayrton" },
      {
        property: "og:description",
        content:
          "Sua história ajuda outras pessoas a conhecerem nosso trabalho.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

type PublicNameMode = "primeiro" | "primeiro_inicial" | "completo" | "anonimo";
type InviteState = "checking" | "missing" | "invalid" | "valid";

function SharePage() {
  const { invite } = Route.useSearch();
  const [inviteState, setInviteState] = useState<InviteState>(
    invite ? "checking" : "missing",
  );

  useEffect(() => {
    if (!invite) {
      setInviteState("missing");
      return;
    }
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase.rpc("validate_testimonial_invite", {
        _token: invite,
      });
      if (cancelled) return;
      if (error || !data) setInviteState("invalid");
      else setInviteState("valid");
    })();
    return () => {
      cancelled = true;
    };
  }, [invite]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <section className="pt-32 pb-24 md:pt-40 md:pb-32">
        <div className="container-x max-w-2xl">
          <p className="eyebrow mb-4">Depoimentos</p>
          <h1 className="font-serif text-4xl md:text-5xl leading-tight">
            Cada fotografia carrega uma <em className="text-gold not-italic">história</em>
          </h1>
          <span className="gold-rule mt-6 mb-8" />
          <div className="space-y-4 text-foreground/80 leading-relaxed">
            <p>
              Mais do que registrar momentos, buscamos criar uma experiência onde cada
              pessoa se sinta confortável, valorizada e representada.
            </p>
            <p>
              Seu depoimento ajuda outras pessoas a conhecerem nosso trabalho e
              entenderem como é viver um ensaio no Amauri &amp; Ayrton Photo Studio.
            </p>
          </div>

          <div className="mt-12">
            {inviteState === "checking" && (
              <p className="text-sm text-muted-foreground">Validando convite...</p>
            )}
            {(inviteState === "missing" || inviteState === "invalid") && (
              <InviteMissing invalid={inviteState === "invalid"} />
            )}
            {inviteState === "valid" && invite && <TestimonialForm token={invite} />}
          </div>
        </div>
      </section>
      <Footer />
    </div>
  );
}

function InviteMissing({ invalid }: { invalid: boolean }) {
  return (
    <div className="border border-border p-6 md:p-8 bg-secondary/40">
      <div className="flex items-start gap-3">
        <Lock className="text-gold shrink-0 mt-1" size={20} />
        <div>
          <h2 className="font-serif text-xl">
            {invalid
              ? "Este convite não é mais válido"
              : "Envio disponível por convite"}
          </h2>
          <p className="mt-3 text-sm text-foreground/80 leading-relaxed">
            Os depoimentos são recebidos por meio de um convite exclusivo enviado
            pelo estúdio a clientes que já vivenciaram uma sessão conosco. Se você já
            fotografou com o Amauri &amp; Ayrton e gostaria de compartilhar sua
            experiência, entre em contato e enviaremos o seu link pessoal.
          </p>
          <a
            href="https://wa.me/5521996725993?text=Ol%C3%A1%21+J%C3%A1+fotografei+com+voc%C3%AAs+e+gostaria+de+compartilhar+minha+experi%C3%AAncia."
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex items-center gap-2 bg-gold text-ink px-6 py-3 text-xs tracking-[0.25em] uppercase hover:bg-foreground hover:text-background transition"
          >
            Solicitar convite pelo WhatsApp <ArrowRight size={14} />
          </a>
        </div>
      </div>
    </div>
  );
}

function TestimonialForm({ token }: { token: string }) {
  const [clientName, setClientName] = useState("");
  const [publicMode, setPublicMode] = useState<PublicNameMode>("primeiro");
  const [sessionType, setSessionType] = useState<string>(SESSION_TYPES[0]);
  const [sessionTypeOther, setSessionTypeOther] = useState("");
  const [text, setText] = useState("");
  const [consentPublish, setConsentPublish] = useState(false);
  const [consentPhoto, setConsentPhoto] = useState(false);
  const [website, setWebsite] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  function derivePublicName(): string {
    if (publicMode === "anonimo") return "Anônimo";
    const name = clientName.trim();
    if (!name) return "";
    const parts = name.split(/\s+/);
    if (publicMode === "primeiro") return parts[0];
    if (publicMode === "primeiro_inicial")
      return parts.length > 1 ? `${parts[0]} ${parts[1][0].toUpperCase()}.` : parts[0];
    return name;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (website.trim() !== "") {
      setSent(true);
      return;
    }
    if (clientName.trim().length < 2) return setError("Informe seu nome.");
    const chosenSessionType =
      sessionType === "Outro" ? sessionTypeOther.trim() : sessionType;
    if (!chosenSessionType || chosenSessionType.length < 2)
      return setError("Informe o tipo de ensaio.");
    if (text.trim().length < 20)
      return setError("Escreva um pouco mais sobre sua experiência (mínimo 20 caracteres).");
    if (text.trim().length > 2000)
      return setError("Depoimento acima do limite de 2.000 caracteres.");
    if (!consentPublish)
      return setError("É necessário autorizar a publicação para enviar o depoimento.");
    const finalPublicName = derivePublicName().slice(0, 80);
    if (!finalPublicName) return setError("Escolha como você prefere aparecer no site.");

    setSending(true);
    const { error: err } = await supabase.rpc("submit_testimonial_with_invite", {
      _token: token,
      _client_name: clientName.trim().slice(0, 120),
      _public_name: finalPublicName,
      _session_type: chosenSessionType.slice(0, 60),
      _testimonial_text: text.trim(),
      _consent_to_use_photo: consentPhoto,
    });
    setSending(false);
    if (err) {
      if (err.message.includes("invite_invalid"))
        setError("Este convite não é mais válido ou já foi utilizado.");
      else setError("Não foi possível enviar agora. Tente novamente em instantes.");
      return;
    }
    setSent(true);
  }

  if (sent) {
    return (
      <div className="text-center py-10">
        <CheckCircle2 className="mx-auto text-gold" size={48} />
        <h2 className="font-serif text-3xl md:text-4xl mt-6">
          Obrigado por compartilhar sua experiência.
        </h2>
        <span className="gold-rule mx-auto mt-6 mb-6" />
        <p className="text-foreground/80 leading-relaxed">
          Seu depoimento foi recebido e ficará em análise antes de qualquer publicação.
          Obrigado por fazer parte da história do Amauri &amp; Ayrton Photo Studio.
        </p>
        <Link
          to="/"
          className="mt-10 inline-flex items-center gap-2 border-b border-gold pb-1 text-xs tracking-[0.25em] uppercase hover:text-gold transition"
        >
          Voltar ao site <ArrowRight size={14} />
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      <div className="hidden" aria-hidden="true">
        <label>
          Website
          <input
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </label>
      </div>

      <Field label="Seu nome" htmlFor="tst-name">
        <input
          id="tst-name"
          required
          maxLength={120}
          value={clientName}
          onChange={(e) => setClientName(e.target.value)}
          className="w-full border-b border-border bg-transparent py-2 focus:border-gold outline-none"
        />
      </Field>

      <Field label="Como você prefere aparecer no site?" htmlFor="tst-mode">
        <select
          id="tst-mode"
          value={publicMode}
          onChange={(e) => setPublicMode(e.target.value as PublicNameMode)}
          className="w-full border-b border-border bg-transparent py-2 focus:border-gold outline-none"
        >
          <option value="primeiro">Primeiro nome</option>
          <option value="primeiro_inicial">Primeiro nome + inicial</option>
          <option value="completo">Nome completo</option>
          <option value="anonimo">Anônimo</option>
        </select>
        {clientName && publicMode !== "anonimo" && (
          <p className="mt-2 text-xs text-muted-foreground">
            Aparecerá como: <span className="text-foreground">{derivePublicName()}</span>
          </p>
        )}
      </Field>

      <Field label="Qual ensaio você realizou?" htmlFor="tst-session">
        <select
          id="tst-session"
          value={sessionType}
          onChange={(e) => setSessionType(e.target.value)}
          className="w-full border-b border-border bg-transparent py-2 focus:border-gold outline-none"
        >
          {SESSION_TYPES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        {sessionType === "Outro" && (
          <input
            value={sessionTypeOther}
            onChange={(e) => setSessionTypeOther(e.target.value)}
            placeholder="Descreva o tipo de ensaio"
            maxLength={60}
            className="mt-3 w-full border-b border-border bg-transparent py-2 focus:border-gold outline-none text-sm"
          />
        )}
      </Field>

      <Field label="Conte como foi sua experiência" htmlFor="tst-text">
        <textarea
          id="tst-text"
          required
          minLength={20}
          maxLength={2000}
          rows={6}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full border border-border bg-transparent p-3 focus:border-gold outline-none leading-relaxed"
        />
        <p className="mt-2 text-xs text-muted-foreground">
          Você pode falar sobre como se sentiu antes, durante ou depois do ensaio,
          sobre a direção recebida ou sobre o resultado das fotografias. ({text.length}
          /2000)
        </p>
      </Field>

      <div className="space-y-4 pt-2 border-t border-border">
        <label className="flex items-start gap-3 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={consentPublish}
            onChange={(e) => setConsentPublish(e.target.checked)}
            className="mt-1 accent-gold"
          />
          <span>
            <strong>Autorizo a publicação</strong> do meu depoimento e imagem no site do
            Amauri &amp; Ayrton Photo Studio.
          </span>
        </label>
        <label className="flex items-start gap-3 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={consentPhoto}
            onChange={(e) => setConsentPhoto(e.target.checked)}
            className="mt-1 accent-gold"
          />
          <span>
            Autorizo que uma fotografia do meu ensaio possa ser associada a este
            depoimento, mediante seleção pelo estúdio.
          </span>
        </label>
      </div>

      <p className="text-xs text-muted-foreground bg-secondary/60 p-3 border-l-2 border-gold">
        O envio não publica o depoimento automaticamente. O conteúdo será revisado
        antes de qualquer exibição pública.
      </p>

      {error && (
        <p className="text-sm text-red-600 border border-red-200 bg-red-50 p-3">{error}</p>
      )}

      <div className="flex flex-col sm:flex-row gap-3 pt-2">
        <button
          type="submit"
          disabled={sending}
          className="inline-flex items-center justify-center gap-2 bg-gold text-ink px-7 py-4 text-xs tracking-[0.25em] uppercase font-semibold hover:bg-foreground hover:text-background transition disabled:opacity-60"
        >
          {sending ? "Enviando..." : "Enviar depoimento"} <ArrowRight size={14} />
        </button>
        <Link
          to="/"
          className="inline-flex items-center justify-center gap-2 border border-border px-7 py-4 text-xs tracking-[0.25em] uppercase hover:border-gold hover:text-gold transition"
        >
          Voltar ao site
        </Link>
      </div>
    </form>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={htmlFor}
        className="block text-xs tracking-[0.2em] uppercase text-muted-foreground mb-2"
      >
        {label}
      </label>
      {children}
    </div>
  );
}
