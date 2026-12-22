import type { Adjust } from "./types";

type Preset = { b?: number; c?: number; s?: number; t?: number; sepia?: number; fade?: number };

export const FILTERS: { id: string; name: string; p: Preset }[] = [
  { id: "none", name: "Original", p: {} },
  { id: "vivid", name: "Vivid", p: { s: 0.35, c: 0.15 } },
  { id: "warm", name: "Warm", p: { t: 0.45, s: 0.1 } },
  { id: "cool", name: "Cool", p: { t: -0.45, c: 0.05 } },
  { id: "fade", name: "Fade", p: { fade: 0.28, c: -0.15, s: -0.2 } },
  { id: "sepia", name: "Sepia", p: { sepia: 0.85, c: 0.05 } },
  { id: "mono", name: "Mono", p: { s: -1 } },
  { id: "noir", name: "Noir", p: { s: -1, c: 0.45, b: -0.05 } },
];

export function isNeutral(a: Adjust) {
  return (
    !a.brightness && !a.contrast && !a.saturation && !a.temperature && !a.sharpen && a.filter === "none"
  );
}

export const adjKey = (a: Adjust) =>
  `${a.brightness}|${a.contrast}|${a.saturation}|${a.temperature}|${a.sharpen}|${a.filter}`;

const clamp8 = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);

/** Applies adjustments and the preset filter to pixels in place. */
export function applyAdjust(img: ImageData, a: Adjust) {
  const p = FILTERS.find((f) => f.id === a.filter)?.p ?? {};
  const b = a.brightness * 0.5 + (p.b ?? 0);
  const c = a.contrast * 0.7 + (p.c ?? 0);
  const sat = Math.max(-1, a.saturation + (p.s ?? 0));
  const t = a.temperature * 0.6 + (p.t ?? 0);
  const fade = p.fade ?? 0;
  const sepia = p.sepia ?? 0;

  // Brightness, contrast, temperature and fade are per-channel curves: one lookup table each.
  const lut = [new Uint8ClampedArray(256), new Uint8ClampedArray(256), new Uint8ClampedArray(256)];
  const shift = [t * 38, t * 6, -t * 38];
  const cf = c >= 0 ? 1 + c * 1.6 : 1 + c;
  for (let ch = 0; ch < 3; ch++) {
    for (let i = 0; i < 256; i++) {
      let v = i + shift[ch];
      v = b >= 0 ? v + (255 - v) * b * 0.9 + b * 20 : v * (1 + b);
      v = (v - 128) * cf + 128;
      if (fade) v = v * (1 - fade) + 255 * fade * 0.55;
      lut[ch][i] = clamp8(v);
    }
  }
  const d = img.data;
  const sf = 1 + sat;
  const doSat = sat !== 0;
  for (let i = 0; i < d.length; i += 4) {
    let r = lut[0][d[i]];
    let g = lut[1][d[i + 1]];
    let bl = lut[2][d[i + 2]];
    if (doSat || sepia) {
      const l = 0.299 * r + 0.587 * g + 0.114 * bl;
      if (doSat) {
        r = l + (r - l) * sf;
        g = l + (g - l) * sf;
        bl = l + (bl - l) * sf;
      }
      if (sepia) {
        r += (l * 1.08 + 18 - r) * sepia;
        g += (l * 0.94 + 6 - g) * sepia;
        bl += (l * 0.72 - 8 - bl) * sepia;
      }
    }
    d[i] = r;
    d[i + 1] = g;
    d[i + 2] = bl;
  }
  if (a.sharpen > 0) sharpen(img, a.sharpen * 0.9);
}

function sharpen(img: ImageData, amount: number) {
  const { width: w, height: h, data: d } = img;
  const src = new Uint8ClampedArray(d);
  const center = 1 + 4 * amount;
  const row = w * 4;
  for (let y = 1; y < h - 1; y++) {
    let i = y * row + 4;
    for (let x = 1; x < w - 1; x++, i += 4) {
      for (let ch = 0; ch < 3; ch++) {
        const j = i + ch;
        d[j] = src[j] * center - amount * (src[j - 4] + src[j + 4] + src[j - row] + src[j + row]);
      }
    }
  }
}

/** Box blur, three passes, on a small canvas. Stands in for ctx.filter, which Safari lacks. */
export function blurPixels(img: ImageData, radius: number) {
  if (radius < 1) return;
  const { width: w, height: h, data: d } = img;
  const tmp = new Uint8ClampedArray(d.length);
  const pass = (src: Uint8ClampedArray, dst: Uint8ClampedArray, len: number, lines: number, step: number, lineStep: number) => {
    const win = radius * 2 + 1;
    for (let l = 0; l < lines; l++) {
      const base = l * lineStep;
      for (let ch = 0; ch < 3; ch++) {
        let sum = 0;
        for (let k = -radius; k <= radius; k++) sum += src[base + Math.min(len - 1, Math.max(0, k)) * step + ch];
        for (let p = 0; p < len; p++) {
          dst[base + p * step + ch] = sum / win;
          const add = Math.min(len - 1, p + radius + 1);
          const sub = Math.max(0, p - radius);
          sum += src[base + add * step + ch] - src[base + sub * step + ch];
        }
      }
      for (let p = 0; p < len; p++) dst[base + p * step + 3] = 255;
    }
  };
  for (let n = 0; n < 3; n++) {
    pass(d, tmp, w, h, 4, w * 4);
    pass(tmp, d, h, w, w * 4, 4);
  }
}
