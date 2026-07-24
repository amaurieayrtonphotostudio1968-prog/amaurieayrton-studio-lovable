import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { getPublicMediaUrl } from "@/lib/media";
import { SESSION_TYPES } from "@/lib/testimonials";
import { InvitationArtCard } from "@/components/site/InvitationArtCard";
import {
  PHRASE_CATEGORIES,
  suggestCategoryForSession,
  type PhraseCategory,
} from "@/lib/invitationPhrases";

import {
  Copy,
  Link as LinkIcon,
  MessageCircle,
  Plus,
  Trash2,
  CheckCircle2,
  Clock,
  Send,
  Image as ImageIcon,
  X,
  Search,
  Check,
  Eye,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/convites")({
  component: ConvitesPage,
});

type Invite = {
  id: string;
  token: string;
  client_label: string | null;
  session_type: string | null;
  note: string | null;
  media_item_id: string | null;
  phrase_text: string | null;
  created_at: string;
  sent_at: string | null;
  used_at: string | null;
  used_by_testimonial_id: string | null;
};

type PhraseRow = {
  id: string;
  text: string;
  category: PhraseCategory;
  active: boolean;
};

// Alias tipado como any até que os types do Supabase sejam regenerados
const dbAny = supabase as unknown as {
  from: (t: string) => {
    select: (...args: unknown[]) => any;
    insert: (v: unknown) => any;
    update: (v: unknown) => any;
    delete: () => any;
  };
};


type LinkedTestimonial = {
  id: string;
  status: "pending" | "approved" | "rejected";
};

type Filter = "all" | "draft" | "sent" | "received";

function generateToken(): string {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(36).padStart(2, "0")).join("").slice(0, 24);
}

function defaultWaMessage(name: string | null, link: string) {
  const nome = (name?.trim() || "").split(/\s+/)[0] || "";
  const saud = nome ? `Olá, ${nome}!` : "Olá!";
  return `${saud} Tudo bem?

Foi um prazer registrar esse momento com você.

Estamos reunindo histórias e experiências de pessoas que fizeram parte da trajetória do Amauri & Ayrton Photo Studio e gostaríamos muito de contar com a sua participação.

Se puder compartilhar algumas palavras sobre como foi sua experiência conosco, ficaremos muito felizes.

Clique no link abaixo para deixar seu depoimento:

${link}`;
}

