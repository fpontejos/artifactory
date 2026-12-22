import type { Doc, ImgRef, Rect } from "./types";
import { assets, blurredProxy, decodeFull, editedProxy, makeCanvas } from "./assets";
import { applyAdjust, isNeutral } from "./pixels";
import { drawImageInFrame, gridGeometry, renderDoc, type Provider } from "./render";

/** Pixels for the editor: proxies, with edits cached. */
export const editorProvider: Provider = {
  image(ref) {
    const c = editedProxy(ref.asset, ref.adj);
    return c ? { src: c, w: c.width, h: c.height } : null;
  },
  bgImage(asset, blur) {
    const c = blur === null ? assets.get(asset)?.proxy : blurredProxy(asset, blur);
    return c ? { src: c, w: c.width, h: c.height } : null;
  },
};

export type ExportOptions = { format: "jpeg" | "png"; quality: number; edge: number; transparent: boolean };

/**
 * Rasterises the scene from the original files. Each frame is cut from its full-resolution
 * photo at output size and edited there, one photo in memory at a time.
 */
export async function exportDoc(d: Doc, o: ExportOptions, progress: (text: string) => void) {
  const k = o.edge / Math.max(d.w, d.h);
  const frames: { ref: ImgRef; r: Rect }[] = [];
  if (d.mode === "grid") {
    const { cells } = gridGeometry(d);
    cells.forEach((r, i) => d.grid.slots[i] && frames.push({ ref: d.grid.slots[i]!, r }));
  } else {
    for (const it of d.items) if (it.kind === "image" && it.img) frames.push({ ref: it.img, r: { x: 0, y: 0, w: it.w, h: it.h } });
  }

  const tiles = new Map<ImgRef, HTMLCanvasElement>();
  let n = 0;
  for (const { ref, r } of frames) {
    progress(`Rendering photo ${++n} of ${frames.length}`);
    await new Promise((res) => setTimeout(res, 0));
    const full = await decodeFull(ref.asset);
    if (!full) continue;
    const tile = makeCanvas(r.w * k, r.h * k);
    const ctx = tile.getContext("2d", { willReadFrequently: !isNeutral(ref.adj) })!;
    ctx.imageSmoothingQuality = "high";
    ctx.translate(tile.width / 2, tile.height / 2);
    drawImageInFrame(ctx, full, ref, tile.width, tile.height);
    full.close();
    if (!isNeutral(ref.adj)) {
      const data = ctx.getImageData(0, 0, tile.width, tile.height);
      applyAdjust(data, ref.adj);
      ctx.putImageData(data, 0, 0);
    }
    tiles.set(ref, tile);
  }

  progress("Compositing");
  await new Promise((res) => setTimeout(res, 0));
  const bgFull = d.bg.type === "image" && d.bg.asset && !o.transparent ? await decodeFull(d.bg.asset) : null;
  const out = makeCanvas(d.w * k, d.h * k);
  const ctx = out.getContext("2d")!;
  renderDoc(
    ctx,
    d,
    out.width / d.w,
    {
      image: () => null,
      tile: (ref) => tiles.get(ref),
      bgImage: (asset, blur) => (blur === null && bgFull ? bgFull : editorProvider.bgImage(asset, blur)),
    },
    { transparent: o.transparent && o.format === "png" },
  );
  bgFull?.close();
  tiles.clear();

  progress("Encoding");
  const blob = await new Promise<Blob | null>((res) =>
    out.toBlob(res, o.format === "png" ? "image/png" : "image/jpeg", o.format === "png" ? undefined : o.quality),
  );
  if (!blob) throw new Error("The browser could not encode an image this large. Try a smaller size.");
  return { blob, w: out.width, h: out.height };
}
