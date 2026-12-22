import type { Doc, ImageItem, ImgRef, Item, Rect, StickerItem, TextItem } from "./types";
import { STICKERS, fontCss } from "./catalog";

type Src = { src: CanvasImageSource; w: number; h: number };

/** Where the renderer gets pixels. The editor passes proxies; export passes full-resolution tiles. */
export type Provider = {
  image(ref: ImgRef): Src | null;
  tile?(ref: ImgRef): HTMLCanvasElement | undefined;
  bgImage(asset: string, blur: number | null): Src | null;
};

export const unit = (d: Doc) => Math.min(d.w, d.h) / 1000;

/* ---------- grid geometry ---------- */

export type Divider = { kind: "track"; t: number; rect: Rect } | { kind: "cell"; t: number; i: number; rect: Rect };

export function gridGeometry(d: Doc) {
  const g = d.grid;
  const u = unit(d);
  const o = g.outer * u;
  const gap = g.gap * u;
  const rows = g.dir === "rows";
  const mainLen = (rows ? d.h : d.w) - 2 * o - gap * (g.tracks.length - 1);
  const crossLen = (rows ? d.w : d.h) - 2 * o;
  const total = g.tracks.reduce((a, t) => a + t.size, 0);
  const cells: Rect[] = [];
  const dividers: Divider[] = [];
  let pos = o;
  g.tracks.forEach((track, t) => {
    const size = (mainLen * track.size) / total;
    const inner = crossLen - gap * (track.cells.length - 1);
    const sum = track.cells.reduce((a, b) => a + b, 0);
    let cp = o;
    track.cells.forEach((weight, i) => {
      const cs = (inner * weight) / sum;
      cells.push(rows ? { x: cp, y: pos, w: cs, h: size } : { x: pos, y: cp, w: size, h: cs });
      if (i < track.cells.length - 1) {
        dividers.push({ kind: "cell", t, i, rect: rows ? { x: cp + cs, y: pos, w: gap, h: size } : { x: pos, y: cp + cs, w: size, h: gap } });
      }
      cp += cs + gap;
    });
    if (t < g.tracks.length - 1) {
      dividers.push({ kind: "track", t, rect: rows ? { x: o, y: pos + size, w: crossLen, h: gap } : { x: pos + size, y: o, w: gap, h: crossLen } });
    }
    pos += size + gap;
  });
  return { cells, dividers, mainLen, crossLen, gap };
}

/* ---------- drawing helpers ---------- */

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Draws a photo into a w x h frame centred on the origin, with its pan, zoom, rotation and flips. */
export function drawImageInFrame(ctx: CanvasRenderingContext2D, s: Src, ref: ImgRef, w: number, h: number) {
  const { scale, maxX, maxY } = frameFit(s.w, s.h, ref, w, h);
  ctx.translate(clamp(ref.px, maxX) * w, clamp(ref.py, maxY) * h);
  ctx.rotate((ref.rot * Math.PI) / 180);
  ctx.scale(ref.flipH ? -1 : 1, ref.flipV ? -1 : 1);
  ctx.drawImage(s.src, (-s.w * scale) / 2, (-s.h * scale) / 2, s.w * scale, s.h * scale);
}

export const MIN_ZOOM = 0.2;
export const MAX_ZOOM = 5;
export const clamp = (v: number, max: number) => Math.max(-max, Math.min(max, v));

/**
 * Size of a photo in a w x h frame. At zoom 1 the photo, turned by its angle, just covers the
 * frame. maxX and maxY bound the pan (in frame widths and heights) so that part of the photo
 * always stays inside the frame.
 */
export function frameFit(iw: number, ih: number, ref: ImgRef, w: number, h: number) {
  const a = (ref.rot * Math.PI) / 180;
  const c = Math.abs(Math.cos(a));
  const s = Math.abs(Math.sin(a));
  const scale = Math.max((w * c + h * s) / iw, (w * s + h * c) / ih) * ref.zoom;
  // the box the turned photo occupies
  const bw = (iw * c + ih * s) * scale;
  const bh = (iw * s + ih * c) * scale;
  return { scale, maxX: (0.7 * (w + bw)) / 2 / w, maxY: (0.7 * (h + bh)) / 2 / h };
}