function ConvitesPage() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<Filter>("all");
  const [creating, setCreating] = useState(false);
  const [wa, setWa] = useState<{ invite: Invite; message: string } | null>(null);
  const [previewing, setPreviewing] = useState<Invite | null>(null);
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  const { data: invites = [], isLoading } = useQuery({
    queryKey: ["admin-invites"],
    queryFn: async (): Promise<Invite[]> => {
      const { data, error } = await supabase
        .from("testimonial_invites")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Invite[];
    },
  });

  const testimonialIds = useMemo(
    () => invites.map((i) => i.used_by_testimonial_id).filter((v): v is string => !!v),
    [invites],
  );

  const { data: linkedTestimonials = {} } = useQuery({
    queryKey: ["admin-invites-testimonials", testimonialIds.sort().join(",")],
    enabled: testimonialIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("testimonials")
        .select("id,status")
        .in("id", testimonialIds);
      if (error) throw error;
      const map: Record<string, LinkedTestimonial> = {};
      for (const t of (data ?? []) as LinkedTestimonial[]) map[t.id] = t;
      return map;
    },
  });

  const mediaIds = useMemo(
    () => invites.map((i) => i.media_item_id).filter((v): v is string => !!v),
    [invites],
  );

  const { data: mediaUrls = {} } = useQuery({
    queryKey: ["admin-invites-media", mediaIds.sort().join(",")],
    enabled: mediaIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("media_items")
        .select("id,watermarked_path,is_active")
        .in("id", mediaIds);
      if (error) throw error;
      const entries = await Promise.all(
        (data ?? []).map(async (m) => {
          if (!m.is_active || !m.watermarked_path) return [m.id, null] as const;
          const url = await getPublicMediaUrl({ watermarked_path: m.watermarked_path });
          return [m.id, url] as const;
        }),
      );
      return Object.fromEntries(entries) as Record<string, string | null>;
    },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("testimonial_invites").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["admin-invites"] });
      toast.success("Convite excluído.");
    },
    onError: (e: Error) => toast.error(e.message || "Não foi possível excluir."),
  });

  const markSent = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("testimonial_invites")
        .update({ sent_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-invites"] }),
  });

  const filtered = useMemo(() => {
    return invites.filter((i) => {
      if (filter === "draft") return !i.sent_at && !i.used_at;
      if (filter === "sent") return !!i.sent_at && !i.used_at;
      if (filter === "received") return !!i.used_at;
      return true;
    });
  }, [invites, filter]);

  function inviteUrl(token: string) {
    return `${origin}/convite-depoimento?invite=${encodeURIComponent(token)}`;
  }

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copiado.");
    } catch {
      toast.error("Não foi possível copiar. Copie manualmente.");
    }
  }

  const counts = {
    all: invites.length,
    draft: invites.filter((i) => !i.sent_at && !i.used_at).length,
    sent: invites.filter((i) => !!i.sent_at && !i.used_at).length,
    received: invites.filter((i) => !!i.used_at).length,
  };

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl">Convites de depoimento</h1>
          <p className="text-neutral-600 mt-1 max-w-2xl">
            Envie um convite exclusivo para clientes que já fotografaram no estúdio.
            Cada link permite um único envio e serve como ponto de partida para uma
            conversa personalizada.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="inline-flex items-center gap-2 bg-ink text-cream px-5 py-3 text-xs tracking-[0.22em] uppercase hover:bg-gold hover:text-ink transition"
        >
          <Plus size={14} /> Novo convite
        </button>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-neutral-200">
        {(
          [
            { k: "all", label: `Todos (${counts.all})` },
            { k: "draft", label: `Aguardando envio (${counts.draft})` },
            { k: "sent", label: `Enviados — aguardando (${counts.sent})` },
            { k: "received", label: `Depoimento recebido (${counts.received})` },
          ] as { k: Filter; label: string }[]
        ).map((t) => (
          <button
            type="button"
            key={t.k}
            onClick={() => setFilter(t.k)}
            className={`px-4 py-2 text-xs tracking-[0.22em] uppercase transition -mb-px border-b-2 ${
              filter === t.k
                ? "border-gold text-ink"
                : "border-transparent text-neutral-500 hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <p className="mt-10 text-neutral-500">Carregando...</p>
      ) : filtered.length === 0 ? (
        <p className="mt-10 text-neutral-500">Nenhum convite nesta aba.</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {filtered.map((inv) => {
            const url = inviteUrl(inv.token);
            const testimonial = inv.used_by_testimonial_id
              ? linkedTestimonials[inv.used_by_testimonial_id]
              : null;
            const thumb = inv.media_item_id ? mediaUrls[inv.media_item_id] : null;

            let status: { label: string; className: string; icon: React.ReactNode };
            if (testimonial) {
              const map = {
                approved: {
                  label: "Depoimento aprovado",
                  className: "bg-emerald-50 text-emerald-700 border-emerald-200",
                },
                pending: {
                  label: "Depoimento aguardando aprovação",
                  className: "bg-blue-50 text-blue-700 border-blue-200",
                },
                rejected: {
                  label: "Depoimento rejeitado",
                  className: "bg-red-50 text-red-700 border-red-200",
                },
              } as const;
              status = { ...map[testimonial.status], icon: <CheckCircle2 size={12} /> };
            } else if (inv.used_at) {
              status = {
                label: "Depoimento recebido",
                className: "bg-emerald-50 text-emerald-700 border-emerald-200",
                icon: <CheckCircle2 size={12} />,
              };
            } else if (inv.sent_at) {
              status = {
                label: "Enviado — aguardando depoimento",
                className: "bg-amber-50 text-amber-700 border-amber-200",
                icon: <Send size={12} />,
              };
            } else {
              status = {
                label: "Aguardando envio",
                className: "bg-neutral-100 text-neutral-700 border-neutral-300",
                icon: <Clock size={12} />,
              };
            }

            return (
              <li key={inv.id} className="bg-white border border-neutral-200 p-4 md:p-5">
                <div className="flex flex-wrap items-start gap-4 justify-between">
                  <div className="flex gap-4 min-w-0 flex-1">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt=""
                        className="w-20 h-20 object-cover border border-neutral-200 shrink-0"
                      />
                    ) : (
                      <div className="w-20 h-20 bg-neutral-100 border border-neutral-200 flex items-center justify-center text-neutral-400 shrink-0">
                        <ImageIcon size={20} />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 border ${status.className}`}
                        >
                          {status.icon} {status.label}
                        </span>
                        <span className="text-neutral-500">
                          Criado {new Date(inv.created_at).toLocaleDateString("pt-BR")}
                        </span>
                        {inv.sent_at && (
                          <span className="text-neutral-500">
                            · enviado {new Date(inv.sent_at).toLocaleDateString("pt-BR")}
                          </span>
                        )}
                        {inv.used_at && (
                          <span className="text-neutral-500">
                            · respondido {new Date(inv.used_at).toLocaleDateString("pt-BR")}
                          </span>
                        )}
                      </div>
                      <p className="mt-2 font-serif text-lg text-ink">
                        {inv.client_label || "Sem referência"}
                      </p>
                      <p className="text-[11px] tracking-[0.2em] uppercase text-neutral-500 mt-0.5">
                        {inv.session_type || "Categoria não definida"}
                      </p>
                      {inv.note && (
                        <p className="text-xs text-neutral-500 mt-1">{inv.note}</p>
                      )}
                      <p className="mt-3 text-xs text-neutral-600 break-all bg-neutral-50 border border-neutral-200 p-2 font-mono">
                        {url}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    {!inv.used_at && (
                      <>
                        <button
                          type="button"
                          onClick={() => setPreviewing(inv)}
                          className="text-xs px-3 py-2 border border-neutral-300 inline-flex items-center gap-2 hover:border-gold hover:text-gold"
                        >
                          <Eye size={12} /> Ver arte
                        </button>
                        <button
                          type="button"
                          onClick={() => copy(url)}
                          className="text-xs px-3 py-2 border border-neutral-300 inline-flex items-center gap-2 hover:border-gold hover:text-gold"
                        >
                          <Copy size={12} /> Copiar link
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setWa({
                              invite: inv,
                              message: defaultWaMessage(inv.client_label, url),
                            })
                          }
                          className="text-xs px-3 py-2 bg-[#25D366] text-white inline-flex items-center gap-2 hover:opacity-90"
                        >
                          <MessageCircle size={12} /> WhatsApp
                        </button>
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs px-3 py-2 border border-neutral-300 inline-flex items-center gap-2 hover:border-gold hover:text-gold"
                        >
                          <LinkIcon size={12} /> Abrir
                        </a>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm("Excluir este convite?")) remove.mutate(inv.id);
                      }}
                      className="text-xs px-3 py-2 border border-neutral-300 inline-flex items-center gap-2 hover:border-red-400 hover:text-red-600"
                    >
                      <Trash2 size={12} /> Excluir
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {creating && (
        <CreateInviteDialog
          onClose={() => setCreating(false)}
          onCreated={async () => {
            setCreating(false);
            await qc.invalidateQueries({ queryKey: ["admin-invites"] });
          }}
        />
      )}

      {wa && (
        <WhatsAppDialog
          message={wa.message}
          onClose={() => setWa(null)}
          onSend={async (finalMessage) => {
            const encoded = encodeURIComponent(finalMessage);
            window.open(`https://wa.me/?text=${encoded}`, "_blank", "noopener,noreferrer");
            if (!wa.invite.sent_at) {
              await markSent.mutateAsync(wa.invite.id);
            }
            setWa(null);
          }}
        />
      )}

      {previewing && (
        <PreviewInviteDialog
          invite={previewing}
          onClose={() => setPreviewing(null)}
        />
      )}
    </div>
  );
}

