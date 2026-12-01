<script lang="ts">
  import { TYPES, RAW_ORDER, facetLabel, valuesOf, type DiagramType, type FacetKey } from "./types";
  import Glyph from "./Glyph.svelte";
  import { select } from "./state.svelte";

  let { t }: { t: DiagramType } = $props();

  const related = $derived(TYPES.filter((x) => x.id !== t.id && x.family.some((fam) => t.family.includes(fam))));
  const ROWS: { label: string; key: FacetKey; i: number }[] = [
    ...RAW_ORDER.map((key, i) => ({ key, label: facetLabel(key), i })),
    { key: "status", label: facetLabel("status"), i: -1 },
  ];
  const cell = (x: DiagramType, i: number) => (i < 0 ? x.statusNote : x.raw[i]);
  const same = (a: DiagramType, b: DiagramType, k: FacetKey) => {
    const va = [...valuesOf(a, k)].sort().join("|");
    const vb = [...valuesOf(b, k)].sort().join("|");
    return va === vb;
  };
  const cols = $derived([t, ...related]);
  // For a cell whose facet value matches the selected type: only the wording that adds something,
  // such as "(handoffs)" in "Behavior (handoffs)"; empty when nothing extra.
  function clarify(x: DiagramType, r: { key: FacetKey; i: number }): string {
    const raw = cell(x, r.i).trim();
    const ref = cell(t, r.i).trim();
    if (raw === ref) return "";
    const paren = raw.match(/\([^)]*\)/);
    if (paren && !ref.includes(paren[0])) return paren[0];
    const base = valuesOf(x, r.key)[0] ?? "";
    if (base && raw.toLowerCase().startsWith(base.toLowerCase())) {
      const rest = raw.slice(base.length).replace(/^[\s;,:+-]+/, "").trim();
      if (rest && !ref.toLowerCase().includes(rest.toLowerCase())) return rest;
    }
    return "";
  }
  const diffCount = (x: DiagramType) => ROWS.filter((r) => !same(t, x, r.key)).length;
</script>

<h3>Facets, compared with the {t.family.join(" and ")} family</h3>
<p class="note top"><i class="sw same"></i>same as {t.name}, with any added detail <i class="sw diff"></i>differs. Click a column name to open that type.</p>
<div class="scroll cmpwrap">
  <table class="cmp data-table">
    <thead>
      <tr>
        <th class="rowh" scope="col">Facet</th>
        {#each cols as x, ci (x.id)}
          <th scope="col" class:self={ci === 0}>
            {#if ci === 0}
              <span class="cn"><Glyph form={x.f.form[0]} size={18} />{x.name}</span>
              <span class="dc">selected</span>
            {:else}
              <button type="button" class="cn" onclick={() => select(x.id)}><Glyph form={x.f.form[0]} size={18} />{x.name}</button>
              <span class="dc">{diffCount(x)} of {ROWS.length} differ</span>
            {/if}
          </th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each ROWS as r (r.key)}
        <tr>
          <th class="rowh" scope="row">{r.label}</th>
          {#each cols as x, ci (x.id)}
            {@const diff = ci > 0 && !same(t, x, r.key)}
            {#if ci === 0 || diff}
              <td class:self={ci === 0} class:diff>{cell(x, r.i)}</td>
            {:else}
              <td class="same" title="Same as {t.name}: {cell(x, r.i)}"><span class="sr-only">Same as {t.name}</span>{clarify(x, r)}</td>
            {/if}
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
  h3 {
    font-size: 15px;
    font-weight: 600;
    margin: 18px 0 8px;
  }
  :global(.pane) > h3:first-child {
    margin-top: 0;
  }
  .top {
    margin: -4px 0 8px;
  }
  .scroll {
    overflow-x: auto;
  }
  .cmpwrap {
    border: 1px solid var(--line);
    border-radius: 6px;
  }
  .cmp {
    width: max-content;
    min-width: 100%;
    font-size: 14px;
  }
  .cmp th,
  .cmp td {
    padding: 7px 10px;
    border-bottom: 1px solid var(--line);
    max-width: 15em;
    min-width: 9em;
    vertical-align: top;
  }
  .cmp tbody tr:last-child th,
  .cmp tbody tr:last-child td {
    border-bottom: 0;
  }
  .cmp .rowh {
    position: sticky;
    left: 0;
    z-index: 1;
    background: var(--bg);
    color: var(--muted);
    font-weight: 600;
    min-width: 8em;
    border-right: 1px solid var(--line);
  }
  .cmp thead th {
    background: var(--bg);
    color: var(--ink);
    font-size: 14px;
  }
  .cmp .self {
    background: var(--panel);
  }
  .cmp thead th.self {
    background: var(--panel);
  }
  .cmp .cn {
    --glyph-fill: var(--accent);
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-weight: 600;
    font: inherit;
    font-weight: 600;
    color: var(--ink);
  }
  .cmp button.cn {
    background: none;
    border: 0;
    padding: 0;
    cursor: pointer;
    text-decoration: underline;
    text-decoration-color: var(--line-strong);
    text-underline-offset: 3px;
    text-align: left;
  }
  .cmp button.cn:hover {
    text-decoration-color: var(--accent);
  }
  .dc {
    display: block;
    font-size: 13px;
    font-weight: 400;
    color: var(--muted);
  }
  .cmp td.same {
    background: var(--panel);
    color: var(--muted);
    font-size: 13px;
  }
  .sw {
    display: inline-block;
    width: 12px;
    height: 12px;
    border-radius: 2px;
    vertical-align: -1px;
    margin: 0 4px 0 0;
  }
  .sw.same {
    background: var(--panel);
    border: 1px solid var(--line-strong);
  }
  .sw.diff {
    background: var(--sel-bg);
    border: 1px solid var(--accent);
    margin-left: 10px;
  }
  .cmp td.diff {
    background: var(--sel-bg);
    color: var(--sel-ink);
  }
</style>
