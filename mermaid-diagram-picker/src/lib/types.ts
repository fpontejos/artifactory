// All diagram data lives in src/data/taxonomy.json, shared with the mermaid-diagrams skill.
import data from "../data/taxonomy.json";

export type FacetKey =
  | "subject"
  | "purpose"
  | "lineage"
  | "form"
  | "layout"
  | "typing"
  | "direction"
  | "nesting"
  | "quant"
  | "syntax"
  | "status";

export interface Facet {
  key: FacetKey;
  label: string;
  question: string;
  values: string[];
  more?: boolean;
}

export interface DiagramType {
  id: string;
  name: string;
  keyword: string;
  use: string;
  family: string[];
  f: Record<Exclude<FacetKey, "status">, string[]>;
  status: string;
  statusNote: string;
  raw: string[];
  code: string;
  doc: string;
}

type RawFacet = Facet & { hints: Record<string, string> };
type RawType = {
  id: string; name: string; keyword: string; use: string; family: string[];
  facets: DiagramType["f"]; status: string; statusNote: string; raw: string[];
  tags: string; doc: string; example: string;
};

const facets = data.facets as RawFacet[];
const types = data.types as RawType[];

export const FACETS: Facet[] = facets.map(({ hints: _h, ...f }) => f);
export const VALUE_HINTS: Partial<Record<FacetKey, Record<string, string>>> = Object.fromEntries(facets.map((f) => [f.key, f.hints]));
export const FAMILIES: readonly string[] = data.families;
export const DOC_BASE: string = data.docBase;

export const TYPES: DiagramType[] = types.map((t) => ({
  id: t.id, name: t.name, keyword: t.keyword, use: t.use, family: t.family,
  f: t.facets, status: t.status, statusNote: t.statusNote, raw: t.raw, code: t.example, doc: t.doc,
}));

export const MORE_COUNT = FACETS.filter((f) => f.more).length;
export const TAXONOMY_VERSION: string = data.mermaidVersion;
export const RAW_ORDER = data.rawOrder as FacetKey[];

export const TAGS: Record<string, string> = Object.fromEntries(types.map((t) => [t.id, t.tags]));

export function valuesOf(t: DiagramType, key: FacetKey): string[] {
  return key === "status" ? [t.status] : t.f[key];
}

export const facetLabel = (k: FacetKey) => FACETS.find((f) => f.key === k)?.label ?? k;
export const statusClass = (s: string) => (s === "Stable" ? "st" : s === "Beta" ? "bt" : "pl");
