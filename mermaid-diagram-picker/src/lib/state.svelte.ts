import { FACETS, TYPES, valuesOf, type FacetKey, type DiagramType } from "./types";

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
    const level = m.length === 0 ? 0 : m.length === 1 ? 1 : 2;
    return { t, m, level } as Scored;
  });
}

export function count(key: FacetKey, v: string): number {
  return TYPES.filter((t) => misses(t, key).length === 0 && valuesOf(t, key).includes(v)).length;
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
