import type { Track } from "./types";

/* ---------- stickers: vector paths in a 100 x 100 box ---------- */

function star(points: number, inner: number, round = false) {
  let d = "";
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? inner : 46;
    const a = (i * Math.PI) / points - Math.PI / 2;
    d += `${i ? "L" : "M"}${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`;
  }
  return d + "Z" + (round ? "" : "");
}

function flower() {
  let d = "";
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const cx = 50 + 27 * Math.cos(a);
    const cy = 50 + 27 * Math.sin(a);
    d += `M${(cx + 19).toFixed(1)} ${cy.toFixed(1)}a19 19 0 1 0 -38 0a19 19 0 1 0 38 0Z`;
  }
  return d + "M68 50a18 18 0 1 0 -36 0a18 18 0 1 0 36 0Z";
}

export const STICKERS: { id: string; name: string; d: string; alpha?: number }[] = [
  { id: "heart", name: "Heart", d: "M50 88C20 66 6 48 6 32C6 18 17 8 30 8C39 8 46 13 50 20C54 13 61 8 70 8C83 8 94 18 94 32C94 48 80 66 50 88Z" },
  { id: "star", name: "Star", d: star(5, 19) },
  { id: "burst", name: "Burst", d: star(14, 36) },
  { id: "sparkle", name: "Sparkle", d: "M50 2C54 34 66 46 98 50C66 54 54 66 50 98C46 66 34 54 2 50C34 46 46 34 50 2Z" },
  { id: "bolt", name: "Bolt", d: "M58 4L18 56H44L36 96L82 40H54Z" },
  { id: "arrow", name: "Arrow", d: "M8 40H58V20L94 50L58 80V60H8Z" },
  { id: "bubble", name: "Speech bubble", d: "M12 14H88Q96 14 96 22V60Q96 68 88 68H46L26 88V68H12Q4 68 4 60V22Q4 14 12 14Z" },
  { id: "smile", name: "Smile", d: "M95 50a45 45 0 1 0 -90 0a45 45 0 1 0 90 0ZM41 38a6 8 0 1 0 -12 0a6 8 0 1 0 12 0ZM71 38a6 8 0 1 0 -12 0a6 8 0 1 0 12 0ZM26 56Q50 86 74 56Q50 70 26 56Z" },
  { id: "moon", name: "Moon", d: "M66 6A45 45 0 1 0 94 66A37 37 0 0 1 66 6Z" },
  { id: "flower", name: "Flower", d: flower() },
  { id: "dot", name: "Dot", d: "M95 50a45 45 0 1 0 -90 0a45 45 0 1 0 90 0Z" },
  { id: "tape", name: "Tape", d: "M4 34L10 39L4 44L10 49L4 54L10 59L4 66H96L90 61L96 56L90 51L96 46L90 41L96 34Z", alpha: 0.7 },
];

/* ---------- text faces ---------- */

export const FONTS: { id: string; name: string; css: string }[] = [
  { id: "poster", name: "Poster", css: '800 1px "Big Shoulders Display", Impact, sans-serif' },
  { id: "sans", name: "Sans", css: '600 1px "Instrument Sans", system-ui, sans-serif' },
  { id: "serif", name: "Serif", css: '700 1px "Playfair Display", Georgia, serif' },
  { id: "hand", name: "Hand", css: '700 1px "Caveat", "Bradley Hand", cursive' },
  { id: "mono", name: "Mono", css: '500 1px "DM Mono", ui-monospace, monospace' },
  { id: "script", name: "Script", css: '400 1px "Pacifico", "Brush Script MT", cursive' },
];

export const fontCss = (id: string, size: number) =>
  (FONTS.find((f) => f.id === id) ?? FONTS[0]).css.replace("1px", size + "px");

/* ---------- canvas presets ---------- */

export const RATIOS: { id: string; w: number; h: number }[] = [
  { id: "1:1", w: 2000, h: 2000 },
  { id: "4:5", w: 1600, h: 2000 },
  { id: "9:16", w: 1125, h: 2000 },
  { id: "16:9", w: 2000, h: 1125 },
  { id: "2:3", w: 1334, h: 2000 },
  { id: "4:3", w: 2000, h: 1500 },
];

/* ---------- grid layouts for 2 to 25 cells ---------- */

export type Layout = { dir: "rows" | "cols"; counts: number[]; sizes: number[] };

function spread(n: number, k: number, bigFirst: boolean) {
  const base = Math.floor(n / k);
  const extra = n % k;
  const out = Array.from({ length: k }, (_, i) => base + (i < extra ? 1 : 0));
  return bigFirst ? out : out.reverse();
}

