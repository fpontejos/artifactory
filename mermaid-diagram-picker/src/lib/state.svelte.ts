import { FACETS, TYPES, TAGS, valuesOf, type FacetKey, type DiagramType } from "./types";

export type Sel = Record<FacetKey, string[]>;
export const emptySel = (): Sel => Object.fromEntries(FACETS.map((f) => [f.key, []])) as unknown as Sel;

const STORE = "mermaid-picker-v3";

function idFromHash(): string | null {
  const h = location.hash.slice(1);
  return TYPES.some((t) => t.id === h) ? h : null;
}

function restore() {
  try {
    const raw = localStorage.getItem(STORE);
    if (raw) {
      const p = JSON.parse(raw);
      const sel = emptySel();
      for (const f of FACETS) if (Array.isArray(p.sel?.[f.key])) sel[f.key] = p.sel[f.key].filter((v: string) => f.values.includes(v));
      return { sel, more: !!p.more, mode: p.mode === "browse" ? "browse" : "guide" };
    }
  } catch {
    /* storage unavailable */
  }
  return { sel: emptySel(), more: false, mode: "guide" };
}

const start = restore();

export const ui = $state({
  sel: start.sel,
  more: start.more,
  mode: start.mode as "guide" | "browse",
  step: 0,
  q: "",
  selected: idFromHash() as string | null,
  edits: {} as Record<string, string>,
  undo: null as Sel | null,
});

export function persist() {
  try {
    localStorage.setItem(STORE, JSON.stringify({ sel: ui.sel, more: ui.more, mode: ui.mode }));
  } catch {
    /* not persisted */
  }
}

window.addEventListener("hashchange", () => {
  const h = idFromHash();
  if (h) ui.selected = h;
});

const STOP = new Set(["a", "an", "the", "of", "and", "or", "to", "for", "in", "on", "my", "our", "how", "show", "with", "diagram", "chart", "want", "model", "between"]);

export function words(): string[] {
  return ui.q
    .toLowerCase()
    .split(/[^a-z0-9-]+/)
    .filter((w) => w.length > 1 && !STOP.has(w));
}

const hay = Object.fromEntries(
  TYPES.map((t) => [t.id, { name: `${t.name} ${t.keyword}`.toLowerCase(), all: [t.name, t.keyword, t.use, TAGS[t.id] ?? "", t.family.join(" "), t.raw.join(" ")].join(" ").toLowerCase() }]),
);

/** Relevance of the context search for one type; 0 = no word matched. */
export function relevance(t: DiagramType): number {
  const ws = words();
  let r = 0;
  for (const w of ws) {
    const stem = w.length > 4 ? w.replace(/(es|s|ing|ed)$/, "") : w;
    if (hay[t.id].name.includes(stem)) r += 3;
    else if ((TAGS[t.id] ?? "").includes(stem)) r += 2;
    else if (hay[t.id].all.includes(stem)) r += 1;
  }
  return r;
}

export function textOk(t: DiagramType): boolean {
  return words().length === 0 || relevance(t) > 0;
}

export function misses(t: DiagramType, except?: FacetKey): FacetKey[] {
  const out: FacetKey[] = [];
  for (const f of FACETS) {
    if (f.key === except || !ui.sel[f.key].length) continue;
    const vals = valuesOf(t, f.key);
    if (!ui.sel[f.key].some((v) => vals.includes(v))) out.push(f.key);
  }
  return out;
}

export type Scored = { t: DiagramType; m: FacetKey[]; level: 0 | 1 | 2 };

export function score(): Scored[] {
  return TYPES.map((t) => {
    const m = misses(t);
    const level = !textOk(t) ? 2 : m.length === 0 ? 0 : m.length === 1 ? 1 : 2;
    return { t, m, level } as Scored;
  });
}

export function count(key: FacetKey, v: string): number {
  return TYPES.filter((t) => textOk(t) && misses(t, key).length === 0 && valuesOf(t, key).includes(v)).length;
}

export function activeCount(): number {
  return FACETS.reduce((n, f) => n + ui.sel[f.key].length, 0);
}

const clone = (s: Sel): Sel => JSON.parse(JSON.stringify(s));

export function toggle(key: FacetKey, v: string) {
  ui.undo = null;
  const cur = ui.sel[key];
  ui.sel[key] = cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v];
}

export function applySel(next: Partial<Sel>) {
  ui.undo = clone(ui.sel);
  ui.sel = { ...emptySel(), ...clone(next as Sel) };
  if (FACETS.some((f) => f.more && ui.sel[f.key].length)) ui.more = true;
}

export function clearAll() {
  ui.undo = clone(ui.sel);
  ui.sel = emptySel();
  ui.q = "";
  ui.step = 0;
}

export function removeValue(key: FacetKey, v: string) {
  ui.sel[key] = ui.sel[key].filter((x) => x !== v);
}

export function restoreUndo() {
  if (ui.undo) ui.sel = ui.undo;
  ui.undo = null;
}

export function select(id: string | null) {
  ui.selected = id;
  history.replaceState(null, "", id ? "#" + id : location.pathname + location.search);
}

export const facetLabel = (k: FacetKey) => FACETS.find((f) => f.key === k)?.label ?? k;
export const statusClass = (s: string) => (s === "Stable" ? "st" : s === "Beta" ? "bt" : "pl");