function CreateInviteDialog({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const [name, setName] = useState("");
  const [sessionType, setSessionType] = useState<string>("");
  const [note, setNote] = useState("");
  const [mediaId, setMediaId] = useState<string | null>(null);
  const [pickingMedia, setPickingMedia] = useState(false);
  const [saving, setSaving] = useState(false);

  // Frases
  const [phraseCategory, setPhraseCategory] = useState<PhraseCategory | "all">(
    "all",
  );
  const [phraseId, setPhraseId] = useState<string>("");

  const { data: phrases = [] } = useQuery({
    queryKey: ["invitation-phrases-active"],
    queryFn: async (): Promise<PhraseRow[]> => {
      const { data, error } = await dbAny
        .from("invitation_phrases")
        .select("id,text,category,active")
        .eq("active", true)
        .order("category", { ascending: true })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as PhraseRow[];
    },
  });

  // Ao trocar o tipo de ensaio, sugere uma categoria de frases correspondente
  useEffect(() => {
    if (!sessionType) return;
    setPhraseCategory(suggestCategoryForSession(sessionType));
    setPhraseId("");
  }, [sessionType]);

  const filteredPhrases = useMemo(
    () =>
      phraseCategory === "all"
        ? phrases
        : phrases.filter((p) => p.category === phraseCategory),
    [phrases, phraseCategory],
  );

  const selectedPhraseText = useMemo(
    () => phrases.find((p) => p.id === phraseId)?.text ?? null,
    [phrases, phraseId],
  );

  async function submit() {
    if (!name.trim()) {
      toast.error("Informe o nome do cliente.");
      return;
    }
    if (!sessionType) {
      toast.error("Selecione a categoria do ensaio.");
      return;
    }
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await dbAny.from("testimonial_invites").insert({
        token: generateToken(),
        client_label: name.trim(),
        session_type: sessionType,
        note: note.trim() || null,
        media_item_id: mediaId,
        phrase_text: selectedPhraseText,
        created_by: user?.id ?? null,
      });
      if (error) throw error;
      toast.success("Convite criado.");
      onCreated();
    } catch (e) {
      toast.error((e as Error).message || "Não foi possível criar o convite.");
    } finally {
      setSaving(false);
    }
  }


  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
          <h2 className="font-serif text-xl">Novo convite de depoimento</h2>
          <button onClick={onClose} className="text-neutral-500 hover:text-ink">
            <X size={18} />
          </button>
        </div>
        <div className="p-6 space-y-5">
          <label className="block text-xs tracking-[0.2em] uppercase text-neutral-500">
            Nome do cliente *
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Rebeka Almeida"
              className="mt-2 w-full border border-neutral-300 px-3 py-2 text-sm text-ink normal-case tracking-normal"
            />
          </label>
          <label className="block text-xs tracking-[0.2em] uppercase text-neutral-500">
            Categoria do ensaio *
            <select
              value={sessionType}
              onChange={(e) => setSessionType(e.target.value)}
              className="mt-2 w-full border border-neutral-300 px-3 py-2 text-sm text-ink normal-case tracking-normal bg-white"
            >
              <option value="">Selecione...</option>
              {SESSION_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs tracking-[0.2em] uppercase text-neutral-500">
            Observação interna
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder="Data do ensaio, contexto, referência interna..."
              className="mt-2 w-full border border-neutral-300 px-3 py-2 text-sm text-ink normal-case tracking-normal"
            />
          </label>

          <div>
            <p className="text-xs tracking-[0.2em] uppercase text-neutral-500 mb-2">
              Foto relacionada (opcional)
            </p>
            {mediaId ? (
              <MediaThumb
                id={mediaId}
                onRemove={() => setMediaId(null)}
                onChange={() => setPickingMedia(true)}
              />
            ) : (
              <button
                type="button"
                onClick={() => setPickingMedia(true)}
                className="text-xs px-3 py-2 border border-neutral-300 inline-flex items-center gap-2 hover:border-gold hover:text-gold"
              >
                <ImageIcon size={14} /> Escolher foto
              </button>
            )}
          </div>

          <div className="pt-4 border-t border-neutral-200">
            <p className="text-xs tracking-[0.2em] uppercase text-neutral-500 mb-3">
              Frase do convite
            </p>
            <div className="grid md:grid-cols-2 gap-3">
              <label className="block text-[11px] tracking-[0.18em] uppercase text-neutral-500">
                Filtrar por categoria
                <select
                  value={phraseCategory}
                  onChange={(e) => {
                    setPhraseCategory(
                      e.target.value as PhraseCategory | "all",
                    );
                    setPhraseId("");
                  }}
                  className="mt-1.5 w-full border border-neutral-300 px-3 py-2 text-sm text-ink normal-case tracking-normal bg-white"
                >
                  <option value="all">Todas as categorias</option>
                  {PHRASE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-[11px] tracking-[0.18em] uppercase text-neutral-500">
                Escolher frase
                <select
                  value={phraseId}
                  onChange={(e) => setPhraseId(e.target.value)}
                  className="mt-1.5 w-full border border-neutral-300 px-3 py-2 text-sm text-ink normal-case tracking-normal bg-white"
                >
                  <option value="">Frase padrão (Geral)</option>
                  {filteredPhrases.map((p) => (
                    <option key={p.id} value={p.id}>
                      [{p.category}] {p.text.slice(0, 60)}
                      {p.text.length > 60 ? "…" : ""}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {filteredPhrases.length === 0 && (
              <p className="mt-2 text-[11px] text-neutral-500">
                Nenhuma frase ativa nesta categoria. Cadastre em
                <span className="font-medium"> Frases de convite</span> ou
                selecione &ldquo;Todas as categorias&rdquo;.
              </p>
            )}
          </div>

          <div className="pt-4 border-t border-neutral-200">
            <p className="text-xs tracking-[0.2em] uppercase text-neutral-500 mb-3">
              Prévia da arte do convite
            </p>
            <div className="bg-neutral-100 p-4 md:p-6 flex justify-center">
              <div className="w-full max-w-[280px]">
                <InvitationArtPreviewFromMedia
                  mediaId={mediaId}
                  clientFirstName={name.split(/\s+/)[0] || null}
                  sessionType={sessionType || null}
                  phrase={selectedPhraseText}
                />
              </div>
            </div>
            <p className="mt-2 text-[11px] text-neutral-500">
              Esta é a arte que o cliente verá ao abrir o link do convite.
            </p>
          </div>

        </div>
        <div className="px-6 py-4 border-t border-neutral-200 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="text-xs px-4 py-2.5 border border-neutral-300 hover:border-ink"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={saving}
            className="text-xs px-5 py-2.5 bg-ink text-cream tracking-[0.22em] uppercase hover:bg-gold hover:text-ink transition disabled:opacity-60"
          >
            {saving ? "Gerando..." : "Gerar convite"}
          </button>
        </div>
      </div>

      {pickingMedia &&
        typeof document !== "undefined" &&
        createPortal(
          <MediaPickerDialog
            selectedId={mediaId}
            onClose={() => setPickingMedia(false)}
            onPick={(id) => {
              setMediaId(id);
              setPickingMedia(false);
              toast.success("Foto selecionada.");
            }}
          />,
          document.body,
        )}
    </div>
  );
}

function MediaThumb({
  id,
  onRemove,
  onChange,
}: {
  id: string;
  onRemove: () => void;
  onChange: () => void;
}) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let cancel = false;
    (async () => {
      const { data } = await supabase
        .from("media_items")
        .select("watermarked_path")
        .eq("id", id)
        .maybeSingle();
      if (cancel) return;
      if (data?.watermarked_path) {
        const u = await getPublicMediaUrl({ watermarked_path: data.watermarked_path });
        if (!cancel) setUrl(u);
      }
    })();
    return () => {
      cancel = true;
    };
  }, [id]);

  return (
    <div className="inline-flex items-center gap-3 border border-neutral-200 p-2">
      {url ? (
        <img src={url} alt="" className="w-16 h-16 object-cover" />
      ) : (
        <div className="w-16 h-16 bg-neutral-100" />
      )}
      <div className="flex flex-col gap-1.5">
        <button
          type="button"
          onClick={onChange}
          className="text-xs px-2 py-1 border border-neutral-300 hover:border-gold hover:text-gold inline-flex items-center gap-1"
        >
          <ImageIcon size={12} /> Trocar
        </button>
        <button
          type="button"
          onClick={onRemove}
          className="text-xs px-2 py-1 border border-neutral-300 hover:border-red-400 hover:text-red-600 inline-flex items-center gap-1"
        >
          <X size={12} /> Remover
        </button>
      </div>
    </div>
  );
}

function MediaPickerDialog({
  selectedId,
  onClose,
  onPick,
}: {
  selectedId: string | null;
  onClose: () => void;
  onPick: (id: string) => void;
}) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState<string>("");

  const { data: items = [], isLoading, error } = useQuery({
    queryKey: ["invite-media-picker"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("media_items")
        .select("id,title,category,storage_path,source_key,watermarked_path,is_active")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return data ?? [];
    },
  });

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const m of items) if (m.category) set.add(m.category);
    return Array.from(set).sort();
  }, [items]);

  const [thumbs, setThumbs] = useState<Record<string, string | null>>({});
  const itemsKey = useMemo(() => items.map((m) => m.id).join(","), [items]);
  useEffect(() => {
    if (items.length === 0) return;
    let cancel = false;
    (async () => {
      const entries = await Promise.all(
        items.map(async (m) => {
          if (!m.watermarked_path) return [m.id, null] as const;
          const u = await getPublicMediaUrl({ watermarked_path: m.watermarked_path });
          return [m.id, u] as const;
        }),
      );
      if (!cancel) setThumbs(Object.fromEntries(entries));
    })();
    return () => {
      cancel = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemsKey]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return items.filter((m) => {
      if (category && m.category !== category) return false;
      if (!term) return true;
      const filename = (m.storage_path ?? "").split("/").pop() ?? "";
      return (
        (m.title ?? "").toLowerCase().includes(term) ||
        (m.category ?? "").toLowerCase().includes(term) ||
        (m.source_key ?? "").toLowerCase().includes(term) ||
        filename.toLowerCase().includes(term)
      );
    });
  }, [q, category, items]);

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/70 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-4xl max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
          <h3 className="font-serif text-lg">Escolher foto da biblioteca</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-neutral-500 hover:text-ink"
          >
            <X size={18} />
          </button>
        </div>
        <div className="px-6 py-3 border-b border-neutral-200 flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
            />
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar por título, categoria ou nome do arquivo..."
              className="w-full border border-neutral-300 pl-9 pr-3 py-2 text-sm"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="border border-neutral-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">Todas as categorias</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="p-4 overflow-y-auto flex-1">
          {isLoading ? (
            <p className="text-neutral-500">Carregando biblioteca...</p>
          ) : error ? (
            <p className="text-red-600 text-sm">
              Erro ao carregar a biblioteca. Tente novamente.
            </p>
          ) : filtered.length === 0 ? (
            <p className="text-neutral-500">
              Nenhuma foto encontrada{q || category ? " com esses critérios" : ""}.
            </p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {filtered.map((m) => {
                const isSelected = selectedId === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onPick(m.id)}
                    className={`group relative border overflow-hidden text-left transition ${
                      isSelected
                        ? "border-gold ring-2 ring-gold"
                        : "border-neutral-200 hover:border-gold"
                    }`}
                  >
                    {isSelected && (
                      <div className="absolute top-1 right-1 z-10 bg-gold text-ink rounded-full p-1">
                        <Check size={12} />
                      </div>
                    )}
                    {thumbs[m.id] ? (
                      <img
                        src={thumbs[m.id]!}
                        alt={m.title ?? ""}
                        className="w-full aspect-square object-cover"
                      />
                    ) : (
                      <div className="w-full aspect-square bg-neutral-100 flex items-center justify-center text-neutral-400">
                        <ImageIcon size={20} />
                      </div>
                    )}
                    <div className="p-2">
                      <p className="text-xs truncate">{m.title || "Sem título"}</p>
                      <p className="text-[10px] uppercase tracking-wider text-neutral-500 truncate">
                        {m.category}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <div className="px-6 py-3 border-t border-neutral-200 flex items-center justify-between text-xs text-neutral-500">
          <span>{filtered.length} foto(s) disponíveis</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-neutral-300 hover:border-ink"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}

function WhatsAppDialog({
  message,
  onClose,
  onSend,
}: {
  message: string;
  onClose: () => void;
  onSend: (message: string) => void | Promise<void>;
}) {
  const [text, setText] = useState(message);
  const [sending, setSending] = useState(false);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
          <h2 className="font-serif text-xl">Enviar convite pelo WhatsApp</h2>
          <button onClick={onClose} className="text-neutral-500 hover:text-ink">
            <X size={18} />
          </button>
        </div>
        <div className="p-6 space-y-3">
          <p className="text-xs text-neutral-600">
            Edite a mensagem antes de enviar. O link do convite já está incluído.
          </p>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={12}
            className="w-full border border-neutral-300 px-3 py-2 text-sm font-sans"
          />
        </div>
        <div className="px-6 py-4 border-t border-neutral-200 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="text-xs px-4 py-2.5 border border-neutral-300 hover:border-ink"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={sending || !text.trim()}
            onClick={async () => {
              setSending(true);
              try {
                await onSend(text);
              } finally {
                setSending(false);
              }
            }}
            className="text-xs px-5 py-2.5 bg-[#25D366] text-white tracking-[0.22em] uppercase hover:opacity-90 transition disabled:opacity-60 inline-flex items-center gap-2"
          >
            <MessageCircle size={14} /> Abrir WhatsApp
          </button>
        </div>
      </div>
    </div>
  );
}

function useMediaPhotoUrl(mediaId: string | null) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!mediaId) {
      setUrl(null);
      return;
    }
    let cancel = false;
    (async () => {
      const { data } = await supabase
        .from("media_items")
        .select("watermarked_path,is_active")
        .eq("id", mediaId)
        .maybeSingle();
      if (cancel) return;
      if (!data?.is_active || !data.watermarked_path) {
        setUrl(null);
        return;
      }
      const u = await getPublicMediaUrl({ watermarked_path: data.watermarked_path });
      if (!cancel) setUrl(u);
    })();
    return () => {
      cancel = true;
    };
  }, [mediaId]);
  return url;
}

