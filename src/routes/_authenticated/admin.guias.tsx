import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  GUIDE_CATEGORIES,
  ACCEPTED_COVER_TYPES,
  ACCEPTED_PDF_TYPE,
  MAX_PDF_MB,
  MAX_COVER_MB,
  COVER_BUCKET,
  PDF_BUCKET,
  getCoverUrl,
  slugify,
  type Guide,
} from "@/lib/guides";
import { getAllGuideStats, type GuideStatsRow } from "@/lib/admin-guide-stats.functions";
import {
  Plus, Trash2, Star, StarOff, Eye, EyeOff, ArrowUp, ArrowDown, X,
  FileText, Image as ImageIcon, Upload, Pencil, Lock, Zap, BarChart3,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/guias")({
  component: AdminGuiasPage,
});

type FormState = {
  title: string;
  slug: string;
  category: string;
  short_description: string;
  full_description: string;
  page_count: string;
  featured: boolean;
  active: boolean;
  sort_order: string;
  unlock_mode: "direct" | "social";
  require_instagram: boolean;
  require_post: boolean;
  require_share: boolean;
  require_confirm: boolean;
  instagram_url: string;
  post_url: string;
  share_url: string;
  share_message: string;
  show_public_counter: boolean;
};

const emptyForm: FormState = {
  title: "",
  slug: "",
  category: "gestante",
  short_description: "",
  full_description: "",
  page_count: "",
  featured: false,
  active: true,
  sort_order: "0",
  unlock_mode: "direct",
  require_instagram: false,
  require_post: false,
  require_share: false,
  require_confirm: true,
  instagram_url: "",
  post_url: "",
  share_url: "",
  share_message: "",
  show_public_counter: false,
};