function drawCover(ctx: CanvasRenderingContext2D, s: Src, w: number, h: number) {
  const k = Math.max(w / s.w, h / s.h);
  ctx.drawImage(s.src, (w - s.w * k) / 2, (h - s.h * k) / 2, s.w * k, s.h * k);
}

function drawFrame(ctx: CanvasRenderingContext2D, ref: ImgRef | null, r: Rect, radius: number, P: Provider, empty: boolean) {
  ctx.save();
  roundRect(ctx, r.x, r.y, r.w, r.h, radius);
  ctx.clip();
  const tile = ref && P.tile?.(ref);
  const img = ref && !tile ? P.image(ref) : null;
  if (tile) {
    ctx.drawImage(tile, r.x, r.y, r.w, r.h);
  } else if (ref && img) {
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
    drawImageInFrame(ctx, img, ref, r.w, r.h);
  } else if (empty) {
    // An empty frame, shown in the editor only: the system's slot fill under a dashed
    // muted-foreground outline, with a plus. Sizes are in document units.
    const t = ctx.getTransform();
    const line = (2 * Math.min(window.devicePixelRatio || 1, 2.5)) / Math.hypot(t.a, t.b); // stroke-mark, 2 CSS px
    ctx.fillStyle = "#ECEEF0";
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = "#5E5E66";
    ctx.lineWidth = line;
    ctx.setLineDash([line * 3, line * 2.5]);
    ctx.strokeRect(r.x + line / 2, r.y + line / 2, r.w - line, r.h - line);
    ctx.setLineDash([]);
    const arm = Math.min(Math.min(r.w, r.h) * 0.12, line * 5);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(r.x + r.w / 2 - arm, r.y + r.h / 2);
    ctx.lineTo(r.x + r.w / 2 + arm, r.y + r.h / 2);
    ctx.moveTo(r.x + r.w / 2, r.y + r.h / 2 - arm);
    ctx.lineTo(r.x + r.w / 2, r.y + r.h / 2 + arm);
    ctx.stroke();
  }
  ctx.restore();
}

/* ---------- text ---------- */

let measurer: CanvasRenderingContext2D | null = null;
const mctx = () => (measurer ??= document.createElement("canvas").getContext("2d")!);

function lineWidth(ctx: CanvasRenderingContext2D, line: string, spacing: number) {
  if (!spacing) return ctx.measureText(line).width;
  let w = 0;
  for (const ch of line) w += ctx.measureText(ch).width + spacing;
  return Math.max(0, w - spacing);
}

export function textLayout(t: TextItem) {
  const ctx = mctx();
  ctx.font = fontCss(t.font, t.size);
  const lines = (t.text || " ").split("\n");
  const spacing = t.spacing * t.size;
  const widths = lines.map((l) => lineWidth(ctx, l, spacing));
  const lh = t.size * t.lineHeight;
  return { lines, widths, lh, spacing, w: Math.max(t.size * 0.4, ...widths), h: lh * lines.length };
}

