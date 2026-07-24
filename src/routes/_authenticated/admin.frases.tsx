import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Trash2, Check, X, Pencil } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  PHRASE_CATEGORIES,
  type PhraseCategory,
} from "@/lib/invitationPhrases";

export const Route = createFileRoute("/_authenticated/admin/frases")({
  component: PhrasesPage,
});

// Alias tipado como any até que os types do Supabase sejam regenerados
// para incluir a tabela `invitation_phrases`.
const db = supabase as unknown as {
  from: (t: string) => {
    select: (...args: unknown[]) => any;
    insert: (v: unknown) => any;
    update: (v: unknown) => any;
    delete: () => any;
  };
};


type Phrase = {
  id: string;
  text: string;
  category: PhraseCategory;
  active: boolean;
  created_at: string;
  updated_at: string;
};

type Filter = "all" | "active" | "inactive" | PhraseCategory;

function PhrasesPage() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<Filter>("all");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Phrase | null>(null);

  const { data: phrases = [], isLoading } = useQuery({
    queryKey: ["admin-invitation-phrases"],
    queryFn: async (): Promise<Phrase[]> => {
      const { data, error } = await db
        .from("invitation_phrases")
        .select("*")
        .order("category", { ascending: true })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Phrase[];
    },
  });

  const toggleActive = useMutation({
    mutationFn: async (p: Phrase) => {
      const { error } = await db
        .from("invitation_phrases")
        .update({ active: !p.active })
        .eq("id", p.id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["admin-invitation-phrases"] });
    },
    onError: (e: Error) => toast.error(e.message || "Não foi possível atualizar."),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db
        .from("invitation_phrases")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["admin-invitation-phrases"] });
      toast.success("Frase excluída.");
    },
    onError: (e: Error) => toast.error(e.message || "Não foi possível excluir."),
  });

  const filtered = useMemo(() => {
    return phrases.filter((p) => {
      if (filter === "all") return true;
      if (filter === "active") return p.active;
      if (filter === "inactive") return !p.active;
      return p.category === filter;
    });
  }, [phrases, filter]);

  const counts = {
    all: phrases.length,
    active: phrases.filter((p) => p.active).length,
    inactive: phrases.filter((p) => !p.active).length,
  };

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl">Frases de convite</h1>
          <p className="text-neutral-600 mt-1 max-w-2xl">
            Biblioteca de frases emocionais que aparecem na arte do convite de
            depoimento. Cadastre variações por tipo de ensaio para personalizar
            cada envio.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="inline-flex items-center gap-2 bg-ink text-cream px-5 py-3 text-xs tracking-[0.22em] uppercase hover:bg-gold hover:text-ink transition"
        >
          <Plus size={14} /> Nova frase
        </button>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-neutral-200">
        {(
          [
            { k: "all" as Filter, label: `Todas (${counts.all})` },
            { k: "active" as Filter, label: `Ativas (${counts.active})` },
            { k: "inactive" as Filter, label: `Inativas (${counts.inactive})` },
          ] as { k: Filter; label: string }[]
        )
          .concat(
            PHRASE_CATEGORIES.map((c) => ({ k: c as Filter, label: c })),
          )
          .map((t) => (
            <button
              type="button"
              key={String(t.k)}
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
        <p className="mt-10 text-neutral-500">
          Nenhuma frase cadastrada nesta seleção.
        </p>
      ) : (
        <ul className="mt-6 space-y-3">
          {filtered.map((p) => (
            <li
              key={p.id}
              className="bg-white border border-neutral-200 p-4 md:p-5"
            >
              <div className="flex flex-wrap items-start gap-4 justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs mb-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-gold/40 text-gold bg-gold/5">
                      {p.category}
                    </span>
                    {p.active ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-emerald-200 bg-emerald-50 text-emerald-700">
                        <Check size={12} /> Ativa
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-neutral-300 bg-neutral-100 text-neutral-600">
                        <X size={12} /> Inativa
                      </span>
                    )}
                  </div>
                  <p className="font-serif italic text-lg text-ink">
                    &ldquo;{p.text}&rdquo;
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleActive.mutate(p)}
                    className="text-xs px-3 py-2 border border-neutral-300 inline-flex items-center gap-2 hover:border-gold hover:text-gold"
                  >
                    {p.active ? "Desativar" : "Ativar"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(p)}
                    className="text-xs px-3 py-2 border border-neutral-300 inline-flex items-center gap-2 hover:border-gold hover:text-gold"
                  >
                    <Pencil size={12} /> Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm("Excluir esta frase?")) remove.mutate(p.id);
                    }}
                    className="text-xs px-3 py-2 border border-neutral-300 inline-flex items-center gap-2 hover:border-red-400 hover:text-red-600"
                  >
                    <Trash2 size={12} /> Excluir
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {creating && (
        <PhraseDialog
          onClose={() => setCreating(false)}
          onSaved={async () => {
            setCreating(false);
            await qc.invalidateQueries({
              queryKey: ["admin-invitation-phrases"],
            });
          }}
        />
      )}
      {editing && (
        <PhraseDialog
          phrase={editing}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await qc.invalidateQueries({
              queryKey: ["admin-invitation-phrases"],
            });
          }}
        />
      )}
    </div>
  );
}

