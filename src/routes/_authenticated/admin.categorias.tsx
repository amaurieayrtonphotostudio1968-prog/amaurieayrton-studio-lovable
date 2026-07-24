import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Plus, Pencil, Trash2, ArrowUp, ArrowDown, Eye, EyeOff, X, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  GALLERY_CATEGORIES_QUERY_KEY,
  GALLERY_CATEGORIES_PUBLIC_QUERY_KEY,
  fetchAllGalleryCategories,
  toCategorySlug,
  type GalleryCategory,
} from "@/lib/gallery-categories";

export const Route = createFileRoute("/_authenticated/admin/categorias")({
  component: CategoriasPage,
  head: () => ({ meta: [{ title: "Categorias da Galeria — Amauri & Ayrton" }, { name: "robots", content: "noindex" }] }),
});

function CategoriasPage() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<GalleryCategory | null>(null);
  const [creating, setCreating] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const { data: categories = [], isLoading } = useQuery({
    queryKey: GALLERY_CATEGORIES_QUERY_KEY,
    queryFn: fetchAllGalleryCategories,
  });

  // Contagem de fotos por categoria (todas as ativas, para bloqueio de exclusão).
  const { data: counts = {} } = useQuery({
    queryKey: ["gallery-categories-counts"],
    queryFn: async (): Promise<Record<string, number>> => {
      const { data, error } = await supabase.from("media_items").select("category").eq("is_active", true);
      if (error) throw error;
      const out: Record<string, number> = {};
      for (const row of data ?? []) {
        const key = (row as { category: string }).category;
        out[key] = (out[key] ?? 0) + 1;
      }
      return out;
    },
  });

  function invalidateAll() {
    qc.invalidateQueries({ queryKey: GALLERY_CATEGORIES_QUERY_KEY });
    qc.invalidateQueries({ queryKey: GALLERY_CATEGORIES_PUBLIC_QUERY_KEY });
    qc.invalidateQueries({ queryKey: ["gallery-categories-counts"] });
  }

  const saveMutation = useMutation({
    mutationFn: async (input: { id?: string; name: string; slug: string; is_active: boolean; display_order: number }) => {
      if (input.id) {
        const { error } = await supabase
          .from("gallery_categories")
          .update({ name: input.name, slug: input.slug, is_active: input.is_active, display_order: input.display_order })
          .eq("id", input.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("gallery_categories").insert({
          name: input.name,
          slug: input.slug,
          is_active: input.is_active,
          display_order: input.display_order,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      setEditing(null);
      setCreating(false);
      invalidateAll();
      setMsg("Categoria salva.");
      setTimeout(() => setMsg(null), 2500);
    },
    onError: (e: Error) => setErr(e.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (patch: Partial<GalleryCategory> & { id: string }) => {
      const { id, ...rest } = patch;
      const { error } = await supabase.from("gallery_categories").update(rest).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => invalidateAll(),
    onError: (e: Error) => setErr(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (cat: GalleryCategory) => {
      const count = counts[cat.slug] ?? 0;
      if (count > 0) throw new Error(`bound-photos:${count}`);
      const { error } = await supabase.from("gallery_categories").delete().eq("id", cat.id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidateAll();
      setMsg("Categoria excluída.");
      setTimeout(() => setMsg(null), 2500);
    },
    onError: (e: Error) => {
      if (e.message.startsWith("bound-photos:")) {
        const n = e.message.split(":")[1];
        setErr(`Não é possível excluir: ${n} fotografia(s) vinculada(s). Altere a categoria dessas fotografias primeiro em Fotos.`);
      } else {
        setErr(e.message);
      }
    },
  });

  const sorted = useMemo(
    () => [...categories].sort((a, b) => a.display_order - b.display_order || a.name.localeCompare(b.name)),
    [categories],
  );

  function move(cat: GalleryCategory, dir: -1 | 1) {
    const idx = sorted.findIndex((c) => c.id === cat.id);
    const swap = sorted[idx + dir];
    if (!swap) return;
    updateMutation.mutate({ id: cat.id, display_order: swap.display_order });
    updateMutation.mutate({ id: swap.id, display_order: cat.display_order });
  }

  function confirmDelete(cat: GalleryCategory) {
    const count = counts[cat.slug] ?? 0;
    if (count > 0) {
      setErr(`Não é possível excluir "${cat.name}": ${count} fotografia(s) vinculada(s). Altere a categoria dessas fotografias primeiro em Fotos.`);
      return;
    }
    if (!confirm(`Excluir a categoria "${cat.name}"? Esta ação não pode ser desfeita.`)) return;
    setErr(null);
    deleteMutation.mutate(cat);
  }

  const maxOrder = sorted.reduce((m, c) => Math.max(m, c.display_order), 0);

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="font-serif text-3xl">Categorias da Galeria</h1>
          <p className="text-neutral-600 mt-2 max-w-2xl">
            Gerencie as categorias que organizam as fotografias no site. Somente categorias ativas e com pelo
            menos uma fotografia publicada aparecem como filtro na galeria pública.
          </p>
        </div>
        <button
          onClick={() => { setErr(null); setCreating(true); }}
          className="inline-flex items-center gap-2 bg-ink text-cream px-5 py-2.5 text-xs tracking-[0.22em] uppercase hover:bg-gold hover:text-ink transition"
        >
          <Plus size={14} /> Nova categoria
        </button>
      </div>

      {msg && <p className="text-sm text-emerald-700 mb-4">{msg}</p>}
      {err && (
        <div className="text-sm text-red-700 bg-red-50 border border-red-200 px-4 py-3 mb-4 flex items-start justify-between gap-3">
          <span>{err}</span>
          <button onClick={() => setErr(null)} className="text-red-700 hover:text-red-900"><X size={14} /></button>
        </div>
      )}

      {isLoading ? (
        <p className="text-neutral-500">Carregando categorias...</p>
      ) : sorted.length === 0 ? (
        <p className="text-neutral-500">Nenhuma categoria cadastrada.</p>
      ) : (
        <div className="bg-white border border-neutral-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-neutral-50 text-[11px] tracking-[0.2em] uppercase text-neutral-500">
              <tr>
                <th className="text-left px-4 py-3">Ordem</th>
                <th className="text-left px-4 py-3">Nome</th>
                <th className="text-left px-4 py-3">Slug</th>
                <th className="text-left px-4 py-3">Fotos</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-left px-4 py-3">Criada em</th>
                <th className="text-right px-4 py-3">Ações</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((c, i) => {
                const count = counts[c.slug] ?? 0;
                return (
                  <tr key={c.id} className="border-t border-neutral-200 hover:bg-neutral-50/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <span className="font-mono text-xs text-neutral-500 w-6">{c.display_order}</span>
                        <button onClick={() => move(c, -1)} disabled={i === 0}
                          className="p-1 border border-neutral-200 hover:bg-neutral-100 disabled:opacity-30 disabled:cursor-not-allowed">
                          <ArrowUp size={12} />
                        </button>
                        <button onClick={() => move(c, 1)} disabled={i === sorted.length - 1}
                          className="p-1 border border-neutral-200 hover:bg-neutral-100 disabled:opacity-30 disabled:cursor-not-allowed">
                          <ArrowDown size={12} />
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-medium">{c.name}</td>
                    <td className="px-4 py-3 font-mono text-xs text-neutral-600">{c.slug}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 border ${count > 0 ? "border-emerald-300 bg-emerald-50 text-emerald-800" : "border-neutral-200 bg-neutral-50 text-neutral-500"}`}>
                        {count}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => updateMutation.mutate({ id: c.id, is_active: !c.is_active })}
                        className={`inline-flex items-center gap-1 text-xs px-2 py-1 border transition ${c.is_active ? "border-emerald-300 text-emerald-800 bg-emerald-50 hover:bg-emerald-100" : "border-neutral-300 text-neutral-500 bg-neutral-50 hover:bg-neutral-100"}`}
                      >
                        {c.is_active ? <><Eye size={12} /> Ativa</> : <><EyeOff size={12} /> Inativa</>}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-xs text-neutral-500">
                      {new Date(c.created_at).toLocaleDateString("pt-BR")}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => { setErr(null); setEditing(c); }}
                          className="p-1.5 border border-neutral-300 hover:bg-neutral-100" title="Editar">
                          <Pencil size={14} />
                        </button>
                        <button onClick={() => confirmDelete(c)}
                          disabled={count > 0}
                          title={count > 0 ? `Bloqueado — ${count} foto(s) vinculada(s)` : "Excluir"}
                          className="p-1.5 border border-red-300 text-red-600 hover:bg-red-50 disabled:opacity-30 disabled:cursor-not-allowed">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {(creating || editing) && (
        <CategoryModal
          initial={editing}
          nextOrder={maxOrder + 1}
          existingSlugs={sorted.map((c) => c.slug).filter((s) => s !== editing?.slug)}
          onClose={() => { setCreating(false); setEditing(null); }}
          onSave={async (input) => {
            setErr(null);
            await saveMutation.mutateAsync({ ...input, id: editing?.id });
          }}
        />
      )}
    </div>
  );
}

function CategoryModal({
  initial,
  nextOrder,
  existingSlugs,
  onClose,
  onSave,
}: {
  initial: GalleryCategory | null;
  nextOrder: number;
  existingSlugs: string[];
  onClose: () => void;
  onSave: (input: { name: string; slug: string; is_active: boolean; display_order: number }) => Promise<void>;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!!initial);
  const [isActive, setIsActive] = useState(initial?.is_active ?? true);
  const [displayOrder, setDisplayOrder] = useState(initial?.display_order ?? nextOrder);
  const [saving, setSaving] = useState(false);
  const [localErr, setLocalErr] = useState<string | null>(null);

  const effectiveSlug = slugTouched ? toCategorySlug(slug) : toCategorySlug(name);

  async function submit() {
    setLocalErr(null);
    if (!name.trim()) { setLocalErr("Informe o nome da categoria."); return; }
    if (!effectiveSlug) { setLocalErr("Slug inválido."); return; }
    if (existingSlugs.includes(effectiveSlug)) {
      setLocalErr(`Já existe uma categoria com o slug "${effectiveSlug}".`);
      return;
    }
    setSaving(true);
    try {
      await onSave({ name: name.trim(), slug: effectiveSlug, is_active: isActive, display_order: displayOrder });
    } catch (e) {
      setLocalErr((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white max-w-lg w-full" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-neutral-200">
          <h2 className="font-serif text-xl">{initial ? "Editar categoria" : "Nova categoria"}</h2>
          <button onClick={onClose} className="p-1 hover:bg-neutral-100"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <label className="block text-[11px] tracking-[0.2em] uppercase text-neutral-500 mb-2">Nome</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Gestante"
              className="w-full border border-neutral-300 px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-[11px] tracking-[0.2em] uppercase text-neutral-500 mb-2">Slug (gerado automaticamente)</label>
            <input
              value={slugTouched ? slug : effectiveSlug}
              onChange={(e) => { setSlugTouched(true); setSlug(e.target.value); }}
              className="w-full border border-neutral-300 px-3 py-2 font-mono text-sm"
            />
            <p className="text-xs text-neutral-500 mt-1">Usado como identificador técnico. Aceita apenas letras minúsculas, números e hifens.</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] tracking-[0.2em] uppercase text-neutral-500 mb-2">Ordem de exibição</label>
              <input
                type="number"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(Number(e.target.value))}
                className="w-full border border-neutral-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-[11px] tracking-[0.2em] uppercase text-neutral-500 mb-2">Status</label>
              <label className="flex items-center gap-2 text-sm mt-2">
                <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
                Ativa
              </label>
            </div>
          </div>
          {localErr && <p className="text-sm text-red-600">{localErr}</p>}
        </div>
        <div className="p-5 border-t border-neutral-200 flex justify-end gap-3">
          <button onClick={onClose} className="px-5 py-2.5 text-xs tracking-[0.22em] uppercase border border-neutral-300 hover:bg-neutral-100">
            Cancelar
          </button>
          <button
            onClick={submit}
            disabled={saving}
            className="inline-flex items-center gap-2 bg-ink text-cream px-5 py-2.5 text-xs tracking-[0.22em] uppercase hover:bg-gold hover:text-ink disabled:opacity-40"
          >
            <Check size={14} /> {saving ? "Salvando..." : "Salvar"}
          </button>
        </div>
      </div>
    </div>
  );
}
