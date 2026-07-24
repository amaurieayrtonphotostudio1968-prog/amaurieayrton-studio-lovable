import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import {
  DndContext,
  PointerSensor,
  TouchSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
  DragOverlay,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Filter, Save, RotateCcw, EyeOff, CornerDownLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getMediaUrl, type MediaItem } from "@/lib/media";
import { useAllGalleryCategories } from "@/lib/gallery-categories";
import { fetchPortfolioItems, PORTFOLIO_QUERY_KEY } from "@/lib/portfolio-gallery";


export const Route = createFileRoute("/_authenticated/admin/curadoria")({
  component: CuradoriaPage,
  head: () => ({ meta: [{ title: "Curadoria — Galeria" }, { name: "robots", content: "noindex" }] }),
});

type Card = MediaItem & { url: string };

function CuradoriaPage() {
  const qc = useQueryClient();
  const [filterCat, setFilterCat] = useState<string>("all");
  const [order, setOrder] = useState<Card[]>([]);
  const [initialSnapshot, setInitialSnapshot] = useState<{ id: string; row_break: boolean }[]>([]);
  const [saving, setSaving] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const { data: categoryRows = [] } = useAllGalleryCategories();
  const CATEGORIES = useMemo(() => categoryRows.map((c) => ({ key: c.slug, label: c.name })), [categoryRows]);

  const { data: items = [], isLoading } = useQuery({
    queryKey: PORTFOLIO_QUERY_KEY,
    queryFn: fetchPortfolioItems,
  });


  // Resolve URLs (originais — para curadoria interna preferimos a original quando existe).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const withUrls = await Promise.all(
        items.map(async (m) => ({
          ...m,
          url: (await getMediaUrl(m.watermarked_path ?? m.storage_path)) ?? "",
        })),
      );
      if (cancelled) return;
      const filtered = withUrls.filter((m) => m.url);
      setOrder(filtered);
      setInitialSnapshot(filtered.map((m) => ({ id: m.id, row_break: m.row_break })));
    })();
    return () => {
      cancelled = true;
    };
  }, [items]);

  const visible = useMemo(
    () => (filterCat === "all" ? order : order.filter((m) => m.category === filterCat)),
    [order, filterCat],
  );
  const visibleIds = useMemo(() => visible.map((m) => m.id), [visible]);

  const dirty = useMemo(
    () =>
      order.length !== initialSnapshot.length ||
      order.some((m, i) => m.id !== initialSnapshot[i]?.id || m.row_break !== initialSnapshot[i]?.row_break),
    [order, initialSnapshot],
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragStart(e: DragStartEvent) {
    setActiveId(String(e.active.id));
  }

  function handleDragEnd(e: DragEndEvent) {
    setActiveId(null);
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIdx = order.findIndex((m) => m.id === active.id);
    const newIdx = order.findIndex((m) => m.id === over.id);
    if (oldIdx < 0 || newIdx < 0) return;
    setOrder((prev) => arrayMove(prev, oldIdx, newIdx));
  }

  const saveMutation = useMutation({
    mutationFn: async (list: Card[]) => {
      // Persiste posição sequencial + quebra de linha (row_break). O primeiro
      // item nunca pode iniciar uma nova linha — normalizamos para false.
      await Promise.all(
        list.map((m, i) =>
          supabase
            .from("media_items")
            .update({ position: i + 1, row_break: i === 0 ? false : m.row_break })
            .eq("id", m.id),
        ),
      );
    },
    onSuccess: () => {
      setInitialSnapshot(order.map((m, i) => ({ id: m.id, row_break: i === 0 ? false : m.row_break })));
      setMsg("Ordem salva com sucesso.");
      qc.invalidateQueries({ queryKey: PORTFOLIO_QUERY_KEY });
      qc.invalidateQueries({ queryKey: ["media-items"] });
      qc.invalidateQueries({ queryKey: ["public-media"] });

      setTimeout(() => setMsg(null), 2500);
    },
    onError: (e: Error) => setMsg(`Erro: ${e.message}`),
  });

  const toggleMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("media_items")
        .update({ show_in_portfolio: false })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_data, id) => {
      setOrder((prev) => prev.filter((m) => m.id !== id));
      setInitialSnapshot((prev) => prev.filter((x) => x.id !== id));
      qc.invalidateQueries({ queryKey: PORTFOLIO_QUERY_KEY });
      qc.invalidateQueries({ queryKey: ["media-items"] });
      qc.invalidateQueries({ queryKey: ["public-media"] });
      setMsg("Foto removida do portfólio.");
      setTimeout(() => setMsg(null), 2500);
    },
    onError: (e: Error) => setMsg(`Erro: ${e.message}`),
  });

  function handleTogglePortfolio(card: Card) {
    if (!confirm(`Remover "${card.title}" do portfólio público?\n\nA foto continuará na biblioteca e pode ser reativada em Fotos.`)) return;
    toggleMutation.mutate(card.id);
  }

  function handleToggleRowBreak(card: Card) {
    setOrder((prev) => prev.map((m) => (m.id === card.id ? { ...m, row_break: !m.row_break } : m)));
  }

  async function handleSave() {
    setSaving(true);
    try {
      await saveMutation.mutateAsync(order);
    } finally {
      setSaving(false);
    }
  }

  function handleReset() {
    const byId = new Map(order.map((m) => [m.id, m]));
    setOrder(
      initialSnapshot
        .map((s) => {
          const card = byId.get(s.id);
          return card ? { ...card, row_break: s.row_break } : null;
        })
        .filter((x): x is Card => Boolean(x)),
    );
  }

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-2">
        <div>
          <h1 className="font-serif text-3xl">Curadoria da galeria</h1>
          <p className="text-neutral-600 mt-2 max-w-2xl">
            Arraste as fotos para organizar visualmente o portfólio público. Aproxime imagens do mesmo
            ensaio, monte sequências e crie uma narrativa fotográfica. A ordem definida aqui é a mesma
            exibida no site.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleReset}
            disabled={!dirty || saving}
            className="inline-flex items-center gap-2 border border-neutral-300 text-neutral-700 px-4 py-2.5 text-xs tracking-[0.22em] uppercase hover:bg-neutral-100 transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <RotateCcw size={14} /> Reverter
          </button>
          <button
            onClick={handleSave}
            disabled={!dirty || saving}
            className="inline-flex items-center gap-2 bg-ink text-cream px-5 py-2.5 text-xs tracking-[0.22em] uppercase hover:bg-gold hover:text-ink transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Save size={14} /> {saving ? "Salvando..." : dirty ? "Salvar ordem" : "Tudo salvo"}
          </button>
        </div>
      </div>

      {msg && (
        <p className={`text-sm mb-4 ${msg.startsWith("Erro") ? "text-red-600" : "text-emerald-700"}`}>
          {msg}
        </p>
      )}

      <div className="flex items-center gap-2 mb-6 mt-4 flex-wrap">
        <Filter size={14} className="text-neutral-500" />
        <button
          onClick={() => setFilterCat("all")}
          className={`px-3 py-1.5 text-[11px] tracking-[0.22em] uppercase border transition ${
            filterCat === "all"
              ? "bg-ink text-cream border-ink"
              : "border-neutral-300 text-neutral-600 hover:border-ink"
          }`}
        >
          Todas
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c.key}
            onClick={() => setFilterCat(c.key)}
            className={`px-3 py-1.5 text-[11px] tracking-[0.22em] uppercase border transition ${
              filterCat === c.key
                ? "bg-ink text-cream border-ink"
                : "border-neutral-300 text-neutral-600 hover:border-ink"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {isLoading && <p className="text-neutral-500">Carregando fotos...</p>}
      {!isLoading && order.length === 0 && (
        <p className="text-neutral-500">
          Nenhuma foto marcada como "portfólio". Ative fotos em Fotos para curá-las aqui.
        </p>
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setActiveId(null)}
      >
        <SortableContext items={visibleIds} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {visible.map((m) => (
              <SortableCard
                key={m.id}
                card={m}
                index={order.findIndex((x) => x.id === m.id)}
                onRemove={handleTogglePortfolio}
                onToggleRowBreak={handleToggleRowBreak}
                canBreak={order.findIndex((x) => x.id === m.id) > 0}
              />
            ))}

          </div>
        </SortableContext>
        <DragOverlay dropAnimation={{ duration: 220, easing: "cubic-bezier(0.2, 0, 0, 1)" }}>
          {activeId ? (
            <CardPreview card={order.find((m) => m.id === activeId)!} floating />
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}

function SortableCard({
  card,
  index,
  onRemove,
  onToggleRowBreak,
  canBreak,
}: {
  card: Card;
  index: number;
  onRemove: (card: Card) => void;
  onToggleRowBreak: (card: Card) => void;
  canBreak: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: card.id,
  });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.35 : 1,
  };
  const isBreak = canBreak && card.row_break;
  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`relative group ${isBreak ? "pl-2 border-l-4 border-gold" : ""}`}
    >
      <CardPreview card={card} index={index} isBreak={isBreak} />
      <button
        {...attributes}
        {...listeners}
        aria-label="Arrastar"
        className="absolute top-2 right-2 z-10 bg-ink/80 text-cream p-1.5 rounded cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 focus:opacity-100 transition"
      >
        <GripVertical size={14} />
      </button>
      <button
        type="button"
        onClick={() => onRemove(card)}
        aria-label="Remover do portfólio"
        title="Remover do portfólio"
        className="absolute top-2 left-2 z-10 bg-ink/80 text-cream p-1.5 rounded opacity-0 group-hover:opacity-100 focus:opacity-100 transition hover:bg-red-600"
      >
        <EyeOff size={14} />
      </button>
      {canBreak && (
        <button
          type="button"
          onClick={() => onToggleRowBreak(card)}
          aria-label={isBreak ? "Remover quebra de linha" : "Começar nova linha aqui"}
          title={isBreak ? "Remover quebra de linha" : "Começar nova linha aqui"}
          className={`absolute bottom-8 left-2 z-10 p-1.5 rounded transition ${
            isBreak
              ? "bg-gold text-ink opacity-100"
              : "bg-ink/80 text-cream opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-gold hover:text-ink"
          }`}
        >
          <CornerDownLeft size={14} />
        </button>
      )}
    </div>
  );
}

function CardPreview({
  card,
  index,
  floating,
  isBreak,
}: {
  card: Card;
  index?: number;
  floating?: boolean;
  isBreak?: boolean;
}) {
  return (
    <div
      className={`relative overflow-hidden bg-neutral-100 border border-neutral-200 ${
        floating ? "shadow-2xl ring-2 ring-gold scale-[1.03]" : ""
      }`}
    >
      <div className="bg-neutral-100">
        <img
          src={card.url}
          alt={card.alt_text || card.title}
          loading="lazy"
          className="w-full h-auto max-h-72 object-contain"
        />
      </div>
      {typeof index === "number" && (
        <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-ink/85 to-transparent px-2 py-1.5 text-[10px] tracking-[0.2em] uppercase text-cream/90 flex items-center justify-between">
          <span>
            #{index + 1}
            {isBreak && <span className="ml-2 text-gold">↵ nova linha</span>}
          </span>
          <span className="truncate ml-2 opacity-80">{card.category}</span>
        </div>
      )}
    </div>
  );
}
