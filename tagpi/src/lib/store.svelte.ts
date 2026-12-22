import type { Doc, ImageItem, ImgRef, Item, Sel, TextItem } from "./types";
import { newRef, uid } from "./types";
import { MAX_ASSETS, assets, importFile, loadDraft, loadStoredAssets, makeSamples, removeAsset, saveDraft } from "./assets";
import { RATIOS, layoutsFor, toTracks, type Layout, type Template } from "./catalog";
import { gridGeometry, unit } from "./render";

export type Tab = "layout" | "canvas" | "photo" | "text" | "stickers" | "draw";

function blankDoc(): Doc {
  return {
    v: 2,
    w: 1600,
    h: 2000,
    ratio: "4:5",
    bg: { type: "color", color: "#f4f1ea", from: "#ffd9a0", to: "#f08a8a", angle: 160, asset: null, blur: 0.6 },
    mode: "grid",
    grid: { dir: "cols", tracks: [{ size: 1, cells: [1, 1] }], outer: 28, gap: 18, radius: 0, slots: [null, null] },
    items: [],
    strokes: [],
  };
}

export const doc = $state<Doc>(blankDoc());

export const ui = $state({
  tab: "layout" as Tab,
  /** Phones: whether the open tool's sheet is showing. At rest the dock is the tab bar alone. */
  open: false,
  /** Phones: the step of each tool that is showing. */
  step: { layout: "layouts", canvas: "ratio", photo: "replace", text: "words", stickers: "shapes", draw: "color" } as Record<Tab, string>,
  sel: null as Sel,
  crop: false,
  brush: { color: "#e5246f", width: 14, opacity: 1 },
  toast: "",
  busy: "",
  exportOpen: false,
  ready: false,
  canUndo: false,
  canRedo: false,
  saved: false,
  assets: [] as { id: string; name: string; thumb: string; sample: boolean }[],
  tick: 0, // bumped when pixels behind the document change (fonts, images)
});

/* ---------- history: one JSON snapshot per finished action ---------- */

let stack: string[] = [];
let idx = -1;
let saveTimer: ReturnType<typeof setTimeout> | undefined;

function syncHistory() {
  ui.canUndo = idx > 0;
  ui.canRedo = idx < stack.length - 1;
  clearTimeout(saveTimer);
  const json = stack[idx];
  saveTimer = setTimeout(async () => {
    ui.saved = (await saveDraft(json)) !== undefined;
  }, 500);
}

export function commit() {
  const json = JSON.stringify(doc);
  if (json === stack[idx]) return;
  stack = stack.slice(0, idx + 1);
  stack.push(json);
  if (stack.length > 80) stack.shift();
  idx = stack.length - 1;
  syncHistory();
}

function restore(json: string) {
  Object.assign(doc, JSON.parse(json) as Doc);
  const s = ui.sel;
  if (s?.type === "item" && !doc.items.some((i) => i.id === s.id)) ui.sel = null;
  if (s?.type === "cell" && (doc.mode !== "grid" || s.i >= doc.grid.slots.length)) ui.sel = null;
}

export function undo() {
  if (idx > 0) restore(stack[--idx]);
  syncHistory();
}
export function redo() {
  if (idx < stack.length - 1) restore(stack[++idx]);
  syncHistory();
}

export function toast(message: string) {
  ui.toast = message;
  setTimeout(() => ui.toast === message && (ui.toast = ""), 3500);
}

/* ---------- selection ---------- */

export function selectedItem(): Item | null {
  const s = ui.sel;
  return s?.type === "item" ? (doc.items.find((i) => i.id === s.id) ?? null) : null;
}

/** The photo in the selected cell or frame, if there is one. */
export function selectedRef(): ImgRef | null {
  const s = ui.sel;
  if (s?.type === "cell") return doc.grid.slots[s.i] ?? null;
  const it = selectedItem();
  return it?.kind === "image" ? it.img : null;
}

export function select(sel: Sel) {
  ui.sel = sel;
  ui.crop = false;
  if (!sel || ui.tab === "draw") return;
  if (sel.type === "cell") ui.tab = "photo";
  else {
    const it = selectedItem();
    ui.tab = it?.kind === "text" ? "text" : it?.kind === "sticker" ? "stickers" : "photo";
  }
  ui.open = true;
  // an empty frame opens on the photo tray; a filled one leaves the tray for its own tools
  if (ui.tab === "photo") {
    if (!selectedRef()) ui.step.photo = "replace";
    else if (ui.step.photo === "replace") ui.step.photo = "filter";
  }
  if (ui.tab === "stickers" && ui.step.stickers === "shapes") ui.step.stickers = "selected";
}

