import fullLogoUrl from "@/assets/logo-full-gold.png";

let logoCache: Promise<HTMLImageElement> | null = null;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image load failed"));
    img.src = src;
  });
}

/**
 * Official brand logo (stylized "M" mark + "PHOTO STUDIO" wordmark) in
 * matte gold, on a transparent background. Loaded once per session.
 */
function loadFullLogo(): Promise<HTMLImageElement> {
  if (!logoCache) logoCache = loadImage(fullLogoUrl);
  return logoCache;
}

async function blobToImage(blob: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob);
  try {
    return await loadImage(url);
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 5_000);
  }
}


export type WatermarkOpts = {
  maxWidth?: number;
  quality?: number;
  // Repeated (tiled) layer
  tileOpacity?: number;
  tileFraction?: number;
  angleDeg?: number;
  spacingMul?: number;
  // Central mark
  centerOpacity?: number;
  centerFraction?: number;
};

/**
 * Generates a public JPEG protected with the AA "PHOTO STUDIO" full logo in
 * gold. Two layers are baked into the pixels:
 *   1. A discrete, widely-spaced repeating pattern of the full logo.
 *   2. A single moderately-visible central full logo.
 * Both use the brand gold. Originals stay private; this is the only version
 * exposed to visitors, so it is what gets shown in the grid, in the lightbox,
 * and what a "save as / open in new tab" download receives.
 */
export async function generateWatermarkedBlob(
  source: Blob,
  opts: WatermarkOpts = {},
): Promise<Blob> {
  const {
    maxWidth = 2000,
    quality = 0.86,
    tileOpacity = 0.135,
    tileFraction = 0.075,
    angleDeg = -28,
    spacingMul = 3.6,
    centerOpacity = 0.22,
    centerFraction = 0.28,
  } = opts;

  const [photo, logo] = await Promise.all([blobToImage(source), loadFullLogo()]);

  const scale = Math.min(1, maxWidth / photo.naturalWidth);
  const W = Math.max(1, Math.round(photo.naturalWidth * scale));
  const H = Math.max(1, Math.round(photo.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");

  ctx.drawImage(photo, 0, 0, W, H);

  const logoAspect = (logo.naturalHeight || logo.height) / (logo.naturalWidth || logo.width);

  // -- 1. Discrete repeated pattern (fewer, more spaced, lower opacity) --
  const tileW = Math.max(40, Math.round(W * tileFraction));
  const tileH = Math.round(tileW * logoAspect);
  const spacingX = tileW * spacingMul;
  const spacingY = tileH * spacingMul;

  ctx.save();
  ctx.globalAlpha = tileOpacity;
  ctx.translate(W / 2, H / 2);
  ctx.rotate((angleDeg * Math.PI) / 180);
  const diag = Math.ceil(Math.sqrt(W * W + H * H));
  const cols = Math.ceil(diag / spacingX) + 2;
  const rows = Math.ceil(diag / spacingY) + 2;
  const startX = -Math.floor(cols / 2) * spacingX;
  const startY = -Math.floor(rows / 2) * spacingY;
  for (let r = 0; r < rows; r++) {
    const offsetX = r % 2 === 0 ? 0 : spacingX / 2;
    for (let c = 0; c < cols; c++) {
      ctx.drawImage(
        logo,
        startX + c * spacingX + offsetX,
        startY + r * spacingY,
        tileW,
        tileH,
      );
    }
  }
  ctx.restore();

  // -- 2. Central logo (larger, moderate opacity) --
  const centerW = Math.round(W * centerFraction);
  const centerH = Math.round(centerW * logoAspect);
  const centerX = Math.round((W - centerW) / 2);
  const centerY = Math.round((H - centerH) / 2);
  ctx.save();
  ctx.globalAlpha = centerOpacity;
  ctx.drawImage(logo, centerX, centerY, centerW, centerH);
  ctx.restore();

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("toBlob failed"))),
      "image/jpeg",
      quality,
    );
  });
}

export function watermarkedPathFor(originalPath: string): string {
  // e.g. gestante/uuid.jpg -> gestante/wm/uuid.jpg
  const slash = originalPath.lastIndexOf("/");
  const dir = slash >= 0 ? originalPath.slice(0, slash) : "";
  const file = slash >= 0 ? originalPath.slice(slash + 1) : originalPath;
  const dot = file.lastIndexOf(".");
  const stem = dot >= 0 ? file.slice(0, dot) : file;
  return `${dir ? dir + "/" : ""}wm/${stem}.jpg`;
}
