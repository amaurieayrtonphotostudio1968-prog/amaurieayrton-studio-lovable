import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { getPublicMediaUrl, getMediaUrl, CATEGORIES, type MediaItem } from "@/lib/media";
import {
  PROJECT_CATEGORIES,
  categoryLabel,
  toSlug,
  type PortfolioProject,
  type PortfolioProjectItem,
  type ProjectStatus,
} from "@/lib/portfolio-projects";
import {
  Plus,
  Trash2,
  Star,
  StarOff,
  Eye,
  EyeOff,
  Archive,
  ArchiveRestore,
  ArrowUp,
  ArrowDown,
  Image as ImageIcon,
  Search,
  X,
  Pencil,
  Save,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/projetos")({
  component: ProjetosPage,
});



function ProjetosPage() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<PortfolioProject | null>(null);
  const [creating, setCreating] = useState(false);
  const [picker, setPicker] = useState<null | { mode: "cover" | "photos"; project: PortfolioProject }>(null);

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ["admin-portfolio-projects"],
    queryFn: async (): Promise<PortfolioProject[]> => {
      const { data, error } = await supabase
        .from("portfolio_projects")
        .select("*")
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as PortfolioProject[];
    },
  });

  const { data: allItems = [] } = useQuery({
    queryKey: ["admin-portfolio-items"],
    queryFn: async (): Promise<PortfolioProjectItem[]> => {
      const { data, error } = await supabase
        .from("portfolio_project_items")
        .select("*")
        .order("display_order", { ascending: true });
      if (error) throw error;
      return (data ?? []) as PortfolioProjectItem[];
    },
  });

  const countByProject = useMemo(() => {
    const m = new Map<string, number>();
    for (const it of allItems) m.set(it.project_id, (m.get(it.project_id) ?? 0) + 1);
    return m;
  }, [allItems]);

  const update = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<PortfolioProject> }) => {
      const p: Partial<PortfolioProject> = { ...patch };
      if (patch.status === "published" && !patch.published_at) {
        p.published_at = new Date().toISOString();
      }
      const { data, error } = await supabase
        .from("portfolio_projects")
        .update(p)
        .eq("id", id)
        .select("*");
      if (error) throw error;
      if (!data || data.length === 0) throw new Error("Nenhuma linha atualizada.");
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-portfolio-projects"] });
      toast.success("Projeto atualizado.");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("portfolio_projects").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-portfolio-projects"] });
      qc.invalidateQueries({ queryKey: ["admin-portfolio-items"] });
      toast.success("Projeto excluído.");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-serif text-3xl mb-1">Projetos</h1>
          <p className="text-sm text-neutral-500">Ensaios e projetos editoriais completos.</p>
        </div>
        <button
          onClick={() => setCreating(true)}
          className="inline-flex items-center gap-2 bg-ink text-cream px-5 py-3 text-xs tracking-[0.2em] uppercase hover:bg-neutral-800"
        >
          <Plus size={14} /> Novo projeto
        </button>
      </div>

      {isLoading && <p className="text-sm text-neutral-500">Carregando...</p>}

      {!isLoading && projects.length === 0 && (
        <div className="border border-dashed border-neutral-300 p-12 text-center">
          <p className="text-neutral-500 mb-4">Nenhum projeto cadastrado ainda.</p>
          <button
            onClick={() => setCreating(true)}
            className="text-xs tracking-[0.2em] uppercase text-ink underline"
          >
            Criar primeiro projeto
          </button>
        </div>
      )}

      <div className="space-y-3">
        {projects.map((p) => (
          <ProjectRow
            key={p.id}
            project={p}
            photoCount={countByProject.get(p.id) ?? 0}
            onEdit={() => setEditing(p)}
            onToggleFeatured={() => update.mutate({ id: p.id, patch: { featured: !p.featured } })}
            onPublish={() =>
              update.mutate({
                id: p.id,
                patch: { status: p.status === "published" ? "draft" : "published" },
              })
            }
            onArchive={() =>
              update.mutate({
                id: p.id,
                patch: { status: p.status === "archived" ? "draft" : "archived" },
              })
            }
            onDelete={() => {
              if (confirm(`Excluir o projeto "${p.title}"? Esta ação não pode ser desfeita.`)) {
                remove.mutate(p.id);
              }
            }}
            onMove={(dir) => {
              const sorted = [...projects].sort((a, b) => a.display_order - b.display_order);
              const idx = sorted.findIndex((x) => x.id === p.id);
              const targetIdx = dir === "up" ? idx - 1 : idx + 1;
              if (targetIdx < 0 || targetIdx >= sorted.length) return;
              const a = sorted[idx];
              const b = sorted[targetIdx];
              update.mutate({ id: a.id, patch: { display_order: b.display_order } });
              update.mutate({ id: b.id, patch: { display_order: a.display_order } });
            }}
            onPickCover={() => setPicker({ mode: "cover", project: p })}
            onManagePhotos={() => setPicker({ mode: "photos", project: p })}
          />
        ))}
      </div>

      {(creating || editing) && (
        <ProjectEditor
          project={editing}
          existingSlugs={projects.map((p) => p.slug)}
          onClose={() => {
            setCreating(false);
            setEditing(null);
          }}
          onSaved={() => {
            qc.invalidateQueries({ queryKey: ["admin-portfolio-projects"] });
            setCreating(false);
            setEditing(null);
          }}
        />
      )}

      {picker && picker.mode === "cover" && (
        <CoverPicker
          project={picker.project}
          onClose={() => setPicker(null)}
          onPicked={(mediaId) => {
            update.mutate({
              id: picker.project.id,
              patch: { cover_media_item_id: mediaId ? mediaId : null },
            });
            setPicker(null);
          }}
        />
      )}

      {picker && picker.mode === "photos" && (
        <PhotosManager
          project={picker.project}
          onClose={() => setPicker(null)}
        />
      )}
    </div>
  );
}