function drawText(ctx: CanvasRenderingContext2D, t: TextItem, k: number) {
  const L = textLayout(t);
  ctx.font = fontCss(t.font, t.size);
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.lineJoin = "round";
  const pad = t.size * 0.18;
  const startX = (i: number) => (t.align === "left" ? -L.w / 2 : t.align === "right" ? L.w / 2 - L.widths[i] : -L.widths[i] / 2);
  const each = (fn: (line: string, x: number, y: number, i: number) => void) =>
    L.lines.forEach((line, i) => fn(line, startX(i), -L.h / 2 + L.lh * (i + 0.5), i));
  const put = (line: string, x: number, y: number, stroke: boolean) => {
    if (!L.spacing) return stroke ? ctx.strokeText(line, x, y) : ctx.fillText(line, x, y);
    for (const ch of line) {
      if (stroke) ctx.strokeText(ch, x, y);
      else ctx.fillText(ch, x, y);
      x += ctx.measureText(ch).width + L.spacing;
    }
  };
  if (t.highlight) {
    ctx.fillStyle = t.highlight;
    each((line, x, y, i) => {
      if (!line.trim()) return;
      // Pad from the glyphs, not the line box, so tight line heights keep room above and
      // below the letters. Lines never get shorter than the line height, so they still join.
      const m = ctx.measureText(line);
      const up = Math.max(L.lh / 2, m.actualBoundingBoxAscent + pad);
      const down = Math.max(L.lh / 2, m.actualBoundingBoxDescent + pad);
      ctx.fillRect(x - pad * 1.4, y - up, L.widths[i] + pad * 2.8, up + down);
    });
  }
  if (t.shadow > 0) {
    // canvas shadows ignore the transform, so scale them by hand
    ctx.save();
    ctx.shadowColor = t.shadowColor;
    ctx.shadowBlur = t.shadow * t.size * 0.35 * k;
    ctx.shadowOffsetY = t.shadow * t.size * 0.12 * k;
    ctx.fillStyle = t.outline > 0 ? t.outlineColor : t.color;
    if (t.outline > 0) {
      ctx.strokeStyle = t.outlineColor;
      ctx.lineWidth = t.outline * t.size * 0.3;
      each((l, x, y) => put(l, x, y, true));
    } else each((l, x, y) => put(l, x, y, false));
    ctx.restore();
  }
  if (t.outline > 0) {
    ctx.strokeStyle = t.outlineColor;
    ctx.lineWidth = t.outline * t.size * 0.3;
    each((l, x, y) => put(l, x, y, true));
  }
  ctx.fillStyle = t.color;
  each((l, x, y) => put(l, x, y, false));
}

/* ---------- items ---------- */

const paths = new Map<string, Path2D>();
function drawSticker(ctx: CanvasRenderingContext2D, s: StickerItem) {
  const def = STICKERS.find((x) => x.id === s.sticker);
  if (!def) return;
  let p = paths.get(def.id);
  if (!p) paths.set(def.id, (p = new Path2D(def.d)));
  const k = s.size / 100;
  ctx.scale(k, k);
  ctx.translate(-50, -50);
  ctx.globalAlpha *= def.alpha ?? 1;
  ctx.fillStyle = s.color;
  ctx.fill(p, "evenodd");
}

function drawImageItem(ctx: CanvasRenderingContext2D, it: ImageItem, d: Doc, P: Provider, k: number, empty: boolean) {
  const u = unit(d);
  const b = it.border * u;
  const r: Rect = { x: -it.w / 2, y: -it.h / 2, w: it.w, h: it.h };
  if (it.shadow > 0 || b > 0) {
    ctx.save();
    if (it.shadow > 0) {
      ctx.shadowColor = `rgba(0,0,0,${0.2 + it.shadow * 0.3})`;
      ctx.shadowBlur = it.shadow * 46 * u * k;
      ctx.shadowOffsetY = it.shadow * 16 * u * k;
    }
    ctx.fillStyle = b > 0 ? it.borderColor : "#000";
    roundRect(ctx, r.x - b, r.y - b, r.w + 2 * b, r.h + 2 * b + (b > 0 ? b * 2.2 : 0), it.radius * u + b * 0.2);
    ctx.fill();
    ctx.restore();
  }
  drawFrame(ctx, it.img, r, it.radius * u, P, empty);
}

export function itemBox(it: Item): { w: number; h: number } {
  if (it.kind === "image") return { w: it.w, h: it.h };
  if (it.kind === "sticker") return { w: it.size, h: it.size };
  const L = textLayout(it);
  return { w: L.w + it.size * 0.3, h: L.h };
}

export const visibleItems = (d: Doc) => (d.mode === "free" ? d.items : d.items.filter((i) => i.kind !== "image"));

/* ---------- the scene ---------- */