function InvitationArtPreviewFromMedia({
  mediaId,
  clientFirstName,
  sessionType,
  phrase,
}: {
  mediaId: string | null;
  clientFirstName: string | null;
  sessionType: string | null;
  phrase?: string | null;
}) {
  const url = useMediaPhotoUrl(mediaId);
  return (
    <InvitationArtCard
      photoUrl={url}
      clientFirstName={clientFirstName}
      sessionType={sessionType}
      phrase={phrase}
    />
  );
}

function PreviewInviteDialog({
  invite,
  onClose,
}: {
  invite: Invite;
  onClose: () => void;
}) {
  const url = useMediaPhotoUrl(invite.media_item_id);
  const firstName = (invite.client_label ?? "").trim().split(/\s+/)[0] || null;
  return (
    <div
      className="fixed inset-0 z-[100] bg-black/70 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-md max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3 border-b border-neutral-200">
          <h3 className="font-serif text-lg">Arte do convite</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-neutral-500 hover:text-ink"
          >
            <X size={18} />
          </button>
        </div>
        <div className="p-6 bg-neutral-100">
          <InvitationArtCard
            photoUrl={url}
            clientFirstName={firstName}
            sessionType={invite.session_type}
            phrase={invite.phrase_text}
          />
        </div>

        <div className="px-5 py-3 border-t border-neutral-200 text-[11px] text-neutral-500">
          Esta é a arte que o cliente verá ao abrir o link exclusivo.
        </div>
      </div>
    </div>
  );
}

