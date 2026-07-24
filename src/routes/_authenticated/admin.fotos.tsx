import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ACCEPTED_TYPES, type MediaItem, getMediaUrl } from "@/lib/media";
import { useAllGalleryCategories } from "@/lib/gallery-categories";
import { generateWatermarkedBlob, watermarkedPathFor } from "@/lib/watermark";
import { SITE_PHOTOS_CATALOG, USAGE_LOCATIONS, usageLabel } from "@/lib/site-photos";
import { Upload, Trash2, Star, StarOff, Eye, EyeOff, Search, X, ArrowUp, ArrowDown, Replace, ShieldCheck, DownloadCloud } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/fotos")({
  component: FotosPage,
});

function FotosPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState<string>("all");
  const [filterUsage, setFilterUsage] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all"); // all | active | inactive | protected | pending
  const [uploadCat, setUploadCat] = useState<string>("gestante");
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<MediaItem | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: categoryRows = [] } = useAllGalleryCategories();
  const CATEGORIES = useMemo(
    () => categoryRows.map((c) => ({ key: c.slug, label: c.name })),
    [categoryRows],
  );

  useEffect(() => {
    if (CATEGORIES.length > 0 && !CATEGORIES.some((c) => c.key === uploadCat)) {
      setUploadCat(CATEGORIES[0].key);
    }
  }, [CATEGORIES, uploadCat]);

  const { data: items = [] } = useQuery({
    queryKey: ["media-items"],
    queryFn: async (): Promise<MediaItem[]> => {
      const { data, error } = await supabase.from("media_items").select("*")
        .order("category").order("position");
      if (error) throw error;
      return (data ?? []) as MediaItem[];
    },
  });

  const existingSourceKeys = useMemo(
    () => new Set(items.map((i) => i.source_key).filter(Boolean) as string[]),
    [items],
  );
  const pendingImport = SITE_PHOTOS_CATALOG.filter((p) => !existingSourceKeys.has(p.source_key));

  const filtered = useMemo(() => {
    return items.filter((i) => {
      if (filterCat !== "all" && i.category !== filterCat) return false;
      if (filterUsage !== "all" && !(i.usage_locations ?? []).includes(filterUsage)) return false;
      if (filterStatus === "active" && !i.is_active) return false;
      if (filterStatus === "inactive" && i.is_active) return false;
      if (filterStatus === "protected" && !i.watermarked_path) return false;
      if (filterStatus === "pending" && !!i.watermarked_path) return false;
      if (search) {
        const s = search.toLowerCase();
        const hay = `${i.title} ${i.alt_text} ${i.category} ${(i.usage_locations ?? []).join(" ")} ${i.source_key ?? ""}`.toLowerCase();
        if (!hay.includes(s)) return false;
      }
      return true;
    });
  }, [items, search, filterCat, filterUsage, filterStatus]);

  const [urls, setUrls] = useState<Record<string, string>>({});
  useEffect(() => {
    (async () => {
      const entries = await Promise.all(
        filtered.map(async (m) => [m.id, (await getMediaUrl(m.storage_path)) ?? ""] as const),
      );
      setUrls(Object.fromEntries(entries));
    })();
  }, [filtered]);

  async function uploadWatermark(originalPath: string, source: Blob): Promise<string | null> {
    try {
      const wmBlob = await generateWatermarkedBlob(source);
      const wmPath = watermarkedPathFor(originalPath);
      const up = await supabase.storage.from("media").upload(wmPath, wmBlob, {
        contentType: "image/jpeg",
        upsert: true,
      });
      if (up.error) throw up.error;
      return wmPath;
    } catch (e) {
      console.error("watermark generation failed", e);
      return null;
    }
  }

  async function handleUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError(null);
    const list = Array.from(files);
    for (const f of list) {
      if (!ACCEPTED_TYPES.includes(f.type)) {
        setError(`Formato não suportado: ${f.name}. Use JPG, PNG ou WebP.`);
        return;
      }
    }
    setProgress({ done: 0, total: list.length });
    const { data: { user } } = await supabase.auth.getUser();
    const maxPos = Math.max(0, ...items.filter((i) => i.category === uploadCat).map((i) => i.position));
    for (let i = 0; i < list.length; i++) {
      const f = list[i];
      const ext = f.name.split(".").pop();
      const path = `${uploadCat}/${crypto.randomUUID()}.${ext}`;
      const up = await supabase.storage.from("media").upload(path, f, { contentType: f.type, upsert: false });
      if (up.error) { setError(up.error.message); setProgress(null); return; }
      const wmPath = await uploadWatermark(path, f);
      const { error: insErr } = await supabase.from("media_items").insert({
        title: f.name.replace(/\.[^.]+$/, ""),
        alt_text: f.name.replace(/\.[^.]+$/, ""),
        category: uploadCat,
        storage_path: path,
        watermarked_path: wmPath,
        watermarked_at: wmPath ? new Date().toISOString() : null,
        position: maxPos + i + 1,
        show_in_portfolio: true,
        usage_locations: ["portfolio"],
        created_by: user?.id ?? null,
      });
      if (insErr) { setError(insErr.message); setProgress(null); return; }
      setProgress({ done: i + 1, total: list.length });
    }
    setProgress(null);
    if (fileRef.current) fileRef.current.value = "";
    qc.invalidateQueries({ queryKey: ["media-items"] });
    qc.invalidateQueries({ queryKey: ["public-media"] });
    qc.invalidateQueries({ queryKey: ["portfolio-gallery"] });
  }

  // Importação idempotente das fotos estáticas do site para a biblioteca.
  const [importState, setImportState] = useState<
    | { running: boolean; done: number; total: number; ok: number; skipped: number; errors: number; lastError?: string }
    | null
  >(null);

  async function importSitePhotos() {
    const target = pendingImport;
    if (target.length === 0) return;
    const st = { running: true, done: 0, total: target.length, ok: 0, skipped: 0, errors: 0, lastError: undefined as string | undefined };
    setImportState({ ...st });
    const { data: { user } } = await supabase.auth.getUser();

    for (let i = 0; i < target.length; i++) {
      const entry = target[i];
      try {
        // Double-check idempotência (evita corrida se rodar novamente).
        const { data: dup } = await supabase.from("media_items").select("id").eq("source_key", entry.source_key).maybeSingle();
        if (dup) { st.skipped += 1; st.done = i + 1; setImportState({ ...st }); continue; }

        const res = await fetch(entry.asset);
        if (!res.ok) throw new Error(`download HTTP ${res.status}`);
        const blob = await res.blob();
        const contentType = blob.type || "image/jpeg";
        const ext = contentType.includes("png") ? "png" : contentType.includes("webp") ? "webp" : "jpg";
        const path = `${entry.category}/${crypto.randomUUID()}.${ext}`;
        const up = await supabase.storage.from("media").upload(path, blob, { contentType, upsert: false });
        if (up.error) throw up.error;
        const wmPath = await uploadWatermark(path, blob);
        if (!wmPath) throw new Error("geração da versão protegida falhou");

        const maxPos = Math.max(0, ...items.filter((it) => it.category === entry.category).map((it) => it.position));
        const { error: insErr } = await supabase.from("media_items").insert({
          title: entry.title,
          alt_text: entry.alt_text,
          category: entry.category,
          storage_path: path,
          watermarked_path: wmPath,
          watermarked_at: new Date().toISOString(),
          position: maxPos + 1,
          usage_locations: entry.usage_locations,
          show_in_portfolio: entry.show_in_portfolio,
          show_in_home: entry.show_in_home,
          is_featured: entry.is_featured ?? false,
          source_key: entry.source_key,
          created_by: user?.id ?? null,
        });
        if (insErr) throw insErr;
        st.ok += 1;
      } catch (e) {
        st.errors += 1;
        st.lastError = (e as Error)?.message ?? String(e);
        console.error("import failed for", entry.source_key, e);
      }
      st.done = i + 1;
      setImportState({ ...st });
    }
    st.running = false;
    setImportState({ ...st });
    qc.invalidateQueries({ queryKey: ["media-items"] });
    qc.invalidateQueries({ queryKey: ["public-media"] });
    qc.invalidateQueries({ queryKey: ["portfolio-gallery"] });
  }

  const updateItem = useMutation({
    mutationFn: async (patch: Partial<MediaItem> & { id: string }) => {
      const { id, ...rest } = patch;
      const { error } = await supabase.from("media_items").update(rest).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["media-items"] });
      qc.invalidateQueries({ queryKey: ["public-media"] });
      qc.invalidateQueries({ queryKey: ["portfolio-gallery"] });
    },
  });

  const deleteItem = useMutation({
    mutationFn: async (item: MediaItem) => {
      const paths = [item.storage_path];
      if (item.watermarked_path) paths.push(item.watermarked_path);
      await supabase.storage.from("media").remove(paths);
      const { error } = await supabase.from("media_items").delete().eq("id", item.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["media-items"] });
      qc.invalidateQueries({ queryKey: ["public-media"] });
      qc.invalidateQueries({ queryKey: ["portfolio-gallery"] });
    },
  });

  async function replaceFile(item: MediaItem, file: File) {
    if (!ACCEPTED_TYPES.includes(file.type)) { setError("Formato não suportado."); return; }
    const ext = file.name.split(".").pop();
    const newPath = `${item.category}/${crypto.randomUUID()}.${ext}`;
    const up = await supabase.storage.from("media").upload(newPath, file, { contentType: file.type });
    if (up.error) { setError(up.error.message); return; }
    const oldPaths = [item.storage_path];
    if (item.watermarked_path) oldPaths.push(item.watermarked_path);
    await supabase.storage.from("media").remove(oldPaths);
    const wmPath = await uploadWatermark(newPath, file);
    await updateItem.mutateAsync({
      id: item.id,
      storage_path: newPath,
      watermarked_path: wmPath,
      watermarked_at: wmPath ? new Date().toISOString() : null,
    });
  }

  function confirmDelete(item: MediaItem) {
    const usage = item.usage_locations ?? [];
    const usageMsg = usage.length > 0
      ? `\n\nEsta foto está sendo usada em:\n- ${usage.map(usageLabel).join("\n- ")}\n\nRemoção afetará as áreas listadas.`
      : "";
    if (confirm(`Excluir "${item.title}"? Esta ação não pode ser desfeita.${usageMsg}`)) {
      deleteItem.mutate(item);
    }
  }

  const [backfill, setBackfill] = useState<
    | { running: boolean; done: number; total: number; ok: number; errors: number; lastError?: string }
    | null
  >(null);

  async function backfillWatermarks(mode: "pending" | "all" = "pending") {
    const target = mode === "all" ? items : items.filter((i) => !i.watermarked_path);
    if (target.length === 0) return;
    const state = { running: true, done: 0, total: target.length, ok: 0, errors: 0, lastError: undefined as string | undefined };
    setBackfill({ ...state });
    for (let i = 0; i < target.length; i++) {
      const it = target[i];
      try {
        const url = await getMediaUrl(it.storage_path);
        if (!url) throw new Error("assinatura da imagem original falhou");
        const res = await fetch(url);
        if (!res.ok) throw new Error(`download HTTP ${res.status}`);
        const blob = await res.blob();
        const wmPath = await uploadWatermark(it.storage_path, blob);
        if (!wmPath) throw new Error("geração da versão protegida falhou");
        const { error: updErr } = await supabase.from("media_items").update({
          watermarked_path: wmPath,
          watermarked_at: new Date().toISOString(),
        }).eq("id", it.id);
        if (updErr) throw updErr;
        state.ok += 1;
      } catch (e) {
        state.errors += 1;
        state.lastError = (e as Error)?.message ?? String(e);
        console.error("backfill failed for", it.storage_path, e);
      }
      state.done = i + 1;
      setBackfill({ ...state });
    }
    state.running = false;
    setBackfill({ ...state });
    qc.invalidateQueries({ queryKey: ["media-items"] });
    qc.invalidateQueries({ queryKey: ["public-media"] });
  }

  function move(item: MediaItem, dir: -1 | 1) {
    const sameCat = items.filter((i) => i.category === item.category).sort((a, b) => a.position - b.position);
    const idx = sameCat.findIndex((i) => i.id === item.id);
    const swap = sameCat[idx + dir];
    if (!swap) return;
    updateItem.mutate({ id: item.id, position: swap.position });
    updateItem.mutate({ id: swap.id, position: item.position });
  }

  const totalPhotos = items.length;
  const protectedCount = items.filter((i) => !!i.watermarked_path).length;
  const pendingWm = totalPhotos - protectedCount;

  return (
    <div>
      <h1 className="font-serif text-3xl mb-2">Biblioteca de fotos</h1>
      <p className="text-neutral-600 mb-6">
        Todas as fotografias do site: importe, adicione, substitua, ative/desative, reorganize e controle onde cada foto aparece.
      </p>

      {/* Importação das fotos estáticas do site */}
      {pendingImport.length > 0 && (
        <div className="bg-amber-50 border border-amber-300 p-5 mb-6">
          <div className="flex flex-col md:flex-row md:items-center gap-3 justify-between">
            <div className="flex items-start gap-3">
              <DownloadCloud size={20} className="text-amber-700 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-amber-900">
                  {pendingImport.length} fotografia(s) do site ainda não estão na biblioteca central
                </p>
                <p className="text-xs text-amber-800 mt-1">
                  São fotos que hoje estão fixadas no código (hero, retrato, estúdio, cards de ensaios). A importação copia cada uma para a biblioteca, gera a versão protegida e preserva a original privada. Idempotente — rodar novamente não duplica nada.
                </p>
              </div>
            </div>
            <button
              onClick={importSitePhotos}
              disabled={importState?.running}
              className="inline-flex items-center gap-2 bg-amber-700 text-white px-5 py-2.5 text-xs tracking-[0.22em] uppercase hover:bg-amber-800 transition disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
            >
              <DownloadCloud size={14} />
              {importState?.running ? `Importando ${importState.done}/${importState.total}` : "Importar fotos do site"}
            </button>
          </div>
          {importState && !importState.running && (
            <p className="mt-3 text-xs text-amber-900">
              Concluído: {importState.ok} importada(s), {importState.skipped} ignorada(s), {importState.errors} erro(s).
              {importState.lastError ? ` Último erro: ${importState.lastError}` : ""}
            </p>
          )}
        </div>
      )}

      {/* Upload */}
      <div className="bg-white border border-neutral-200 p-5 mb-6">
        <div className="flex flex-col md:flex-row gap-3 md:items-end">
          <div className="flex-1">
            <label className="block text-[11px] tracking-[0.2em] uppercase text-neutral-500 mb-2">Categoria do novo envio</label>
            <select value={uploadCat} onChange={(e) => setUploadCat(e.target.value)}
              className="w-full border border-neutral-300 px-3 py-2.5 bg-white">
              {CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
            </select>
          </div>
          <div>
            <input ref={fileRef} type="file" multiple accept="image/jpeg,image/png,image/webp"
              onChange={(e) => handleUpload(e.target.files)} className="hidden" id="file-upload" />
            <label htmlFor="file-upload"
              className="inline-flex items-center gap-2 bg-ink text-cream px-5 py-2.5 text-xs tracking-[0.22em] uppercase cursor-pointer hover:bg-gold hover:text-ink transition">
              <Upload size={14} /> Adicionar fotos
            </label>
          </div>
        </div>
        {progress && (
          <p className="mt-3 text-sm text-neutral-600">Enviando {progress.done} de {progress.total}...</p>
        )}
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </div>

      {/* Proteção de fotos existentes */}
      <div className="bg-white border border-neutral-200 p-5 mb-6">
        <div className="flex flex-col md:flex-row md:items-center gap-3 justify-between">
          <div className="flex items-start gap-3">
            <ShieldCheck size={20} className="text-gold mt-0.5" />
            <div>
              <p className="text-sm font-medium">Proteção visual (marca-d'água incorporada aos pixels)</p>
              <p className="text-xs text-neutral-500 mt-1">
                Fotos sem versão protegida <strong>não são exibidas publicamente</strong> — o site jamais serve a original sem marca.
              </p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <button
              onClick={() => backfillWatermarks("pending")}
              disabled={pendingWm === 0 || !!backfill?.running}
              className="inline-flex items-center gap-2 bg-ink text-cream px-5 py-2.5 text-xs tracking-[0.22em] uppercase hover:bg-gold hover:text-ink transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ShieldCheck size={14} />
              {backfill?.running
                ? `Processando ${backfill.done}/${backfill.total}`
                : pendingWm === 0 ? "Tudo protegido" : "Proteger pendentes"}
            </button>
            <button
              onClick={() => backfillWatermarks("all")}
              disabled={totalPhotos === 0 || !!backfill?.running}
              className="inline-flex items-center gap-2 border border-ink text-ink px-5 py-2.5 text-xs tracking-[0.22em] uppercase hover:bg-ink hover:text-cream transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Regerar todas
            </button>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 md:grid-cols-5 gap-3 text-center">
          <Stat label="Total" value={totalPhotos} />
          <Stat label="Protegidas" value={protectedCount} />
          <Stat label="Pendentes" value={pendingWm} tone={pendingWm > 0 ? "warn" : "ok"} />
          <Stat label="Processadas" value={backfill?.ok ?? 0} />
          <Stat label="Erros" value={backfill?.errors ?? 0} tone={(backfill?.errors ?? 0) > 0 ? "err" : "muted"} />
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por nome, categoria ou local de uso..."
            className="w-full pl-10 pr-4 py-2.5 border border-neutral-300 bg-white" />
        </div>
        <select value={filterCat} onChange={(e) => setFilterCat(e.target.value)}
          className="border border-neutral-300 px-3 py-2.5 bg-white">
          <option value="all">Todas as categorias</option>
          {CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
        </select>
        <select value={filterUsage} onChange={(e) => setFilterUsage(e.target.value)}
          className="border border-neutral-300 px-3 py-2.5 bg-white">
          <option value="all">Todos os locais de uso</option>
          {USAGE_LOCATIONS.map((u) => <option key={u.key} value={u.key}>{u.label}</option>)}
        </select>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}
          className="border border-neutral-300 px-3 py-2.5 bg-white">
          <option value="all">Todos os status</option>
          <option value="active">Ativas</option>
          <option value="inactive">Inativas</option>
          <option value="protected">Com watermark</option>
          <option value="pending">Sem watermark</option>
        </select>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <p className="text-neutral-500 py-16 text-center">Nenhuma foto encontrada com os filtros atuais.</p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filtered.map((m) => (
            <div key={m.id} className="bg-white border border-neutral-200 group flex flex-col">
              <div className="relative aspect-square bg-neutral-100 overflow-hidden">
                {urls[m.id] ? (
                  <img src={urls[m.id]} alt={m.alt_text || m.title}
                    style={{ objectPosition: `${m.focal_x}% ${m.focal_y}%` }}
                    className="w-full h-full object-cover" />
                ) : <div className="w-full h-full animate-pulse bg-neutral-200" />}
                {!m.is_active && <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white text-xs tracking-widest">INATIVA</div>}
                {m.is_featured && <div className="absolute top-2 left-2 bg-gold text-ink px-2 py-1 text-[10px] tracking-widest"><Star size={10} className="inline mr-1" />DESTAQUE</div>}
                {!m.watermarked_path && <div className="absolute top-2 right-2 bg-amber-500 text-white px-2 py-1 text-[10px] tracking-widest">SEM WM</div>}
              </div>
              <div className="p-3 flex-1 flex flex-col">
                <p className="text-sm truncate font-medium">{m.title}</p>
                <p className="text-xs text-neutral-500 truncate">{CATEGORIES.find((c) => c.key === m.category)?.label ?? m.category}</p>

                {(m.usage_locations?.length ?? 0) > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {m.usage_locations.map((u) => (
                      <span key={u} className="text-[10px] px-1.5 py-0.5 border border-neutral-300 bg-neutral-50 text-neutral-700 tracking-wide">
                        {usageLabel(u)}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-[10px] text-neutral-400 italic">Sem local de uso definido</p>
                )}

                <div className="flex items-center gap-1 mt-3 flex-wrap">
                  <button onClick={() => setEditing(m)} className="text-xs px-2 py-1 border border-neutral-300 hover:bg-neutral-100">Editar</button>
                  <button onClick={() => updateItem.mutate({ id: m.id, is_active: !m.is_active })} title={m.is_active ? "Desativar" : "Ativar"}
                    className="p-1.5 border border-neutral-300 hover:bg-neutral-100">
                    {m.is_active ? <Eye size={14} /> : <EyeOff size={14} />}
                  </button>
                  <button onClick={() => updateItem.mutate({ id: m.id, is_featured: !m.is_featured })} title="Destaque"
                    className="p-1.5 border border-neutral-300 hover:bg-neutral-100">
                    {m.is_featured ? <StarOff size={14} /> : <Star size={14} />}
                  </button>
                  <button onClick={() => move(m, -1)} className="p-1.5 border border-neutral-300 hover:bg-neutral-100"><ArrowUp size={14} /></button>
                  <button onClick={() => move(m, 1)} className="p-1.5 border border-neutral-300 hover:bg-neutral-100"><ArrowDown size={14} /></button>
                  <button onClick={() => confirmDelete(m)}
                    className="p-1.5 border border-red-300 text-red-600 hover:bg-red-50"><Trash2 size={14} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <EditModal item={editing} url={urls[editing.id]} categories={CATEGORIES} onClose={() => setEditing(null)}
          onSave={async (patch) => { await updateItem.mutateAsync({ id: editing.id, ...patch }); setEditing(null); }}
          onReplace={async (f) => { await replaceFile(editing, f); setEditing(null); }} />
      )}
    </div>
  );
}

function EditModal({ item, url, categories, onClose, onSave, onReplace }: {
  item: MediaItem; url?: string; categories: { key: string; label: string }[]; onClose: () => void;
  onSave: (patch: Partial<MediaItem>) => Promise<void>;
  onReplace: (f: File) => Promise<void>;
}) {
  const [title, setTitle] = useState(item.title);
  const [alt, setAlt] = useState(item.alt_text);
  const [cat, setCat] = useState(item.category);
  const [fx, setFx] = useState(item.focal_x);
  const [fy, setFy] = useState(item.focal_y);
  const [usage, setUsage] = useState<string[]>(item.usage_locations ?? []);
  const [showPortfolio, setShowPortfolio] = useState(item.show_in_portfolio);
  const [showHome, setShowHome] = useState(item.show_in_home);

  function toggleUsage(key: string) {
    setUsage((prev) => prev.includes(key) ? prev.filter((u) => u !== key) : [...prev, key]);
  }

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white max-w-3xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-neutral-200">
          <h2 className="font-serif text-xl">Editar foto</h2>
          <button onClick={onClose} className="p-1 hover:bg-neutral-100"><X size={18} /></button>
        </div>
        <div className="p-5 grid md:grid-cols-2 gap-5">
          <div>
            <div className="aspect-square bg-neutral-100 overflow-hidden">
              {url && <img src={url} alt={alt} style={{ objectPosition: `${fx}% ${fy}%` }} className="w-full h-full object-cover" />}
            </div>
            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Enquadramento horizontal: {fx.toFixed(0)}%</label>
                <input type="range" min={0} max={100} value={fx} onChange={(e) => setFx(Number(e.target.value))} className="w-full" />
              </div>
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Enquadramento vertical: {fy.toFixed(0)}%</label>
                <input type="range" min={0} max={100} value={fy} onChange={(e) => setFy(Number(e.target.value))} className="w-full" />
              </div>
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-[11px] tracking-[0.2em] uppercase text-neutral-500 mb-2">Título</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full border border-neutral-300 px-3 py-2" />
            </div>
            <div>
              <label className="block text-[11px] tracking-[0.2em] uppercase text-neutral-500 mb-2">Texto alternativo (SEO / acessibilidade)</label>
              <textarea value={alt} onChange={(e) => setAlt(e.target.value)} rows={2} className="w-full border border-neutral-300 px-3 py-2" />
            </div>
            <div>
              <label className="block text-[11px] tracking-[0.2em] uppercase text-neutral-500 mb-2">Categoria</label>
              <select value={cat} onChange={(e) => setCat(e.target.value)} className="w-full border border-neutral-300 px-3 py-2 bg-white">
                {categories.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-[11px] tracking-[0.2em] uppercase text-neutral-500 mb-2">Locais de uso no site</label>
              <div className="grid grid-cols-1 gap-1.5">
                {USAGE_LOCATIONS.map((u) => (
                  <label key={u.key} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={usage.includes(u.key)} onChange={() => toggleUsage(u.key)} />
                    {u.label}
                  </label>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-neutral-200">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={showPortfolio} onChange={(e) => setShowPortfolio(e.target.checked)} />
                Mostrar no Portfólio
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={showHome} onChange={(e) => setShowHome(e.target.checked)} />
                Mostrar na Página Inicial
              </label>
            </div>

            <div>
              <label className="block text-[11px] tracking-[0.2em] uppercase text-neutral-500 mb-2">Substituir arquivo</label>
              <input type="file" accept="image/jpeg,image/png,image/webp"
                onChange={(e) => e.target.files?.[0] && onReplace(e.target.files[0])}
                className="w-full text-sm" />
              <p className="text-xs text-neutral-500 mt-1 flex items-center gap-1"><Replace size={12} /> Mantém título, categoria, locais de uso e posição.</p>
            </div>
          </div>
        </div>
        <div className="p-5 border-t border-neutral-200 flex justify-end gap-3">
          <button onClick={onClose} className="px-5 py-2.5 text-xs tracking-[0.22em] uppercase border border-neutral-300 hover:bg-neutral-100">Cancelar</button>
          <button
            onClick={() => onSave({
              title, alt_text: alt, category: cat, focal_x: fx, focal_y: fy,
              usage_locations: usage, show_in_portfolio: showPortfolio, show_in_home: showHome,
            })}
            className="bg-ink text-cream px-5 py-2.5 text-xs tracking-[0.22em] uppercase hover:bg-gold hover:text-ink">Salvar</button>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, tone = "muted" }: { label: string; value: number; tone?: "muted" | "ok" | "warn" | "err" }) {
  const color =
    tone === "err" ? "text-red-600" :
    tone === "warn" ? "text-amber-600" :
    tone === "ok" ? "text-emerald-700" : "text-neutral-900";
  return (
    <div className="border border-neutral-200 py-3">
      <p className={`font-serif text-2xl ${color}`}>{value}</p>
      <p className="text-[10px] tracking-[0.2em] uppercase text-neutral-500 mt-1">{label}</p>
    </div>
  );
}