function statusLabel(s: ProjectStatus): string {
  return s === "draft" ? "Rascunho" : s === "published" ? "Publicado" : "Arquivado";
}

function ProjectRow({
  project,
  photoCount,
  onEdit,
  onToggleFeatured,
  onPublish,
  onArchive,
  onDelete,
  onMove,
  onPickCover,
  onManagePhotos,
}: {
  project: PortfolioProject;
  photoCount: number;
  onEdit: () => void;
  onToggleFeatured: () => void;
  onPublish: () => void;
  onArchive: () => void;
  onDelete: () => void;
  onMove: (dir: "up" | "down") => void;
  onPickCover: () => void;
  onManagePhotos: () => void;
}) {
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  useEffect(() => {
    (async () => {
      if (!project.cover_media_item_id) {
        setCoverUrl(null);
        return;
      }
      const { data } = await supabase
        .from("media_items")
        .select("*")
        .eq("id", project.cover_media_item_id)
        .maybeSingle();
      if (!data) return;
      const item = data as MediaItem;
      setCoverUrl((await getPublicMediaUrl(item)) ?? (await getMediaUrl(item.storage_path)));
    })();
  }, [project.cover_media_item_id]);

  const badge =
    project.status === "published"
      ? "bg-emerald-100 text-emerald-800"
      : project.status === "archived"
      ? "bg-neutral-200 text-neutral-700"
      : "bg-amber-100 text-amber-800";

  return (
    <div className="bg-white border border-neutral-200 p-4 flex flex-col md:flex-row md:items-center gap-4">
      <div className="w-full md:w-32 aspect-[4/5] bg-neutral-100 overflow-hidden flex-shrink-0">
        {coverUrl ? (
          <img src={coverUrl} alt={project.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-neutral-400">
            <ImageIcon size={24} />
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap mb-1">
          <h3 className="font-serif text-xl truncate">{project.title}</h3>
          <span className={`text-[10px] px-2 py-0.5 uppercase tracking-wider ${badge}`}>
            {statusLabel(project.status)}
          </span>
          {project.featured && (
            <span className="text-[10px] px-2 py-0.5 uppercase tracking-wider bg-gold/20 text-yellow-900">
              Destaque
            </span>
          )}
        </div>
        <p className="text-xs text-neutral-500 mb-2">
          {categoryLabel(project.category)} · /projetos/{project.slug} · {photoCount}{" "}
          {photoCount === 1 ? "foto" : "fotos"} · ordem {project.display_order}
        </p>
        {project.short_description && (
          <p className="text-sm text-neutral-600 line-clamp-2">{project.short_description}</p>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5 md:justify-end">
        <IconBtn title="Editar" onClick={onEdit}><Pencil size={14} /></IconBtn>
        <IconBtn title="Escolher capa" onClick={onPickCover}><ImageIcon size={14} /></IconBtn>
        <IconBtn title="Gerenciar fotos" onClick={onManagePhotos}>
          <span className="text-xs px-1">Fotos</span>
        </IconBtn>
        <IconBtn title="Subir" onClick={() => onMove("up")}><ArrowUp size={14} /></IconBtn>
        <IconBtn title="Descer" onClick={() => onMove("down")}><ArrowDown size={14} /></IconBtn>
        <IconBtn
          title={project.featured ? "Remover destaque" : "Destacar"}
          onClick={onToggleFeatured}
        >
          {project.featured ? <StarOff size={14} /> : <Star size={14} />}
        </IconBtn>
        <IconBtn
          title={project.status === "published" ? "Despublicar" : "Publicar"}
          onClick={onPublish}
        >
          {project.status === "published" ? <EyeOff size={14} /> : <Eye size={14} />}
        </IconBtn>
        <IconBtn
          title={project.status === "archived" ? "Desarquivar" : "Arquivar"}
          onClick={onArchive}
        >
          {project.status === "archived" ? <ArchiveRestore size={14} /> : <Archive size={14} />}
        </IconBtn>
        <IconBtn title="Excluir" onClick={onDelete} danger><Trash2 size={14} /></IconBtn>
      </div>
    </div>
  );
}

function IconBtn({
  children,
  onClick,
  title,
  danger,
}: {
  children: React.ReactNode;
  onClick: () => void;
  title: string;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      className={`inline-flex items-center justify-center h-8 min-w-8 px-2 border transition ${
        danger
          ? "border-red-200 text-red-700 hover:bg-red-50"
          : "border-neutral-200 text-neutral-700 hover:bg-neutral-100"
      }`}
    >
      {children}
    </button>
  );
}

function ProjectEditor({
  project,
  existingSlugs,
  onClose,
  onSaved,
}: {
  project: PortfolioProject | null;
  existingSlugs: string[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const isNew = !project;
  const [title, setTitle] = useState(project?.title ?? "");
  const [slug, setSlug] = useState(project?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!!project);
  const [category, setCategory] = useState(project?.category ?? "autoral");
  const [shortDesc, setShortDesc] = useState(project?.short_description ?? "");
  const [displayOrder, setDisplayOrder] = useState(project?.display_order ?? 0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!slugTouched) setSlug(toSlug(title));
  }, [title, slugTouched]);

  async function save() {
    if (!title.trim()) return toast.error("Título obrigatório.");
    const finalSlug = toSlug(slug || title);
    if (!finalSlug) return toast.error("Slug inválido.");
    if (
      existingSlugs.some(
        (s) => s === finalSlug && (!project || project.slug !== finalSlug),
      )
    ) {
      return toast.error("Já existe um projeto com este slug.");
    }
    if (shortDesc.length > 600) return toast.error("Descrição muito longa (máx. 600).");

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        slug: finalSlug,
        category,
        short_description: shortDesc.trim(),
        display_order: displayOrder,
      };
      if (isNew) {
        const { error } = await supabase.from("portfolio_projects").insert(payload);
        if (error) throw error;
        toast.success("Projeto criado como rascunho.");
      } else {
        const { error } = await supabase
          .from("portfolio_projects")
          .update(payload)
          .eq("id", project!.id);
        if (error) throw error;
        toast.success("Projeto atualizado.");
      }
      onSaved();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal onClose={onClose} title={isNew ? "Novo projeto" : "Editar projeto"}>
      <div className="space-y-4">
        <Field label="Título">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full border border-neutral-300 px-3 py-2 text-sm"
            autoFocus
          />
        </Field>
        <Field label={`Slug (URL: /projetos/${slug || "..."})`}>
          <input
            type="text"
            value={slug}
            onChange={(e) => {
              setSlug(toSlug(e.target.value));
              setSlugTouched(true);
            }}
            className="w-full border border-neutral-300 px-3 py-2 text-sm font-mono"
          />
        </Field>
        <Field label="Categoria">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full border border-neutral-300 px-3 py-2 text-sm"
          >
            {PROJECT_CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label={`Descrição curta (${shortDesc.length}/600)`}>
          <textarea
            value={shortDesc}
            onChange={(e) => setShortDesc(e.target.value)}
            rows={4}
            maxLength={600}
            className="w-full border border-neutral-300 px-3 py-2 text-sm"
          />
        </Field>
        <Field label="Ordem de exibição">
          <input
            type="number"
            value={displayOrder}
            onChange={(e) => setDisplayOrder(Number(e.target.value) || 0)}
            className="w-full border border-neutral-300 px-3 py-2 text-sm"
          />
        </Field>
        <div className="flex justify-end gap-2 pt-4 border-t border-neutral-200">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs tracking-[0.2em] uppercase border border-neutral-300 hover:bg-neutral-50"
          >
            Cancelar
          </button>
          <button
            onClick={save}
            disabled={saving}
            className="inline-flex items-center gap-2 bg-ink text-cream px-5 py-2 text-xs tracking-[0.2em] uppercase disabled:opacity-50"
          >
            <Save size={14} /> Salvar
          </button>
        </div>
      </div>
    </Modal>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[11px] tracking-[0.2em] uppercase text-neutral-500 mb-1.5">
        {label}
      </span>
      {children}
    </label>
  );
}

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-white w-full max-w-2xl max-h-[90vh] overflow-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 sticky top-0 bg-white">
          <h2 className="font-serif text-xl">{title}</h2>
          <button onClick={onClose} aria-label="Fechar" className="text-neutral-500 hover:text-neutral-900">
            <X size={20} />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

function useAllMedia() {
  return useQuery({
    queryKey: ["admin-all-media-active"],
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
}

function MediaThumb({ item }: { item: MediaItem }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    (async () => {
      setUrl((await getPublicMediaUrl(item)) ?? (await getMediaUrl(item.storage_path)));
    })();
  }, [item]);
  if (!url) return <div className="w-full h-full bg-neutral-200 animate-pulse" />;
  return <img src={url} alt={item.alt_text || item.title} className="w-full h-full object-cover" />;
}

function CoverPicker({
  project,
  onClose,
  onPicked,
}: {
  project: PortfolioProject;
  onClose: () => void;
  onPicked: (mediaId: string) => void;
}) {
  const { data: items = [] } = useAllMedia();
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState<string>("all");
  const filtered = items.filter((i) => {
    if (cat !== "all" && i.category !== cat) return false;
    if (search && !`${i.title} ${i.alt_text} ${i.category}`.toLowerCase().includes(search.toLowerCase()))
      return false;
    return true;
  });
  return (
    <Modal title={`Capa · ${project.title}`} onClose={onClose}>
      <PickerToolbar search={search} setSearch={setSearch} cat={cat} setCat={setCat} />
      <div className="grid grid-cols-3 md:grid-cols-5 gap-2 mt-4">
        {filtered.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => onPicked(m.id)}
            className={`relative aspect-square overflow-hidden border-2 ${
              project.cover_media_item_id === m.id ? "border-gold" : "border-transparent hover:border-neutral-400"
            }`}
          >
            <MediaThumb item={m} />
          </button>
        ))}
      </div>
      {project.cover_media_item_id && (
        <div className="mt-4 pt-4 border-t border-neutral-200 flex justify-end">
          <button
            onClick={() => onPicked("")}
            className="text-xs tracking-[0.2em] uppercase text-red-700 hover:underline"
          >
            Remover capa (usar 1ª foto)
          </button>
        </div>
      )}
    </Modal>
  );
}

function PickerToolbar({
  search,
  setSearch,
  cat,
  setCat,
}: {
  search: string;
  setSearch: (s: string) => void;
  cat: string;
  setCat: (s: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <div className="relative flex-1 min-w-[200px]">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
        <input
          type="text"
          placeholder="Buscar por título, categoria..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full border border-neutral-300 pl-9 pr-3 py-2 text-sm"
        />
      </div>
      <select
        value={cat}
        onChange={(e) => setCat(e.target.value)}
        className="border border-neutral-300 px-3 py-2 text-sm"
      >
        <option value="all">Todas as categorias</option>
        {CATEGORIES.map((c) => (
          <option key={c.key} value={c.key}>
            {c.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function PhotosManager({
  project,
  onClose,
}: {
  project: PortfolioProject;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const { data: allMedia = [] } = useAllMedia();
  const { data: items = [] } = useQuery({
    queryKey: ["admin-portfolio-items", project.id],
    queryFn: async (): Promise<PortfolioProjectItem[]> => {
      const { data, error } = await supabase
        .from("portfolio_project_items")
        .select("*")
        .eq("project_id", project.id)
        .order("display_order", { ascending: true });
      if (error) throw error;
      return (data ?? []) as PortfolioProjectItem[];
    },
  });

  const [search, setSearch] = useState("");
  const [cat, setCat] = useState<string>("all");

  const mediaById = useMemo(() => new Map(allMedia.map((m) => [m.id, m])), [allMedia]);
  const selectedIds = new Set(items.map((i) => i.media_item_id));

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["admin-portfolio-items", project.id] });
    qc.invalidateQueries({ queryKey: ["admin-portfolio-items"] });
  };

  async function add(mediaId: string) {
    const next = (items[items.length - 1]?.display_order ?? -1) + 1;
    const { error } = await supabase
      .from("portfolio_project_items")
      .insert({ project_id: project.id, media_item_id: mediaId, display_order: next });
    if (error) return toast.error(error.message);
    invalidate();
  }
  async function removeItem(id: string) {
    const { error } = await supabase.from("portfolio_project_items").delete().eq("id", id);
    if (error) return toast.error(error.message);
    invalidate();
  }
  async function swap(a: PortfolioProjectItem, b: PortfolioProjectItem) {
    const { error: e1 } = await supabase
      .from("portfolio_project_items")
      .update({ display_order: b.display_order })
      .eq("id", a.id);
    const { error: e2 } = await supabase
      .from("portfolio_project_items")
      .update({ display_order: a.display_order })
      .eq("id", b.id);
    if (e1 || e2) return toast.error((e1 || e2)!.message);
    invalidate();
  }

  const filtered = allMedia.filter((i) => {
    if (cat !== "all" && i.category !== cat) return false;
    if (search && !`${i.title} ${i.alt_text} ${i.category}`.toLowerCase().includes(search.toLowerCase()))
      return false;
    return true;
  });

  return (
    <Modal title={`Fotos · ${project.title}`} onClose={onClose}>
      <div className="space-y-6">
        <div>
          <h3 className="text-[11px] tracking-[0.2em] uppercase text-neutral-500 mb-3">
            Selecionadas ({items.length})
          </h3>
          {items.length === 0 ? (
            <p className="text-sm text-neutral-500 py-6 text-center border border-dashed border-neutral-300">
              Nenhuma foto neste projeto ainda.
            </p>
          ) : (
            <div className="space-y-2">
              {items.map((it, idx) => {
                const media = mediaById.get(it.media_item_id);
                return (
                  <div key={it.id} className="flex items-center gap-3 border border-neutral-200 p-2">
                    <div className="w-16 h-16 bg-neutral-100 overflow-hidden">
                      {media && <MediaThumb item={media} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm truncate">{media?.title || media?.alt_text || "Sem título"}</p>
                      <p className="text-xs text-neutral-500">
                        {media ? categoryLabel(media.category) : "—"} · posição {idx + 1}
                      </p>
                    </div>
                    <button
                      onClick={() => idx > 0 && swap(it, items[idx - 1])}
                      disabled={idx === 0}
                      className="p-1.5 border border-neutral-200 disabled:opacity-30"
                      aria-label="Subir"
                    >
                      <ArrowUp size={12} />
                    </button>
                    <button
                      onClick={() => idx < items.length - 1 && swap(it, items[idx + 1])}
                      disabled={idx === items.length - 1}
                      className="p-1.5 border border-neutral-200 disabled:opacity-30"
                      aria-label="Descer"
                    >
                      <ArrowDown size={12} />
                    </button>
                    <button
                      onClick={() => removeItem(it.id)}
                      className="p-1.5 border border-red-200 text-red-700 hover:bg-red-50"
                      aria-label="Remover"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <h3 className="text-[11px] tracking-[0.2em] uppercase text-neutral-500 mb-3">
            Adicionar da biblioteca
          </h3>
          <PickerToolbar search={search} setSearch={setSearch} cat={cat} setCat={setCat} />
          <div className="grid grid-cols-3 md:grid-cols-5 gap-2 mt-3 max-h-[40vh] overflow-auto p-1">
            {filtered.map((m) => {
              const already = selectedIds.has(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={already}
                  onClick={() => add(m.id)}
                  title={already ? "Já adicionada" : "Adicionar"}
                  className={`relative aspect-square overflow-hidden border-2 ${
                    already ? "border-emerald-500 opacity-50 cursor-not-allowed" : "border-transparent hover:border-gold"
                  }`}
                >
                  <MediaThumb item={m} />
                  {already && (
                    <span className="absolute top-1 right-1 bg-emerald-600 text-white text-[9px] px-1.5 py-0.5 uppercase tracking-wider">
                      Adicionada
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Modal>
  );
}