export function renderDoc(
  ctx: CanvasRenderingContext2D,
  d: Doc,
  k: number,
  P: Provider,
  opts: { transparent?: boolean; empty?: boolean } = {},
) {
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.clearRect(0, 0, d.w, d.h);
  ctx.imageSmoothingQuality = "high";

  if (!opts.transparent) {
    const bg = d.bg;
    ctx.fillStyle = bg.color;
    ctx.fillRect(0, 0, d.w, d.h);
    if (bg.type === "gradient") {
      const a = (bg.angle * Math.PI) / 180;
      const dx = Math.sin(a);
      const dy = -Math.cos(a);
      const len = (Math.abs(d.w * dx) + Math.abs(d.h * dy)) / 2;
      const g = ctx.createLinearGradient(d.w / 2 - dx * len, d.h / 2 - dy * len, d.w / 2 + dx * len, d.h / 2 + dy * len);
      g.addColorStop(0, bg.from);
      g.addColorStop(1, bg.to);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, d.w, d.h);
    } else if ((bg.type === "blur" || bg.type === "image") && bg.asset) {
      const s = P.bgImage(bg.asset, bg.type === "blur" ? bg.blur : null);
      if (s) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, d.w, d.h);
        ctx.clip();
        // blurred edges fade toward transparent, so overscan a little
        if (bg.type === "blur") {
          ctx.translate(d.w / 2, d.h / 2);
          ctx.scale(1.08, 1.08);
          ctx.translate(-d.w / 2, -d.h / 2);
        }
        drawCover(ctx, s, d.w, d.h);
        ctx.restore();
      }
    }
  }

  if (d.mode === "grid") {
    const { cells } = gridGeometry(d);
    const radius = d.grid.radius * unit(d);
    cells.forEach((r, i) => drawFrame(ctx, d.grid.slots[i] ?? null, r, radius, P, !!opts.empty));
  }

  for (const it of visibleItems(d)) {
    ctx.save();
    ctx.translate(it.x, it.y);
    ctx.rotate((it.rot * Math.PI) / 180);
    if (it.kind === "image") drawImageItem(ctx, it, d, P, k, !!opts.empty);
    else if (it.kind === "text") drawText(ctx, it, k);
    else drawSticker(ctx, it);
    ctx.restore();
  }

  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const s of d.strokes) {
    ctx.globalAlpha = s.opacity;
    ctx.strokeStyle = s.color;
    ctx.fillStyle = s.color;
    ctx.lineWidth = s.width;
    ctx.beginPath();
    if (s.pts.length <= 2) {
      ctx.arc(s.pts[0], s.pts[1], s.width / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.moveTo(s.pts[0], s.pts[1]);
      for (let i = 2; i < s.pts.length - 2; i += 2) {
        // smooth through midpoints
        ctx.quadraticCurveTo(s.pts[i], s.pts[i + 1], (s.pts[i] + s.pts[i + 2]) / 2, (s.pts[i + 1] + s.pts[i + 3]) / 2);
      }
      ctx.lineTo(s.pts[s.pts.length - 2], s.pts[s.pts.length - 1]);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

/* ---------- hit testing ---------- */

export function toLocal(it: Item, x: number, y: number) {
  const a = (-it.rot * Math.PI) / 180;
  const dx = x - it.x;
  const dy = y - it.y;
  return { x: dx * Math.cos(a) - dy * Math.sin(a), y: dx * Math.sin(a) + dy * Math.cos(a) };
}

export function hitItem(d: Doc, x: number, y: number, slack: number): Item | null {
  const list = visibleItems(d);
  for (let i = list.length - 1; i >= 0; i--) {
    const it = list[i];
    const b = itemBox(it);
    const p = toLocal(it, x, y);
    if (Math.abs(p.x) <= b.w / 2 + slack && Math.abs(p.y) <= b.h / 2 + slack) return it;
  }
  return null;
}

export const inRect = (r: Rect, x: number, y: number, slack = 0) =>
  x >= r.x - slack && x <= r.x + r.w + slack && y >= r.y - slack && y <= r.y + r.h + slack;