function AdminGuiasPage() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Guide | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: guides = [], isLoading } = useQuery({
    queryKey: ["admin-guides"],
    queryFn: async (): Promise<Guide[]> => {
      const { data, error } = await supabase
        .from("guides")
        .select("*")
        .order("sort_order")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Guide[];
    },
  });

  // Admin-only aggregated stats. Fetched separately from the guides list so
  // the guides list itself keeps its current shape/RLS story.
  const { data: statsMap = {} } = useQuery<Record<string, GuideStatsRow>>({
    queryKey: ["admin-guide-stats"],
    queryFn: () => getAllGuideStats(),
    staleTime: 30_000,
  });

  const [covers, setCovers] = useState<Record<string, string>>({});
  useEffect(() => {
    (async () => {
      const entries = await Promise.all(
        guides.map(async (g) => [g.id, (await getCoverUrl(g.cover_path)) ?? ""] as const),
      );
      setCovers(Object.fromEntries(entries));
    })();
  }, [guides]);

  const updateGuide = useMutation({
    mutationFn: async (patch: Partial<Guide> & { id: string }) => {
      const { id, ...rest } = patch;
      const { error } = await supabase.from("guides").update(rest).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-guides"] }),
  });

  const deleteGuide = useMutation({
    mutationFn: async (g: Guide) => {
      const paths: { bucket: string; path: string }[] = [];
      if (g.cover_path) paths.push({ bucket: COVER_BUCKET, path: g.cover_path });
      if (g.pdf_path) paths.push({ bucket: PDF_BUCKET, path: g.pdf_path });
      for (const p of paths) {
        await supabase.storage.from(p.bucket).remove([p.path]);
      }
      const { error } = await supabase.from("guides").delete().eq("id", g.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-guides"] }),
  });

  function move(g: Guide, dir: -1 | 1) {
    const sorted = [...guides].sort((a, b) => a.sort_order - b.sort_order);
    const idx = sorted.findIndex((x) => x.id === g.id);
    const swap = sorted[idx + dir];
    if (!swap) return;
    updateGuide.mutate({ id: g.id, sort_order: swap.sort_order });
    updateGuide.mutate({ id: swap.id, sort_order: g.sort_order });
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-serif text-3xl mb-1">Gerenciar Guias</h1>
          <p className="text-neutral-600">Envie, edite e publique os guias em PDF do site.</p>
        </div>
        <button
          onClick={() => { setCreating(true); setEditing(null); }}
          className="inline-flex items-center gap-2 bg-ink text-cream px-5 py-2.5 text-xs tracking-[0.22em] uppercase hover:bg-gold hover:text-ink transition"
        >
          <Plus size={14} /> Novo guia
        </button>
      </div>

      {error && <p className="mb-4 text-sm text-red-600 bg-red-50 border border-red-200 p-3">{error}</p>}

      {isLoading ? (
        <p className="text-neutral-500 py-16 text-center">Carregando...</p>
      ) : guides.length === 0 ? (
        <div className="bg-white border border-dashed border-neutral-300 py-20 text-center">
          <FileText size={32} className="mx-auto text-neutral-400 mb-3" />
          <p className="text-neutral-600 mb-4">Nenhum guia cadastrado ainda.</p>
          <button
            onClick={() => setCreating(true)}
            className="inline-flex items-center gap-2 bg-ink text-cream px-5 py-2.5 text-xs tracking-[0.22em] uppercase hover:bg-gold hover:text-ink transition"
          >
            <Plus size={14} /> Criar primeiro guia
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {guides.map((g) => (
            <div key={g.id} className="bg-white border border-neutral-200">
              <div className="relative aspect-[4/5] bg-neutral-100 overflow-hidden">
                {covers[g.id] ? (
                  <img src={covers[g.id]} alt={g.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-neutral-300">
                    <ImageIcon size={40} />
                  </div>
                )}
                {!g.active && (
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white text-xs tracking-[0.3em]">
                    INATIVO
                  </div>
                )}
                {g.featured && (
                  <span className="absolute top-2 left-2 bg-gold text-ink px-2 py-1 text-[10px] tracking-widest">
                    <Star size={10} className="inline mr-1" /> DESTAQUE
                  </span>
                )}
                {!g.pdf_path && (
                  <span className="absolute bottom-2 right-2 bg-red-600 text-white px-2 py-1 text-[10px] tracking-widest">
                    SEM PDF
                  </span>
                )}
              </div>
              <div className="p-4">
                <p className="text-[11px] tracking-[0.2em] uppercase text-neutral-500 mb-1">
                  {GUIDE_CATEGORIES.find((c) => c.key === g.category)?.label ?? g.category}
                </p>
                <p className="font-serif text-lg leading-tight truncate">{g.title}</p>
                <p className="text-xs text-neutral-500 mt-1">
                  Ordem: {g.sort_order} · Atualizado {new Date(g.updated_at).toLocaleDateString("pt-BR")}
                </p>
                <GuideStatsStrip stats={statsMap[g.id]} />
                <div className="flex flex-wrap gap-1 mt-3">
                  <button onClick={() => { setEditing(g); setCreating(false); }} title="Editar"
                    className="flex items-center gap-1 text-xs px-2 py-1 border border-neutral-300 hover:bg-neutral-100">
                    <Pencil size={12} /> Editar
                  </button>
                  <button onClick={() => updateGuide.mutate({ id: g.id, active: !g.active })}
                    title={g.active ? "Desativar" : "Ativar"}
                    className="p-1.5 border border-neutral-300 hover:bg-neutral-100">
                    {g.active ? <Eye size={14} /> : <EyeOff size={14} />}
                  </button>
                  <button onClick={() => updateGuide.mutate({ id: g.id, featured: !g.featured })} title="Destaque"
                    className="p-1.5 border border-neutral-300 hover:bg-neutral-100">
                    {g.featured ? <StarOff size={14} /> : <Star size={14} />}
                  </button>
                  <button onClick={() => move(g, -1)} title="Subir ordem" className="p-1.5 border border-neutral-300 hover:bg-neutral-100">
                    <ArrowUp size={14} />
                  </button>
                  <button onClick={() => move(g, 1)} title="Descer ordem" className="p-1.5 border border-neutral-300 hover:bg-neutral-100">
                    <ArrowDown size={14} />
                  </button>
                  <button onClick={() => { if (confirm(`Excluir "${g.title}"? Esta ação removerá o PDF e a capa permanentemente e não pode ser desfeita.`)) deleteGuide.mutate(g); }}
                    title="Excluir"
                    className="p-1.5 border border-red-300 text-red-600 hover:bg-red-50">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {(creating || editing) && (
        <GuideModal
          guide={editing}
          onClose={() => { setCreating(false); setEditing(null); setError(null); }}
          onSaved={() => {
            qc.invalidateQueries({ queryKey: ["admin-guides"] });
            setCreating(false); setEditing(null);
          }}
          onError={setError}
        />
      )}
    </div>
  );
}

function GuideModal({
  guide, onClose, onSaved, onError,
}: {
  guide: Guide | null;
  onClose: () => void;
  onSaved: () => void;
  onError: (m: string) => void;
}) {
  const [form, setForm] = useState<FormState>(guide ? {
    title: guide.title,
    slug: guide.slug,
    category: guide.category,
    short_description: guide.short_description,
    full_description: guide.full_description,
    page_count: guide.page_count?.toString() ?? "",
    featured: guide.featured,
    active: guide.active,
    sort_order: guide.sort_order.toString(),
    unlock_mode: guide.unlock_mode ?? "direct",
    require_instagram: guide.require_instagram ?? false,
    require_post: guide.require_post ?? false,
    require_share: guide.require_share ?? false,
    require_confirm: guide.require_confirm ?? true,
    instagram_url: guide.instagram_url ?? "",
    post_url: guide.post_url ?? "",
    share_url: guide.share_url ?? "",
    share_message: guide.share_message ?? "",
    show_public_counter: guide.show_public_counter ?? false,
  } : emptyForm);

  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [slugTouched, setSlugTouched] = useState(!!guide);

  useEffect(() => {
    if (guide?.cover_path) getCoverUrl(guide.cover_path).then(setCoverUrl);
  }, [guide]);

  useEffect(() => {
    if (coverFile) {
      const url = URL.createObjectURL(coverFile);
      setCoverUrl(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [coverFile]);

  function updateTitle(v: string) {
    setForm((f) => ({ ...f, title: v, slug: slugTouched ? f.slug : slugify(v) }));
  }

  async function uploadFile(bucket: string, file: File): Promise<string> {
    const ext = (file.name.split(".").pop() || "bin").toLowerCase();
    const path = `${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from(bucket).upload(path, file, {
      contentType: file.type, upsert: false,
    });
    if (error) throw new Error(`Falha ao enviar arquivo: ${error.message}`);
    return path;
  }

  async function handleSave() {
    if (!form.title.trim()) return onError("Informe um título.");
    if (!form.slug.trim()) return onError("Informe um slug.");
    if (!form.category) return onError("Selecione uma categoria.");
    if (!guide && !pdfFile) return onError("Anexe o arquivo PDF do guia.");
    if (pdfFile) {
      if (pdfFile.type !== ACCEPTED_PDF_TYPE) return onError("O arquivo do guia deve ser um PDF.");
      if (pdfFile.size > MAX_PDF_MB * 1024 * 1024) return onError(`O PDF deve ter no máximo ${MAX_PDF_MB} MB.`);
    }
    if (coverFile) {
      if (!ACCEPTED_COVER_TYPES.includes(coverFile.type)) return onError("A capa deve ser JPG, PNG ou WebP.");
      if (coverFile.size > MAX_COVER_MB * 1024 * 1024) return onError(`A capa deve ter no máximo ${MAX_COVER_MB} MB.`);
    }
    if (form.unlock_mode === "social") {
      const hasSocial = form.require_instagram || form.require_post || form.require_share;
      if (!hasSocial && !form.require_confirm) {
        return onError("Selecione ao menos uma ação de desbloqueio ou use o modo Download direto.");
      }
      if (form.require_confirm && !hasSocial) {
        return onError("Selecione pelo menos uma ação social antes de exigir confirmação.");
      }
      if (form.require_instagram && !form.instagram_url.trim()) {
        return onError("Informe a URL do Instagram (etapa obrigatória ativada).");
      }
      if (form.require_post && !form.post_url.trim()) {
        return onError("Informe a URL da publicação (etapa obrigatória ativada).");
      }
      if (form.require_share && !form.share_url.trim()) {
        return onError("Informe o link a compartilhar (etapa obrigatória ativada).");
      }
    }

    setSaving(true);
    onError("");
    try {
      let pdf_path = guide?.pdf_path ?? null;
      let cover_path = guide?.cover_path ?? null;

      if (pdfFile) {
        setProgress("Enviando PDF...");
        const newPath = await uploadFile(PDF_BUCKET, pdfFile);
        if (guide?.pdf_path) await supabase.storage.from(PDF_BUCKET).remove([guide.pdf_path]);
        pdf_path = newPath;
      }
      if (coverFile) {
        setProgress("Enviando capa...");
        const newPath = await uploadFile(COVER_BUCKET, coverFile);
        if (guide?.cover_path) await supabase.storage.from(COVER_BUCKET).remove([guide.cover_path]);
        cover_path = newPath;
      }

      setProgress("Salvando...");
      const payload = {
        title: form.title.trim(),
        slug: form.slug.trim(),
        category: form.category,
        short_description: form.short_description.trim(),
        full_description: form.full_description.trim(),
        page_count: form.page_count ? parseInt(form.page_count, 10) : null,
        featured: form.featured,
        active: form.active,
        sort_order: parseInt(form.sort_order, 10) || 0,
        pdf_path,
        cover_path,
        unlock_mode: form.unlock_mode,
        require_instagram: form.unlock_mode === "social" ? form.require_instagram : false,
        require_post: form.unlock_mode === "social" ? form.require_post : false,
        require_share: form.unlock_mode === "social" ? form.require_share : false,
        require_confirm: form.unlock_mode === "social" ? form.require_confirm : false,
        instagram_url: form.instagram_url.trim(),
        post_url: form.post_url.trim(),
        share_url: form.share_url.trim(),
        share_message: form.share_message.trim(),
        show_public_counter: form.show_public_counter,
      };

      if (guide) {
        const { error } = await supabase.from("guides").update(payload).eq("id", guide.id);
        if (error) throw error;
      } else {
        const { data: { user } } = await supabase.auth.getUser();
        const { error } = await supabase.from("guides").insert({ ...payload, created_by: user?.id ?? null });
        if (error) throw error;
      }
      onSaved();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Erro ao salvar guia.";
      onError(msg);
    } finally {
      setSaving(false);
      setProgress(null);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-start md:items-center justify-center p-4 overflow-y-auto" onClick={onClose}>
      <div className="bg-white max-w-3xl w-full my-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-neutral-200 sticky top-0 bg-white z-10">
          <h2 className="font-serif text-xl">{guide ? "Editar guia" : "Novo guia"}</h2>
          <button onClick={onClose} className="p-1 hover:bg-neutral-100"><X size={18} /></button>
        </div>

        <div className="p-5 grid md:grid-cols-2 gap-5">
          {/* Cover */}
          <div>
            <label className="block text-[11px] tracking-[0.2em] uppercase text-neutral-500 mb-2">Capa</label>
            <div className="aspect-[4/5] bg-neutral-100 border border-neutral-200 overflow-hidden mb-2">
              {coverUrl ? (
                <img src={coverUrl} alt="Capa" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-neutral-300">
                  <ImageIcon size={40} />
                </div>
              )}
            </div>
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer border border-neutral-300 px-3 py-2 hover:bg-neutral-100">
              <Upload size={12} /> {coverFile ? coverFile.name : (guide?.cover_path ? "Trocar capa" : "Enviar capa")}
              <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
                onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)} />
            </label>
            <p className="text-[11px] text-neutral-500 mt-2">JPG, PNG ou WebP · até {MAX_COVER_MB}MB</p>

            <div className="mt-6">
              <label className="block text-[11px] tracking-[0.2em] uppercase text-neutral-500 mb-2">Arquivo PDF</label>
              <label className="inline-flex items-center gap-2 text-xs cursor-pointer border border-neutral-300 px-3 py-2 hover:bg-neutral-100">
                <FileText size={12} /> {pdfFile ? pdfFile.name : (guide?.pdf_path ? "Trocar PDF" : "Enviar PDF")}
                <input type="file" accept="application/pdf" className="hidden"
                  onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)} />
              </label>
              <p className="text-[11px] text-neutral-500 mt-2">Somente PDF · até {MAX_PDF_MB}MB</p>
              {guide?.pdf_path && !pdfFile && (
                <p className="text-[11px] text-green-700 mt-1">✓ PDF atual mantido</p>
              )}
            </div>
          </div>

          {/* Fields */}
          <div className="space-y-4">
            <div>
              <label className="block text-[11px] tracking-[0.2em] uppercase text-neutral-500 mb-2">Título *</label>
              <input value={form.title} onChange={(e) => updateTitle(e.target.value)}
                className="w-full border border-neutral-300 px-3 py-2" />
            </div>
            <div>
              <label className="block text-[11px] tracking-[0.2em] uppercase text-neutral-500 mb-2">Slug *</label>
              <input value={form.slug}
                onChange={(e) => { setSlugTouched(true); setForm((f) => ({ ...f, slug: slugify(e.target.value) })); }}
                className="w-full border border-neutral-300 px-3 py-2 font-mono text-sm" />
            </div>
            <div>
              <label className="block text-[11px] tracking-[0.2em] uppercase text-neutral-500 mb-2">Categoria *</label>
              <select value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="w-full border border-neutral-300 px-3 py-2 bg-white">
                {GUIDE_CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[11px] tracking-[0.2em] uppercase text-neutral-500 mb-2">Descrição curta</label>
              <textarea value={form.short_description} rows={2}
                onChange={(e) => setForm((f) => ({ ...f, short_description: e.target.value }))}
                className="w-full border border-neutral-300 px-3 py-2" />
            </div>
            <div>
              <label className="block text-[11px] tracking-[0.2em] uppercase text-neutral-500 mb-2">Descrição completa (opcional)</label>
              <textarea value={form.full_description} rows={3}
                onChange={(e) => setForm((f) => ({ ...f, full_description: e.target.value }))}
                className="w-full border border-neutral-300 px-3 py-2" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] tracking-[0.2em] uppercase text-neutral-500 mb-2">Nº de páginas</label>
                <input type="number" min={0} value={form.page_count}
                  onChange={(e) => setForm((f) => ({ ...f, page_count: e.target.value }))}
                  className="w-full border border-neutral-300 px-3 py-2" />
              </div>
              <div>
                <label className="block text-[11px] tracking-[0.2em] uppercase text-neutral-500 mb-2">Ordem</label>
                <input type="number" value={form.sort_order}
                  onChange={(e) => setForm((f) => ({ ...f, sort_order: e.target.value }))}
                  className="w-full border border-neutral-300 px-3 py-2" />
              </div>
            </div>
            <div className="flex flex-wrap gap-4 pt-2">
              <label className="inline-flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.active}
                  onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))} />
                Ativo (visível no site)
              </label>
              <label className="inline-flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.featured}
                  onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))} />
                Destaque
              </label>
              <label className="inline-flex items-center gap-2 text-sm" title="Exibe nos cards públicos quantas pessoas únicas concluíram este guia. Oculto quando o valor for zero.">
                <input type="checkbox" checked={form.show_public_counter}
                  onChange={(e) => setForm((f) => ({ ...f, show_public_counter: e.target.checked }))} />
                Mostrar contador publicamente
              </label>
            </div>

            {/* Regras de download */}
            <div className="pt-4 border-t border-neutral-200">
              <p className="block text-[11px] tracking-[0.2em] uppercase text-neutral-500 mb-3">Regras de download</p>
              <div className="grid grid-cols-2 gap-2 mb-3">
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, unlock_mode: "direct" }))}
                  className={`flex items-center justify-center gap-2 px-3 py-2.5 text-[11px] tracking-[0.18em] uppercase border transition ${
                    form.unlock_mode === "direct"
                      ? "bg-ink text-cream border-ink"
                      : "border-neutral-300 hover:border-neutral-500"
                  }`}
                >
                  <Zap size={12} /> Download direto
                </button>
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, unlock_mode: "social" }))}
                  className={`flex items-center justify-center gap-2 px-3 py-2.5 text-[11px] tracking-[0.18em] uppercase border transition ${
                    form.unlock_mode === "social"
                      ? "bg-ink text-cream border-ink"
                      : "border-neutral-300 hover:border-neutral-500"
                  }`}
                >
                  <Lock size={12} /> Desbloqueio por ações
                </button>
              </div>

              {form.unlock_mode === "social" && (
                <div className="space-y-3 bg-neutral-50 border border-neutral-200 p-3">
                  <div className="grid grid-cols-2 gap-2">
                    <label className="inline-flex items-center gap-2 text-xs">
                      <input type="checkbox" checked={form.require_instagram}
                        onChange={(e) => setForm((f) => ({ ...f, require_instagram: e.target.checked }))} />
                      Abrir Instagram
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs">
                      <input type="checkbox" checked={form.require_post}
                        onChange={(e) => setForm((f) => ({ ...f, require_post: e.target.checked }))} />
                      Abrir publicação
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs">
                      <input type="checkbox" checked={form.require_share}
                        onChange={(e) => setForm((f) => ({ ...f, require_share: e.target.checked }))} />
                      Compartilhar
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs">
                      <input type="checkbox" checked={form.require_confirm}
                        onChange={(e) => setForm((f) => ({ ...f, require_confirm: e.target.checked }))} />
                      Confirmação
                    </label>
                  </div>

                  {form.require_confirm && !form.require_instagram && !form.require_post && !form.require_share && (
                    <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 px-2 py-1.5">
                      ⚠ Selecione pelo menos uma ação social antes de exigir confirmação.
                    </p>
                  )}

                  {form.require_instagram && (
                    <div>
                      <label className="block text-[10px] tracking-[0.2em] uppercase text-neutral-500 mb-1">URL do Instagram</label>
                      <input type="url" placeholder="https://instagram.com/seu-perfil"
                        value={form.instagram_url}
                        onChange={(e) => setForm((f) => ({ ...f, instagram_url: e.target.value }))}
                        className="w-full border border-neutral-300 px-3 py-2 text-sm" />
                      {!form.instagram_url.trim() && (
                        <p className="text-[11px] text-amber-700 mt-1">⚠ Instagram não configurado</p>
                      )}
                    </div>
                  )}
                  {form.require_post && (
                    <div>
                      <label className="block text-[10px] tracking-[0.2em] uppercase text-neutral-500 mb-1">URL da publicação</label>
                      <input type="url" placeholder="https://instagram.com/p/..."
                        value={form.post_url}
                        onChange={(e) => setForm((f) => ({ ...f, post_url: e.target.value }))}
                        className="w-full border border-neutral-300 px-3 py-2 text-sm" />
                      {!form.post_url.trim() && (
                        <p className="text-[11px] text-amber-700 mt-1">⚠ Publicação não configurada</p>
                      )}
                    </div>
                  )}
                  {form.require_share && (
                    <>
                      <div>
                        <label className="block text-[10px] tracking-[0.2em] uppercase text-neutral-500 mb-1">Link a compartilhar</label>
                        <input type="url" placeholder="https://..."
                          value={form.share_url}
                          onChange={(e) => setForm((f) => ({ ...f, share_url: e.target.value }))}
                          className="w-full border border-neutral-300 px-3 py-2 text-sm" />
                        {!form.share_url.trim() && (
                          <p className="text-[11px] text-amber-700 mt-1">⚠ Compartilhamento não configurado</p>
                        )}
                      </div>
                      <div>
                        <label className="block text-[10px] tracking-[0.2em] uppercase text-neutral-500 mb-1">Mensagem</label>
                        <input type="text" placeholder="Confira este guia..."
                          value={form.share_message}
                          onChange={(e) => setForm((f) => ({ ...f, share_message: e.target.value }))}
                          className="w-full border border-neutral-300 px-3 py-2 text-sm" />
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {guide && (
              <div className="pt-4 border-t border-neutral-200">
                <p className="flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase text-neutral-500 mb-3">
                  <BarChart3 size={12} /> Estatísticas
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <Stat label="Visualizações" value={guide.view_count ?? 0} />
                  <Stat label="Modal aberto" value={guide.modal_open_count ?? 0} />
                  <Stat label="Instagram" value={guide.instagram_click_count ?? 0} />
                  <Stat label="Publicação" value={guide.post_click_count ?? 0} />
                  <Stat label="Compartilhamento" value={guide.share_count ?? 0} />
                  <Stat label="Desbloqueios" value={guide.unlock_count ?? 0} />
                  <Stat label="Downloads" value={guide.download_count ?? 0} />
                </div>
              </div>
            )}
          </div>
        </div>


        <div className="p-5 border-t border-neutral-200 flex items-center justify-between gap-3 sticky bottom-0 bg-white">
          <p className="text-xs text-neutral-500 min-h-[1rem]">{progress}</p>
          <div className="flex gap-3">
            <button onClick={onClose} disabled={saving}
              className="px-5 py-2.5 text-xs tracking-[0.22em] uppercase border border-neutral-300 hover:bg-neutral-100">
              Cancelar
            </button>
            <button onClick={handleSave} disabled={saving}
              className="bg-ink text-cream px-5 py-2.5 text-xs tracking-[0.22em] uppercase hover:bg-gold hover:text-ink disabled:opacity-50">
              {saving ? "Salvando..." : (guide ? "Salvar alterações" : "Criar guia")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-neutral-50 border border-neutral-200 p-2">
      <p className="text-[10px] tracking-[0.15em] uppercase text-neutral-500">{label}</p>
      <p className="font-serif text-lg">{value}</p>
    </div>
  );
}

function GuideStatsStrip({ stats }: { stats?: GuideStatsRow }) {
  const s = stats ?? {
    attempts_total: 0,
    completions_total: 0,
    unique_completed_visitors: 0,
    downloads_started_total: 0,
    unique_download_visitors: 0,
  };
  const cells: { label: string; value: number; title: string }[] = [
    { label: "Tentativas", value: Number(s.attempts_total), title: "Fluxos de desbloqueio iniciados." },
    { label: "Conclusões", value: Number(s.completions_total), title: "Tentativas que cumpriram todas as etapas obrigatórias." },
    { label: "Únicos", value: Number(s.unique_completed_visitors), title: "Visitantes anônimos distintos que concluíram o guia." },
    { label: "Downloads", value: Number(s.downloads_started_total), title: "Ações finais de abertura ou download do PDF." },
    { label: "DL únicos", value: Number(s.unique_download_visitors), title: "Visitantes anônimos distintos que iniciaram acesso ao PDF." },
  ];
  return (
    <div className="mt-3 grid grid-cols-5 gap-1" aria-label="Estatísticas do guia">
      {cells.map((c) => (
        <div
          key={c.label}
          title={c.title}
          className="border border-neutral-200 bg-neutral-50 px-1.5 py-1 text-center min-w-0"
        >
          <p className="font-serif text-sm leading-none text-ink truncate">{c.value}</p>
          <p className="text-[9px] tracking-[0.1em] uppercase text-neutral-500 mt-0.5 truncate">
            {c.label}
          </p>
        </div>
      ))}
    </div>
  );
}