/** Phones: opens a tool's sheet, optionally on one step. */
export function openTool(tab: Tab, step?: string) {
  ui.tab = tab;
  if (step) ui.step[tab] = step;
  ui.open = true;
}

/** Phones: closes the sheet and returns to the tab bar. Drawing stops with it. */
export function closeTool() {
  ui.open = false;
  ui.sel = null;
  ui.crop = false;
  if (ui.tab === "draw") ui.tab = "layout";
}

/* ---------- canvas ---------- */

export function resize(w: number, h: number, ratio: string) {
  w = Math.round(Math.min(4096, Math.max(200, w || 0)));
  h = Math.round(Math.min(4096, Math.max(200, h || 0)));
  const sx = w / doc.w;
  const sy = h / doc.h;
  const s = Math.sqrt(sx * sy);
  for (const it of doc.items) {
    it.x *= sx;
    it.y *= sy;
    if (it.kind === "image") {
      it.w *= s;
      it.h *= s;
    } else it.size *= s;
  }
  for (const st of doc.strokes) {
    st.width *= s;
    st.pts = st.pts.map((v, i) => v * (i % 2 ? sy : sx));
  }
  doc.w = w;
  doc.h = h;
  doc.ratio = ratio;
  commit();
}

/* ---------- grid ---------- */

export function applyLayout(l: Layout) {
  const n = l.counts.reduce((a, b) => a + b, 0);
  const g = doc.grid;
  g.dir = l.dir;
  g.tracks = toTracks(l);
  g.slots = Array.from({ length: n }, (_, i) => g.slots[i] ?? null);
  if (ui.sel?.type === "cell" && ui.sel.i >= n) ui.sel = null;
  commit();
}

export function setCellCount(n: number) {
  n = Math.min(25, Math.max(1, n));
  if (n !== doc.grid.slots.length) applyLayout(layoutsFor(n)[0]);
}

/* ---------- photos ---------- */

function newImageItem(ref: ImgRef | null, aspect: number): ImageItem {
  const n = doc.items.filter((i) => i.kind === "image").length;
  const w = doc.w * 0.46;
  return {
    id: uid(),
    kind: "image",
    x: doc.w * (0.36 + ((n * 0.17) % 0.34)),
    y: doc.h * (0.3 + ((n * 0.13) % 0.42)),
    rot: [-5, 4, -2, 6, -7, 3][n % 6],
    w,
    h: w / aspect,
    radius: 0,
    border: 14,
    borderColor: "#ffffff",
    shadow: 0.5,
    fixed: false,
    img: ref,
  };
}

/** Puts a photo on the canvas: the selected frame, else the first empty one, else a new one. */
export function placeAsset(id: string, quiet = false) {
  const a = assets.get(id);
  if (!a) return;
  const sel = ui.sel;
  if (doc.mode === "grid") {
    const g = doc.grid;
    let i = sel?.type === "cell" ? sel.i : g.slots.findIndex((s) => !s);
    if (i < 0) {
      if (g.slots.length >= 25) return toast("All 25 cells are full. Select a cell to replace its photo.");
      i = g.slots.length;
      const kept = g.slots;
      applyLayout(layoutsFor(i + 1)[0]);
      g.slots = [...kept, null];
    }
    g.slots[i] = newRef(id);
    if (!quiet) select({ type: "cell", i });
  } else {
    const it = selectedItem();
    const empty = doc.items.find((x): x is ImageItem => x.kind === "image" && !x.img);
    const target = it?.kind === "image" ? it : empty;
    if (target) {
      target.img = newRef(id);
      if (!quiet) select({ type: "item", id: target.id });
    } else {
      const item = newImageItem(newRef(id), a.w / a.h);
      doc.items.push(item);
      if (!quiet) select({ type: "item", id: item.id });
    }
  }
  commit();
}

function syncAssets() {
  ui.assets = [...assets.values()].map(({ id, name, thumb, sample }) => ({ id, name, thumb, sample }));
  ui.tick++;
}

export async function importFiles(list: FileList | File[], into: "canvas" | "background" = "canvas") {
  const files = [...list].filter((f) => f.type.startsWith("image/") || /\.(hei[cf]|jpe?g|png|webp)$/i.test(f.name));
  if (!files.length) return toast("Those files are not images. Use JPEG, PNG, HEIC or WebP.");
  const single = files.length === 1;
  let done = 0;
  for (const file of files) {
    if (assets.size >= MAX_ASSETS) {
      toast(`A project holds up to ${MAX_ASSETS} photos. Remove one from the tray to add another.`);
      break;
    }
    ui.busy = `Importing ${++done} of ${files.length}`;
    try {
      const a = await importFile(file);
      syncAssets();
      if (into === "background") {
        doc.bg.asset = a.id;
        commit();
        break;
      }
      placeAsset(a.id, !single);
      // after the first photo lands in the selected frame, the rest fill empty ones
      if (!single) ui.sel = null;
    } catch {
      toast(`Could not read ${file.name}. Try exporting it as JPEG or PNG first.`);
    }
  }
  ui.busy = "";
}