function PhraseDialog({
  phrase,
  onClose,
  onSaved,
}: {
  phrase?: Phrase;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [text, setText] = useState(phrase?.text ?? "");
  const [category, setCategory] = useState<PhraseCategory>(
    phrase?.category ?? "Geral",
  );
  const [active, setActive] = useState<boolean>(phrase?.active ?? true);
  const [saving, setSaving] = useState(false);

  async function submit() {
    const trimmed = text.trim();
    if (trimmed.length < 4) {
      toast.error("A frase precisa ter ao menos 4 caracteres.");
      return;
    }
    if (trimmed.length > 300) {
      toast.error("A frase é muito longa (máx. 300 caracteres).");
      return;
    }
    setSaving(true);
    try {
      if (phrase) {
        const { error } = await db
          .from("invitation_phrases")
          .update({ text: trimmed, category, active })
          .eq("id", phrase.id);
        if (error) throw error;
        toast.success("Frase atualizada.");
      } else {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        const { error } = await db
          .from("invitation_phrases")
          .insert({
            text: trimmed,
            category,
            active,
            created_by: user?.id ?? null,
          });
        if (error) throw error;
        toast.success("Frase criada.");
      }
      onSaved();
    } catch (e) {
      toast.error((e as Error).message || "Não foi possível salvar.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-lg">
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
          <h2 className="font-serif text-xl">
            {phrase ? "Editar frase" : "Nova frase"}
          </h2>
          <button
            onClick={onClose}
            className="text-neutral-500 hover:text-ink"
            aria-label="Fechar"
          >
            <X size={18} />
          </button>
        </div>
        <div className="p-6 space-y-5">
          <label className="block text-xs tracking-[0.2em] uppercase text-neutral-500">
            Texto da frase *
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={3}
              maxLength={300}
              placeholder="Ex: Você faz parte da nossa história."
              className="mt-2 w-full border border-neutral-300 px-3 py-2 text-sm text-ink normal-case tracking-normal font-serif italic"
            />
            <span className="mt-1 block text-[10px] text-neutral-400 normal-case tracking-normal">
              {text.trim().length}/300
            </span>
          </label>
          <label className="block text-xs tracking-[0.2em] uppercase text-neutral-500">
            Categoria *
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as PhraseCategory)}
              className="mt-2 w-full border border-neutral-300 px-3 py-2 text-sm text-ink normal-case tracking-normal bg-white"
            >
              {PHRASE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
            />
            Frase ativa (disponível na seleção de convites)
          </label>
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
            {saving ? "Salvando..." : phrase ? "Salvar" : "Criar frase"}
          </button>
        </div>
      </div>
    </div>
  );
}
