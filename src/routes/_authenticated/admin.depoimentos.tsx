import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { getMediaUrl, type MediaItem } from "@/lib/media";
import type { AdminTestimonial, TestimonialStatus } from "@/lib/testimonials";
import {
  Check,
  X,
  Star,
  StarOff,
  RotateCcw,
  Image as ImageIcon,
  Trash2,
  Search,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/depoimentos")({
  component: DepoimentosPage,
});

type Tab = "pending" | "approved" | "rejected";

function DepoimentosPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>("pending");
  const [pickingFor, setPickingFor] = useState<AdminTestimonial | null>(null);

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["admin-testimonials"],
    queryFn: async (): Promise<AdminTestimonial[]> => {
      const { data, error } = await supabase
        .from("testimonials")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as AdminTestimonial[];
    },
  });

  const filtered = items.filter((i) => i.status === tab);

  const update = useMutation({
    mutationFn: async ({
      id,
      patch,
    }: {
      id: string;
      patch: Partial<AdminTestimonial>;
    }) => {
      const { data, error } = await supabase
        .from("testimonials")
        .update(patch)
        .eq("id", id)
        .select("id,status,media_item_id,featured,approved_at");
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error(
          "Nenhuma linha atualizada. Verifique se você está autenticado como administrador.",
        );
      }
      return data;
    },
    onSuccess: async (_data, vars) => {
      await qc.invalidateQueries({ queryKey: ["admin-testimonials"] });
      if (vars.patch.status === "approved") toast.success("Depoimento aprovado.");
      else if (vars.patch.status === "rejected") toast.success("Depoimento rejeitado.");
      else if (vars.patch.status === "pending") toast.success("Depoimento reaberto.");
      else if (vars.patch.media_item_id === null) toast.success("Foto removida.");
      else if (vars.patch.media_item_id) toast.success("Foto associada.");
      else if (typeof vars.patch.featured === "boolean")
        toast.success(vars.patch.featured ? "Marcado como destaque." : "Destaque removido.");
      else toast.success("Depoimento atualizado.");
    },
    onError: (err: Error) => {
      toast.error(err.message || "Não foi possível atualizar o depoimento.");
    },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("testimonials").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["admin-testimonials"] });
      toast.success("Depoimento excluído.");
    },
    onError: (err: Error) =>
      toast.error(err.message || "Não foi possível excluir o depoimento."),
  });

  const pendingId = update.isPending
    ? (update.variables?.id ?? null)
    : remove.isPending
      ? (remove.variables ?? null)
      : null;

  function approve(t: AdminTestimonial) {
    update.mutate({ id: t.id, patch: { status: "approved", approved_at: new Date().toISOString() } });
  }
  function reject(t: AdminTestimonial) {
    update.mutate({ id: t.id, patch: { status: "rejected", approved_at: null } });
  }
  function reopen(t: AdminTestimonial) {
    update.mutate({ id: t.id, patch: { status: "pending", featured: false } });
  }
  function toggleFeatured(t: AdminTestimonial) {
    if (!t.featured && !t.consent_to_publish) {
      toast.error("Cliente não autorizou publicação — não é possível destacar.");
      return;
    }
    update.mutate({ id: t.id, patch: { featured: !t.featured } });
  }
  function setOrder(t: AdminTestimonial, order: number) {
    update.mutate({ id: t.id, patch: { display_order: order } });
  }
  function attachMedia(t: AdminTestimonial, mediaId: string | null) {
    return update.mutateAsync({ id: t.id, patch: { media_item_id: mediaId } });
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-2 gap-4 flex-wrap">
        <div>
          <h1 className="font-serif text-3xl">Depoimentos</h1>
          <p className="text-neutral-600 mt-1">
            Revise, aprove e destaque as histórias enviadas pelos clientes.
          </p>
        </div>
      </div>

      <div className="mt-6 flex gap-2 border-b border-neutral-200">
        {(
          [
            { k: "pending", label: `Pendentes (${items.filter((i) => i.status === "pending").length})` },
            { k: "approved", label: `Publicáveis (${items.filter((i) => i.status === "approved").length})` },
            { k: "rejected", label: `Rejeitados (${items.filter((i) => i.status === "rejected").length})` },
          ] as { k: Tab; label: string }[]
        ).map((t) => (
          <button
            type="button"
            key={t.k}
            onClick={() => setTab(t.k)}
            className={`px-4 py-2 text-xs tracking-[0.22em] uppercase transition -mb-px border-b-2 ${
              tab === t.k
                ? "border-gold text-ink"
                : "border-transparent text-neutral-500 hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <p className="mt-6 text-xs text-neutral-500 bg-neutral-100 p-3 border-l-2 border-gold">
        Prefira correções mínimas de ortografia, pontuação ou remoção de dados pessoais.
        Não altere o sentido da experiência relatada pelo cliente.
      </p>

      {isLoading ? (
        <p className="mt-10 text-neutral-500">Carregando...</p>
      ) : filtered.length === 0 ? (
        <p className="mt-10 text-neutral-500">Nenhum depoimento nesta aba.</p>
      ) : (
        <div className="mt-6 space-y-4">
          {filtered.map((t) => (
            <Row
              key={t.id}
              t={t}
              busy={pendingId === t.id}
              onApprove={() => approve(t)}
              onReject={() => reject(t)}
              onReopen={() => reopen(t)}
              onToggleFeatured={() => toggleFeatured(t)}
              onOrderChange={(n) => setOrder(t, n)}
              onPickMedia={() => {
                setPickingFor(t);
              }}
              onDetachMedia={() => attachMedia(t, null)}
              onDelete={() => {
                if (confirm("Excluir este depoimento definitivamente?")) remove.mutate(t.id);
              }}
              onEdit={(patch) => update.mutate({ id: t.id, patch })}
            />
          ))}
        </div>
      )}

      {pickingFor && (
        <MediaPicker
          currentId={pickingFor.media_item_id}
          isSaving={
            update.isPending &&
            update.variables?.id === pickingFor.id &&
            Object.prototype.hasOwnProperty.call(update.variables.patch, "media_item_id")
          }
          onPick={async (id) => {
            try {
              await attachMedia(pickingFor, id);
              setPickingFor(null);
            } catch {
              // onError already shows the exact backend message; keep the picker open.
            }
          }}
          onClose={() => setPickingFor(null)}
        />
      )}
    </div>
  );
}

function Row({
  t,
  busy,
  onApprove,
  onReject,
  onReopen,
  onToggleFeatured,
  onOrderChange,
  onPickMedia,
  onDetachMedia,
  onDelete,
  onEdit,
}: {
  t: AdminTestimonial;
  busy: boolean;
  onApprove: () => void;
  onReject: () => void;
  onReopen: () => void;
  onToggleFeatured: () => void;
  onOrderChange: (n: number) => void;
  onPickMedia: () => void;
  onDetachMedia: () => void;
  onDelete: () => void;
  onEdit: (patch: Partial<AdminTestimonial>) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(t.testimonial_text);
  const [publicName, setPublicName] = useState(t.public_name);
  const [notes, setNotes] = useState(t.admin_notes ?? "");

  const [thumb, setThumb] = useState<string | null>(null);
  useEffect(() => {
    (async () => {
      if (!t.media_item_id) {
        setThumb(null);
        return;
      }
      const { data } = await supabase
        .from("media_items")
        .select("watermarked_path, storage_path")
        .eq("id", t.media_item_id)
        .maybeSingle();
      const p = data?.watermarked_path ?? data?.storage_path;
      if (p) setThumb(await getMediaUrl(p));
    })();
  }, [t.media_item_id]);

  return (
    <article className="bg-white border border-neutral-200 p-5 md:p-6">
      <div className="flex flex-col lg:flex-row gap-6">
        <div className="lg:w-40 shrink-0">
          {thumb ? (
            <img
              src={thumb}
              alt=""
              className="w-full aspect-[4/5] object-cover border border-neutral-200"
            />
          ) : (
            <div className="w-full aspect-[4/5] border border-dashed border-neutral-300 flex items-center justify-center text-neutral-400 text-xs">
              Sem foto
            </div>
          )}
          <div className="mt-2 flex flex-col gap-2">
            <button
              type="button"
              onClick={onPickMedia}
              disabled={busy}
              className="text-xs px-3 py-2 border border-neutral-300 hover:border-gold hover:text-gold inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ImageIcon size={12} /> {t.media_item_id ? "Trocar foto" : "Associar foto"}
            </button>
            {t.media_item_id && (
              <button
                type="button"
                onClick={onDetachMedia}
                disabled={busy}
                className="text-xs px-3 py-2 border border-neutral-300 hover:border-red-400 hover:text-red-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Remover foto
              </button>
            )}
            {!t.consent_to_use_photo && (
              <p className="text-[10px] leading-snug text-amber-700 bg-amber-50 border border-amber-200 p-2">
                Cliente NÃO autorizou uso de imagem — a foto ficará oculta no site.
              </p>
            )}
          </div>
        </div>


        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <StatusBadge status={t.status} />
            {t.featured && (
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-gold/20 text-ink border border-gold/40">
                <Star size={12} /> Destaque
              </span>
            )}
            <span className="text-neutral-500">
              {new Date(t.created_at).toLocaleDateString("pt-BR")}
            </span>
          </div>

          <div className="mt-3 grid sm:grid-cols-2 gap-x-6 gap-y-1 text-sm">
            <p>
              <span className="text-neutral-500">Nome real:</span>{" "}
              <strong>{t.client_name}</strong>
            </p>
            <p>
              <span className="text-neutral-500">Nome público:</span> {t.public_name}
            </p>
            <p>
              <span className="text-neutral-500">Ensaio:</span> {t.session_type}
            </p>
            <p>
              <span className="text-neutral-500">Consentimento texto:</span>{" "}
              {t.consent_to_publish ? "Sim" : "Não"} · <span className="text-neutral-500">imagem:</span>{" "}
              {t.consent_to_use_photo ? "Sim" : "Não"}
            </p>
          </div>

          {editing ? (
            <div className="mt-4 space-y-3">
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={5}
                maxLength={2000}
                className="w-full border border-neutral-300 p-3 text-sm"
              />
              <input
                value={publicName}
                onChange={(e) => setPublicName(e.target.value)}
                maxLength={80}
                placeholder="Nome público"
                className="w-full border border-neutral-300 p-2 text-sm"
              />
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                placeholder="Notas internas (não aparecem no site)"
                className="w-full border border-neutral-300 p-2 text-sm"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onEdit({
                      testimonial_text: text.trim(),
                      public_name: publicName.trim() || t.public_name,
                      admin_notes: notes.trim() || null,
                    });
                    setEditing(false);
                  }}
                  className="text-xs px-4 py-2 bg-ink text-cream hover:bg-gold hover:text-ink"
                >
                  Salvar edição
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    setText(t.testimonial_text);
                    setPublicName(t.public_name);
                    setNotes(t.admin_notes ?? "");
                  }}
                  className="text-xs px-4 py-2 border border-neutral-300"
                >
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <>
              <p className="mt-4 text-sm leading-relaxed whitespace-pre-line text-neutral-800 border-l-2 border-gold/60 pl-4">
                {t.testimonial_text}
              </p>
              {t.admin_notes && (
                <p className="mt-3 text-xs text-neutral-500 italic">
                  Notas internas: {t.admin_notes}
                </p>
              )}
            </>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {t.status === "pending" && (
              <>
                <button
                  type="button"
                  onClick={onApprove}
                  disabled={busy}
                  className="text-xs px-3 py-2 bg-emerald-600 text-white hover:bg-emerald-700 inline-flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <Check size={12} /> {busy ? "Aprovando..." : "Aprovar"}
                </button>
                <button
                  type="button"
                  onClick={onReject}
                  disabled={busy}
                  className="text-xs px-3 py-2 bg-neutral-700 text-white hover:bg-neutral-800 inline-flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <X size={12} /> {busy ? "Rejeitando..." : "Rejeitar"}
                </button>
              </>
            )}
            {t.status === "approved" && (
              <>
                <button
                  type="button"
                  onClick={onToggleFeatured}
                  disabled={busy}
                  className={`text-xs px-3 py-2 inline-flex items-center gap-2 border disabled:opacity-60 disabled:cursor-not-allowed ${
                    t.featured
                      ? "border-gold bg-gold/10 text-ink"
                      : "border-neutral-300 hover:border-gold"
                  }`}
                >
                  {t.featured ? <StarOff size={12} /> : <Star size={12} />}
                  {t.featured ? "Remover destaque" : "Destacar na Home"}
                </button>
                <label className="text-xs flex items-center gap-2">
                  Ordem:
                  <input
                    type="number"
                    defaultValue={t.display_order}
                    disabled={busy}
                    onBlur={(e) => {
                      const n = parseInt(e.target.value || "0", 10);
                      if (!Number.isNaN(n) && n !== t.display_order) onOrderChange(n);
                    }}
                    className="w-16 border border-neutral-300 px-2 py-1 disabled:opacity-60"
                  />
                </label>
                <button
                  type="button"
                  onClick={onReopen}
                  disabled={busy}
                  className="text-xs px-3 py-2 border border-neutral-300 inline-flex items-center gap-2 hover:border-gold disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <RotateCcw size={12} /> Voltar para pendente
                </button>
              </>
            )}
            {t.status === "rejected" && (
              <button
                type="button"
                onClick={onReopen}
                disabled={busy}
                className="text-xs px-3 py-2 border border-neutral-300 inline-flex items-center gap-2 hover:border-gold disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <RotateCcw size={12} /> Reabrir
              </button>
            )}
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className="text-xs px-3 py-2 border border-neutral-300 hover:border-gold"
            >
              {editing ? "Fechar edição" : "Editar"}
            </button>
            <button
              type="button"
              onClick={onDelete}
              disabled={busy}
              className="ml-auto text-xs px-3 py-2 border border-red-200 text-red-600 hover:bg-red-50 inline-flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Trash2 size={12} /> Excluir
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

function StatusBadge({ status }: { status: TestimonialStatus }) {
  const map: Record<TestimonialStatus, { label: string; cls: string }> = {
    pending: { label: "Pendente", cls: "bg-amber-100 text-amber-800 border-amber-300" },
    approved: { label: "Aprovado", cls: "bg-emerald-100 text-emerald-800 border-emerald-300" },
    rejected: { label: "Rejeitado", cls: "bg-neutral-200 text-neutral-700 border-neutral-300" },
  };
  const s = map[status];
  return (
    <span className={`px-2 py-1 border text-[11px] tracking-[0.18em] uppercase ${s.cls}`}>
      {s.label}
    </span>
  );
}

function MediaPicker({
  currentId,
  isSaving,
  onPick,
  onClose,
}: {
  currentId: string | null;
  isSaving: boolean;
  onPick: (id: string) => void | Promise<void>;
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");
  const [urls, setUrls] = useState<Record<string, string>>({});

  const {
    data: items = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["admin-media-picker"],
    queryFn: async (): Promise<MediaItem[]> => {
      const { data, error } = await supabase
        .from("media_items")
        .select("*")
        .eq("is_active", true)
        .order("category")
        .order("position");
      if (error) throw error;
      return (data ?? []) as MediaItem[];
    },
  });

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    if (!s) return items;
    return items.filter((m) =>
      `${m.title} ${m.alt_text} ${m.category}`.toLowerCase().includes(s),
    );
  }, [items, search]);

  const visible = useMemo(() => filtered.slice(0, 60), [filtered]);
  const visibleKey = useMemo(
    () => visible.map((m) => `${m.id}:${m.storage_path}`).join("|"),
    [visible],
  );
  useEffect(() => {
    if (visible.length === 0) return;
    let cancelled = false;
    (async () => {
      const entries = await Promise.all(
        visible.map(async (m) => [m.id, (await getMediaUrl(m.storage_path)) ?? ""] as const),
      );
      if (!cancelled) setUrls(Object.fromEntries(entries));
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleKey]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
      onClick={() => {
        if (!isSaving) onClose();
      }}
      aria-modal="true"
      role="dialog"
    >
      <div
        className="bg-white w-full max-w-4xl max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b border-neutral-200 flex items-center gap-3">
          <Search size={16} className="text-neutral-500" />
          <input
            autoFocus
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por título, alt ou categoria"
            className="flex-1 outline-none text-sm"
          />
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="text-neutral-500 hover:text-ink disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Fechar seletor de fotos"
          >
            <X size={18} />
          </button>
        </div>
        <div className="p-4 overflow-auto">
          <p className="text-xs text-neutral-500 mb-3">
            {isSaving
              ? "Associando foto ao depoimento..."
              : "Associação usa a biblioteca central — nenhum arquivo é duplicado."}
          </p>
          {isLoading && (
            <p className="text-neutral-500 text-sm py-10 text-center">Carregando biblioteca...</p>
          )}
          {error && (
            <p className="text-red-600 text-sm py-10 text-center">
              Não foi possível carregar a biblioteca: {(error as Error).message}
            </p>
          )}
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
            {visible.map((m) => (
              <button
                type="button"
                key={m.id}
                onClick={() => {
                  void onPick(m.id);
                }}
                disabled={isSaving}
                aria-label={`Associar foto: ${m.title || m.alt_text}`}
                className={`relative aspect-square overflow-hidden border ${
                  currentId === m.id ? "border-gold ring-2 ring-gold" : "border-neutral-200 hover:border-gold"
                } disabled:opacity-60 disabled:cursor-wait`}
                title={`${m.title || m.alt_text} (${m.category})`}
              >
                {urls[m.id] ? (
                  <img src={urls[m.id]} alt={m.alt_text} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-neutral-100" />
                )}
              </button>
            ))}
          </div>
            {!isLoading && !error && filtered.length === 0 && (
            <p className="text-neutral-500 text-sm py-10 text-center">Nenhuma foto encontrada.</p>
          )}
        </div>
      </div>
    </div>
  );
}