export function deleteAsset(id: string) {
  doc.grid.slots = doc.grid.slots.map((s) => (s?.asset === id ? null : s));
  for (const it of doc.items) if (it.kind === "image" && it.img?.asset === id) it.img = null;
  if (doc.bg.asset === id) doc.bg.asset = null;
  removeAsset(id);
  syncAssets();
  commit();
}

export function clearSelectedPhoto() {
  const s = ui.sel;
  if (s?.type === "cell") doc.grid.slots[s.i] = null;
  else {
    const it = selectedItem();
    if (it?.kind === "image") it.img = null;
  }
  commit();
}

/* ---------- modes and templates ---------- */

export function setMode(mode: "grid" | "free") {
  if (doc.mode === mode) return;
  if (mode === "free" && !doc.items.some((i) => i.kind === "image")) {
    // first visit: lift the grid's photos off as loose prints
    const { cells } = gridGeometry(doc);
    doc.grid.slots.forEach((ref, i) => {
      if (!ref) return;
      const r = cells[i];
      const a = assets.get(ref.asset);
      const it = newImageItem({ ...ref, adj: { ...ref.adj }, px: 0, py: 0, zoom: 1 }, a ? (Math.abs(ref.rot % 180) === 90 ? a.h / a.w : a.w / a.h) : 1);
      const fit = Math.min((r.w * 0.86) / it.w, (r.h * 0.86) / it.h);
      it.w *= fit;
      it.h *= fit;
      it.x = r.x + r.w / 2;
      it.y = r.y + r.h / 2;
      doc.items.unshift(it);
    });
  }
  doc.mode = mode;
  ui.sel = null;
  commit();
}

export function applyTemplate(t: Template) {
  const size = RATIOS.find((r) => r.id === t.ratio) ?? RATIOS[0];
  const used = [...doc.grid.slots, ...doc.items.map((i) => (i.kind === "image" ? i.img : null))].filter((r): r is ImgRef => !!r);
  const pool = [...new Set([...used.map((r) => r.asset), ...assets.keys()])];
  doc.w = size.w;
  doc.h = size.h;
  doc.ratio = size.id;
  Object.assign(doc.bg, { color: "#ffffff", ...t.background });
  doc.mode = "free";
  doc.strokes = [];
  const images: Item[] = t.placeholders.map((p, i) => ({
    id: uid(),
    kind: "image",
    x: p.x * size.w,
    y: p.y * size.h,
    w: p.w * size.w,
    h: p.h * size.h,
    rot: p.rot ?? 0,
    radius: p.radius ?? 0,
    border: p.border ?? 0,
    borderColor: "#ffffff",
    shadow: p.shadow ?? 0,
    fixed: true,
    img: pool[i] ? newRef(pool[i]) : null,
  }));
  const texts: Item[] = t.texts.map((x) => ({ ...textDefaults(), ...x, id: uid(), x: x.x * size.w, y: x.y * size.h, size: x.size * size.w, rot: x.rot ?? 0 }));
  doc.items = [...images, ...texts];
  ui.sel = null;
  commit();
}

/* ---------- overlays ---------- */

function textDefaults(): Omit<TextItem, "id" | "x" | "y"> {
  return {
    kind: "text",
    rot: 0,
    text: "Your words",
    font: "poster",
    size: 150 * unit(doc),
    color: "#ffffff",
    align: "center",
    lineHeight: 1.05,
    spacing: 0,
    outline: 0,
    outlineColor: "#111111",
    shadow: 0.4,
    shadowColor: "#000000",
    highlight: "",
  };
}

export function addText() {
  const item: TextItem = { ...textDefaults(), id: uid(), x: doc.w / 2, y: doc.h / 2 };
  doc.items.push(item);
  select({ type: "item", id: item.id });
  commit();
}

export function addSticker(sticker: string, color: string) {
  const n = doc.items.length;
  const item: Item = { id: uid(), kind: "sticker", sticker, color, x: doc.w * (0.4 + ((n * 0.11) % 0.3)), y: doc.h * (0.4 + ((n * 0.07) % 0.3)), rot: 0, size: 240 * unit(doc) };
  doc.items.push(item);
  select({ type: "item", id: item.id });
  commit();
}

