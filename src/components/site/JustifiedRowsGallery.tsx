import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export type JustifiedItem = {
  src: string;
  label: string;
  /** Se verdadeiro, força o início de uma nova linha nesta imagem. */
  rowBreak?: boolean;
};

type Props = {
  items: JustifiedItem[];
  onOpen: (index: number) => void;
};

/**
 * Galeria de linhas justificadas e determinísticas.
 *
 * Regras:
 *  - A ordem do DOM é EXATAMENTE a ordem do array `items` (esquerda para
 *    direita, de cima para baixo).
 *  - Nenhuma imagem posterior pode aparecer visualmente antes de uma
 *    imagem anterior. Não usa CSS columns nem `grid-auto-flow: dense`.
 *  - Uma linha é fechada quando (a) o admin marcou `rowBreak` na próxima
 *    foto, (b) a soma dos aspectos não cabe mais na largura, ou (c) o
 *    número máximo de fotos por linha (mobile) foi atingido.
 *  - As imagens são escaladas em altura para ocupar 100% da largura da
 *    linha, preservando a proporção original. Sem crop.
 *  - A última linha de cada grupo (definido por `rowBreak`) NÃO é
 *    esticada — mantém a altura-alvo, evitando exageros visuais.
 */
export function JustifiedRowsGallery({ items, onOpen }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(0);
  const [ratios, setRatios] = useState<Record<string, number>>({});

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setContainerWidth(el.clientWidth);
    });
    ro.observe(el);
    setContainerWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const handleLoad = useCallback((src: string, w: number, h: number) => {
    if (!w || !h) return;
    setRatios((prev) => (prev[src] ? prev : { ...prev, [src]: w / h }));
  }, []);

  const { targetHeight, gap, maxPerRow } = useMemo(() => {
    if (containerWidth < 480) return { targetHeight: 220, gap: 8, maxPerRow: 2 };
    if (containerWidth < 768) return { targetHeight: 240, gap: 12, maxPerRow: 3 };
    if (containerWidth < 1280) return { targetHeight: 280, gap: 14, maxPerRow: 5 };
    return { targetHeight: 320, gap: 16, maxPerRow: 6 };
  }, [containerWidth]);

  // Constrói as linhas com o algoritmo de justificação, respeitando quebras
  // manuais e o limite de itens por linha para telas pequenas.
  const rows = useMemo(() => {
    const out: { items: (JustifiedItem & { ratio: number; width: number; height: number })[] }[] = [];
    if (!containerWidth) return out;

    type Entry = JustifiedItem & { ratio: number };
    let bucket: Entry[] = [];
    // "Grupo" = sequência entre dois rowBreak. Só a última linha de um grupo
    // fica com altura-alvo (não esticada até a borda).
    const groups: Entry[][] = [];
    items.forEach((it, idx) => {
      const ratio = ratios[it.src] ?? 1.5; // fallback razoável até carregar
      const entry: Entry = { ...it, ratio };
      if (idx > 0 && it.rowBreak) {
        groups.push(bucket);
        bucket = [];
      }
      bucket.push(entry);
    });
    if (bucket.length) groups.push(bucket);

    for (const group of groups) {
      let row: Entry[] = [];
      let ratioSum = 0;

      const flushRow = (isLast: boolean) => {
        if (!row.length) return;
        const totalGap = (row.length - 1) * gap;
        const availableWidth = containerWidth - totalGap;
        let height: number;
        if (isLast) {
          height = targetHeight;
          // Se ao usar targetHeight a linha estouraria a largura, escala p/ caber.
          const wouldBe = ratioSum * height;
          if (wouldBe > availableWidth) height = availableWidth / ratioSum;
        } else {
          height = availableWidth / ratioSum;
        }
        out.push({
          items: row.map((e) => ({
            ...e,
            width: e.ratio * height,
            height,
          })),
        });
        row = [];
        ratioSum = 0;
      };

      for (let i = 0; i < group.length; i++) {
        const entry = group[i];
        row.push(entry);
        ratioSum += entry.ratio;
        const idealWidth = ratioSum * targetHeight + (row.length - 1) * gap;
        const reachedMax = row.length >= maxPerRow;
        const fills = idealWidth >= containerWidth;
        const isLastOfGroup = i === group.length - 1;
        if (isLastOfGroup) {
          flushRow(true);
        } else if (fills || reachedMax) {
          flushRow(false);
        }
      }
    }
    return out;
  }, [items, ratios, containerWidth, targetHeight, gap, maxPerRow]);

  // Índice absoluto (na ordem de `items`) usado para `onOpen`.
  const indexBySrc = useMemo(() => {
    const m = new Map<string, number>();
    items.forEach((it, i) => {
      if (!m.has(it.src)) m.set(it.src, i);
    });
    return m;
  }, [items]);

  return (
    <div ref={containerRef} className="w-full">
      {rows.map((row, rIdx) => (
        <div
          key={rIdx}
          className="flex w-full"
          style={{ gap: `${gap}px`, marginTop: rIdx === 0 ? 0 : gap }}
        >
          {row.items.map((it) => {
            const absoluteIdx = indexBySrc.get(it.src) ?? 0;
            return (
              <button
                key={`${it.src}-${absoluteIdx}`}
                onClick={() => onOpen(absoluteIdx)}
                className="relative block group focus:outline-none focus-visible:ring-2 focus-visible:ring-gold overflow-hidden shrink-0"
                aria-label={`Ampliar foto — ${it.label}`}
                style={{ width: `${it.width}px`, height: `${it.height}px` }}
              >
                <img
                  src={it.src}
                  alt={`${it.label} — Amauri & Ayrton Photo Studio, Rio de Janeiro`}
                  loading="lazy"
                  decoding="async"
                  onLoad={(e) => {
                    const img = e.currentTarget;
                    handleLoad(it.src, img.naturalWidth, img.naturalHeight);
                  }}
                  className="block w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                />
                <div className="absolute inset-0 bg-ink/0 group-hover:bg-ink/40 transition-colors duration-500" />
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