export function layoutsFor(n: number): Layout[] {
  const out: Layout[] = [];
  const seen = new Set<string>();
  const add = (dir: "rows" | "cols", counts: number[], sizes?: number[]) => {
    if (counts.some((c) => c < 1 || c > 6) || counts.length > 6) return;
    const l: Layout = { dir, counts, sizes: sizes ?? counts.map(() => 1) };
    // the same picture can come from rows or columns: compare the rectangles
    const sig = layoutRects(l).map((r) => r.map((v) => v.toFixed(2)).join(",")).sort().join(";");
    if (!seen.has(sig)) {
      seen.add(sig);
      out.push(l);
    }
  };
  const ideal = Math.max(1, Math.round(Math.sqrt(n)));
  const ks = [ideal, ideal + 1, ideal - 1, ideal + 2, 1, n].filter((k, i, a) => k >= 1 && k <= n && a.indexOf(k) === i);
  for (const k of ks) {
    for (const dir of ["rows", "cols"] as const) {
      add(dir, spread(n, k, true));
      add(dir, spread(n, k, false));
    }
  }
  if (n >= 3) {
    // one large photo with the rest alongside
    for (const dir of ["cols", "rows"] as const) {
      for (const k of [1, 2, 3]) {
        if (n - 1 >= k) {
          add(dir, [1, ...spread(n - 1, k, true)], [k + 1, ...Array(k).fill(1)]);
          add(dir, [...spread(n - 1, k, true), 1], [...Array(k).fill(1), k + 1]);
        }
      }
    }
  }
  return out.slice(0, 14);
}

/** Cell rectangles of a layout in a unit square, for thumbnails and comparison. */
export function layoutRects(l: Layout): [number, number, number, number][] {
  const total = l.sizes.reduce((a, b) => a + b, 0);
  const rects: [number, number, number, number][] = [];
  let pos = 0;
  l.counts.forEach((count, t) => {
    const size = l.sizes[t] / total;
    for (let i = 0; i < count; i++) {
      rects.push(l.dir === "rows" ? [i / count, pos, 1 / count, size] : [pos, i / count, size, 1 / count]);
    }
    pos += size;
  });
  return rects;
}

export const toTracks = (l: Layout): Track[] =>
  l.counts.map((count, i) => ({ size: l.sizes[i], cells: Array(count).fill(1) }));

/* ---------- templates: plain JSON, positions as fractions of the canvas ---------- */

export type Template = {
  id: string;
  name: string;
  ratio: string;
  background: { type: "color" | "gradient"; color?: string; from?: string; to?: string; angle?: number };
  placeholders: { x: number; y: number; w: number; h: number; rot?: number; radius?: number; border?: number; shadow?: number }[];
  texts: { text: string; x: number; y: number; size: number; font: string; color: string; rot?: number; spacing?: number; highlight?: string; align?: "left" | "center" | "right" }[];
};

export const TEMPLATES: Template[] = [
  {
    id: "postcard",
    name: "Postcard",
    ratio: "4:3",
    background: { type: "color", color: "#f3ead7" },
    placeholders: [
      { x: 0.335, y: 0.5, w: 0.59, h: 0.86 },
      { x: 0.815, y: 0.285, w: 0.29, h: 0.43 },
      { x: 0.815, y: 0.64, w: 0.29, h: 0.2 },
    ],
    texts: [
      { text: "GREETINGS FROM", x: 0.815, y: 0.81, size: 0.045, font: "mono", color: "#8a3b2a", spacing: 0.12 },
      { text: "Lisbon", x: 0.815, y: 0.89, size: 0.13, font: "script", color: "#1f4b6e" },
    ],
  },
  {
    id: "instant",
    name: "Instant prints",
    ratio: "4:5",
    background: { type: "gradient", from: "#dfe8e2", to: "#b9cdc4", angle: 160 },
    placeholders: [
      { x: 0.33, y: 0.3, w: 0.5, h: 0.4, rot: -7, border: 22, shadow: 0.6 },
      { x: 0.68, y: 0.5, w: 0.5, h: 0.4, rot: 5, border: 22, shadow: 0.6 },
      { x: 0.36, y: 0.72, w: 0.5, h: 0.4, rot: -3, border: 22, shadow: 0.6 },
    ],
    texts: [{ text: "weekend, mostly outside", x: 0.6, y: 0.93, size: 0.07, font: "hand", color: "#23352e", rot: -3 }],
  },
  {
    id: "cover",
    name: "Story cover",
    ratio: "9:16",
    background: { type: "gradient", from: "#1b1f3a", to: "#7a2d5c", angle: 200 },
    placeholders: [
      { x: 0.5, y: 0.34, w: 0.84, h: 0.36, radius: 40 },
      { x: 0.29, y: 0.69, w: 0.42, h: 0.28, radius: 40 },
      { x: 0.71, y: 0.69, w: 0.42, h: 0.28, radius: 40 },
    ],
    texts: [
      { text: "VOL. 07", x: 0.5, y: 0.075, size: 0.06, font: "mono", color: "#ffd2e4", spacing: 0.3 },
      { text: "THE LONG\nWAY ROUND", x: 0.5, y: 0.91, size: 0.17, font: "poster", color: "#ffffff" },
    ],
  },
  {
    id: "contact",
    name: "Contact sheet",
    ratio: "1:1",
    background: { type: "color", color: "#15171a" },
    placeholders: [0, 1, 2, 3, 4, 5].map((i) => ({ x: 0.2 + (i % 3) * 0.3, y: 0.3 + Math.floor(i / 3) * 0.34, w: 0.27, h: 0.3 })),
    texts: [
      { text: "ROLL 07  ·  35MM  ·  FRAMES 1–6", x: 0.5, y: 0.075, size: 0.034, font: "mono", color: "#f2c230", spacing: 0.1 },
      { text: "keep 2 and 5", x: 0.72, y: 0.9, size: 0.075, font: "hand", color: "#ff5a5a", rot: -4 },
    ],
  },
];