export function removeSelected() {
  const s = ui.sel;
  if (s?.type !== "item") return;
  doc.items = doc.items.filter((i) => i.id !== s.id);
  ui.sel = null;
  commit();
}

export function duplicateSelected() {
  const it = selectedItem();
  if (!it) return;
  const copy = { ...JSON.parse(JSON.stringify(it)), id: uid(), x: it.x + 40 * unit(doc), y: it.y + 40 * unit(doc), fixed: false } as Item;
  doc.items.push(copy);
  ui.sel = { type: "item", id: copy.id };
  commit();
}

export function reorder(how: "front" | "back" | "forward" | "backward") {
  const it = selectedItem();
  if (!it) return;
  const list = doc.items;
  const i = list.indexOf(it);
  const to = how === "front" ? list.length - 1 : how === "back" ? 0 : Math.min(list.length - 1, Math.max(0, i + (how === "forward" ? 1 : -1)));
  if (to === i) return;
  list.splice(i, 1);
  list.splice(to, 0, it);
  commit();
}

export function undoStroke() {
  if (!doc.strokes.length) return;
  doc.strokes.pop();
  commit();
}

/* ---------- start-up ---------- */

async function exampleProject() {
  const samples = await makeSamples();
  const layout = layoutsFor(4).find((l) => l.sizes.some((s) => s > 1)) ?? layoutsFor(4)[0];
  doc.grid.dir = layout.dir;
  doc.grid.tracks = toTracks(layout);
  doc.grid.slots = [0, 1, 2, 3].map((i) => (samples[i] ? newRef(samples[i].id) : null));
  doc.items = [
    { ...textDefaults(), id: uid(), text: "EXAMPLE COLLAGE", x: doc.w * 0.5, y: doc.h * 0.9, size: 118, color: "#2f2f39", highlight: "#b7cb6c", shadow: 0 },
    { id: uid(), kind: "sticker", sticker: "sparkle", color: "#ffd84a", x: doc.w * 0.86, y: doc.h * 0.12, rot: 12, size: 260 },
  ];
}

/**
 * Drafts saved before photos could move freely stored the pan as a share of the photo's
 * overhang, and quarter turns as 0 to 270. Rewrites both so every photo stays where it was.
 */
function upgradePans(d: Doc) {
  const fix = (ref: ImgRef | null, w: number, h: number) => {
    if (!ref) return;
    const a = assets.get(ref.asset);
    const turned = ref.rot % 180 !== 0;
    if (a && w > 0 && h > 0) {
      const ew = turned ? a.h : a.w;
      const eh = turned ? a.w : a.h;
      const scale = Math.max(w / ew, h / eh) * ref.zoom;
      ref.px = (ref.px * (ew * scale - w)) / 2 / w;
      ref.py = (ref.py * (eh * scale - h)) / 2 / h;
    } else ref.px = ref.py = 0;
    if (ref.rot > 180) ref.rot -= 360;
  };
  const { cells } = gridGeometry(d);
  d.grid.slots.forEach((ref, i) => cells[i] && fix(ref, cells[i].w, cells[i].h));
  for (const it of d.items) if (it.kind === "image") fix(it.img, it.w, it.h);
  d.v = 2;
}

export async function init() {
  await loadStoredAssets();
  const draft = await loadDraft();
  let loaded = false;
  if (draft) {
    try {
      const parsed = JSON.parse(draft) as Doc | (Omit<Doc, "v"> & { v: 1 });
      if (parsed.v === 1) upgradePans(parsed as unknown as Doc);
      if (parsed.v === 2) {
        Object.assign(doc, parsed);
        loaded = true;
      }
    } catch {
      // unreadable draft: start from the example
    }
  }
  if (!loaded) await exampleProject();
  syncAssets();
  commit();
  ui.ready = true;
  try {
    document.fonts.addEventListener("loadingdone", () => ui.tick++);
  } catch {
    // older browsers: text redraws on the next edit
  }
}

function clearProject() {
  Object.assign(doc, blankDoc());
  for (const a of [...assets.values()]) removeAsset(a.id);
  ui.sel = null;
  ui.crop = false;
  ui.tab = "layout";
  ui.open = false;
}

export function startOver() {
  clearProject();
  syncAssets();
  commit();
}

/** Replaces the project with the example collage and its four sample photos. */
export async function loadExample() {
  clearProject();
  await exampleProject();
  syncAssets();
  commit();
}

/** Opens a file picker; App.svelte owns the inputs and sets this. */
export const picker = { open: (_kind: "photos" | "camera" | "background") => {} };
