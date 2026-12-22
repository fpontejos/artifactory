import type { Adjust } from "./types";
import { adjKey, applyAdjust, blurPixels, isNeutral } from "./pixels";

export type Asset = {
  id: string;
  name: string;
  w: number;
  h: number;
  blob: Blob; // the original file, kept for full-resolution export
  proxy: HTMLCanvasElement; // downscaled copy used while editing
  thumb: string;
  sample: boolean;
};

export const assets = new Map<string, Asset>();
export const MAX_ASSETS = 25;

const smallScreen = typeof window !== "undefined" && window.innerWidth < 700;
const PROXY_EDGE = smallScreen ? 800 : 1200;

export function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

/* ---------- storage (IndexedDB, best effort) ---------- */

let dbp: Promise<IDBDatabase | null> | null = null;
function db() {
  dbp ??= new Promise((resolve) => {
    // some embedded views never answer; carry on without storage rather than wait
    setTimeout(() => resolve(null), 2500);
    try {
      const req = indexedDB.open("collage-studio", 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore("kv");
        req.result.createObjectStore("assets");
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbp;
}

async function tx<T>(store: string, mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  const d = await db();
  if (!d) return undefined;
  return new Promise((resolve) => {
    try {
      const req = run(d.transaction(store, mode).objectStore(store));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(undefined);
    } catch {
      resolve(undefined);
    }
  });
}

export const saveDraft = (json: string) => tx("kv", "readwrite", (s) => s.put(json, "draft"));
export const loadDraft = () => tx<string>("kv", "readonly", (s) => s.get("draft"));

type Stored = { id: string; name: string; blob: Blob; sample: boolean };

export async function loadStoredAssets() {
  const rows = (await tx<Stored[]>("assets", "readonly", (s) => s.getAll())) ?? [];
  for (const row of rows) {
    try {
      await register(row.id, row.name, row.blob, row.sample, false);
    } catch {
      // an unreadable stored image is skipped; frames that used it show as empty
    }
  }
}

/* ---------- decoding ---------- */

async function decode(blob: Blob): Promise<ImageBitmap | HTMLImageElement> {
  try {
    return await createImageBitmap(blob);
  } catch {
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }
}

const sizeOf = (s: ImageBitmap | HTMLImageElement) =>
  "naturalWidth" in s ? { w: s.naturalWidth, h: s.naturalHeight } : { w: s.width, h: s.height };

/** Decodes an original at full resolution. The caller closes it. */
export async function decodeFull(id: string) {
  const a = assets.get(id);
  if (!a) return null;
  const src = await decode(a.blob);
  return { src, ...sizeOf(src), close: () => "close" in src && src.close() };
}

async function register(id: string, name: string, blob: Blob, sample: boolean, store: boolean) {
  const src = await decode(blob);
  const { w, h } = sizeOf(src);
  if (!w || !h) throw new Error("empty image");
  const k = Math.min(1, PROXY_EDGE / Math.max(w, h));
  const proxy = makeCanvas(w * k, h * k);
  const pc = proxy.getContext("2d")!;
  pc.imageSmoothingQuality = "high";
  pc.drawImage(src, 0, 0, proxy.width, proxy.height);
  if ("close" in src) src.close();
  const tk = 112 / Math.min(proxy.width, proxy.height);
  const t = makeCanvas(proxy.width * tk, proxy.height * tk);
  t.getContext("2d")!.drawImage(proxy, 0, 0, t.width, t.height);
  const asset: Asset = { id, name, w, h, blob, proxy, thumb: t.toDataURL("image/jpeg", 0.7), sample };
  assets.set(id, asset);
  if (store) void tx("assets", "readwrite", (s) => s.put({ id, name, blob, sample } satisfies Stored, id));
  return asset;
}

const isHeic = (f: File) => /hei[cf]/i.test(f.type) || /\.hei[cf]$/i.test(f.name);

/** Imports one file. HEIC is decoded natively where the browser can, otherwise converted in the page. */
export async function importFile(file: File): Promise<Asset> {
  const id = "a" + Math.random().toString(36).slice(2, 10);
  try {
    return await register(id, file.name, file, false, true);
  } catch (err) {
    if (!isHeic(file)) throw err;
    const heic2any = (await import("heic2any")).default;
    const out = await heic2any({ blob: file, toType: "image/jpeg", quality: 0.95 });
    return register(id, file.name, Array.isArray(out) ? out[0] : out, false, true);
  }
}

export function removeAsset(id: string) {
  assets.delete(id);
  for (const key of [...processed.keys()]) if (key.startsWith(id + "|")) processed.delete(key);
  void tx("assets", "readwrite", (s) => s.delete(id));
}

/* ---------- edited proxies ---------- */

const processed = new Map<string, HTMLCanvasElement>();

/** The proxy with adjustments applied, cached per setting. */
export function editedProxy(id: string, adj: Adjust) {
  const a = assets.get(id);
  if (!a) return null;
  if (isNeutral(adj)) return a.proxy;
  const key = id + "|" + adjKey(adj);
  let c = processed.get(key);
  if (!c) {
    c = makeCanvas(a.proxy.width, a.proxy.height);
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(a.proxy, 0, 0);
    const data = ctx.getImageData(0, 0, c.width, c.height);
    applyAdjust(data, adj);
    ctx.putImageData(data, 0, 0);
    processed.set(key, c);
    // keep the newest few per image so slider drags do not pile up copies
    const mine = [...processed.keys()].filter((k) => k.startsWith(id + "|"));
    for (const old of mine.slice(0, Math.max(0, mine.length - 2))) processed.delete(old);
  } else {
    processed.delete(key);
    processed.set(key, c);
  }
  return c;
}

const blurs = new Map<string, HTMLCanvasElement>();

export function blurredProxy(id: string, amount: number) {
  const a = assets.get(id);
  if (!a) return null;
  const key = id + "|" + amount.toFixed(2);
  let out = blurs.get(key);
  if (!out) {
    const edge = Math.round(200 - 150 * amount);
    const k = edge / Math.max(a.proxy.width, a.proxy.height);
    const small = makeCanvas(a.proxy.width * k, a.proxy.height * k);
    const sc = small.getContext("2d", { willReadFrequently: true })!;
    sc.imageSmoothingQuality = "high";
    sc.drawImage(a.proxy, 0, 0, small.width, small.height);
    const data = sc.getImageData(0, 0, small.width, small.height);
    blurPixels(data, 1 + Math.round(amount * 3));
    sc.putImageData(data, 0, 0);
    out = makeCanvas(small.width * 4, small.height * 4);
    const oc = out.getContext("2d")!;
    oc.imageSmoothingQuality = "high";
    oc.drawImage(small, 0, 0, out.width, out.height);
    if (blurs.size > 6) blurs.clear();
    blurs.set(key, out);
  }
  return out;
}

/* ---------- example photos, drawn in code and labelled as samples ---------- */

const SAMPLES: { name: string; sky: [string, string]; land: string[]; sun: string }[] = [
  { name: "Sample 1 · dunes", sky: ["#f6b26b", "#f9e2b0"], land: ["#d98a4e", "#b8643a", "#8c4a2f"], sun: "#fff4d6" },
  { name: "Sample 2 · coast", sky: ["#3f7fbf", "#bfe3f2"], land: ["#2c9aa0", "#1f6f86", "#e9d9a8"], sun: "#ffffff" },
  { name: "Sample 3 · forest", sky: ["#cfe8d5", "#f3f7e4"], land: ["#7fb07a", "#4d8a5b", "#2c5b43"], sun: "#fffbe0" },
  { name: "Sample 4 · dusk", sky: ["#3b2a66", "#f08a8a"], land: ["#5a3a78", "#3a2757", "#221a3a"], sun: "#ffd9a0" },
];

export async function makeSamples() {
  const made: Asset[] = [];
  for (let i = 0; i < SAMPLES.length; i++) {
    const s = SAMPLES[i];
    const portrait = i % 2 === 1;
    const c = makeCanvas(portrait ? 1200 : 1600, portrait ? 1600 : 1200);
    const ctx = c.getContext("2d")!;
    const { width: w, height: h } = c;
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, s.sky[0]);
    sky.addColorStop(1, s.sky[1]);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = s.sun;
    ctx.beginPath();
    ctx.arc(w * (0.3 + 0.12 * i), h * 0.3, w * 0.09, 0, Math.PI * 2);
    ctx.fill();
    s.land.forEach((color, n) => {
      const base = h * (0.52 + n * 0.14);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 20) {
        const y = base + Math.sin(x / (w * (0.11 + n * 0.05)) + i * 2 + n) * h * 0.05 + Math.sin(x / (w * 0.04) + n * 3) * h * 0.012;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.fill();
    });
    ctx.font = `600 ${w * 0.035}px ui-monospace, monospace`;
    ctx.fillStyle = "rgba(255,255,255,.85)";
    ctx.fillText("SAMPLE " + (i + 1), w * 0.05, h * 0.95);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.9));
    if (blob) made.push(await register("sample" + (i + 1), s.name, blob, true, true));
  }
  return made;
}
