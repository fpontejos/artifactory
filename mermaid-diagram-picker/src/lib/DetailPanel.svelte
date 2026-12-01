<script lang="ts">
  import { FACETS, TYPES, DOC_BASE, valuesOf, type DiagramType, type FacetKey } from "./types";
  import Glyph from "./Glyph.svelte";
  import Preview from "./Preview.svelte";
  import { ui, select, statusClass, type Scored } from "./state.svelte";

  let { t, s, order }: { t: DiagramType; s: Scored; order: string[] } = $props();

  let copied = $state("");
  let panel: HTMLElement | undefined = $state();

  const code = $derived(ui.edits[t.id] ?? t.code);
  const edited = $derived(ui.edits[t.id] !== undefined && ui.edits[t.id] !== t.code);
  const idx = $derived(order.indexOf(t.id));
  const prev = $derived(idx > 0 ? order[idx - 1] : null);
  const next = $derived(idx >= 0 && idx < order.length - 1 ? order[idx + 1] : null);
  const nameOf = (id: string) => TYPES.find((x) => x.id === id)?.name ?? id;

  const answered = $derived(FACETS.filter((f) => ui.sel[f.key].length));
  const related = $derived(TYPES.filter((x) => x.id !== t.id && x.family.some((fam) => t.family.includes(fam))));
  const ROWS: { label: string; key: FacetKey; i: number }[] = [
    { label: "Subject", key: "subject", i: 0 },
    { label: "Purpose", key: "purpose", i: 1 },
    { label: "Notation", key: "lineage", i: 2 },
    { label: "Visual form", key: "form", i: 3 },
    { label: "Layout control", key: "layout", i: 4 },
    { label: "Element typing", key: "typing", i: 5 },
    { label: "Directionality", key: "direction", i: 6 },
    { label: "Nesting", key: "nesting", i: 7 },
    { label: "Quantitative", key: "quant", i: 8 },
    { label: "Syntax family", key: "syntax", i: 9 },
    { label: "Status", key: "status", i: -1 },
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

  type Tab = "preview" | "source" | "details";
  const TABS: { id: Tab; label: string }[] = [
    { id: "preview", label: "Preview" },
    { id: "source", label: "Source" },
    { id: "details", label: "Details" },
  ];
  let tab = $state<Tab>("preview");
  function tabKey(e: KeyboardEvent) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    e.stopPropagation();
    const i = TABS.findIndex((x) => x.id === tab);
    tab = TABS[(i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length].id;
    document.getElementById(`tab-${tab}`)?.focus();
  }

  $effect(() => {
    void t.id;
    panel?.scrollTo({ top: 0 });
  });

  async function copy(text: string, what: string) {
    try {
      await navigator.clipboard.writeText(text);
      copied = what;
      setTimeout(() => (copied = ""), 1600);
    } catch {
      copied = "";
    }
  }

  function onkey(e: KeyboardEvent) {
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === "TEXTAREA" || tag === "INPUT" || (e.target as HTMLElement)?.getAttribute("role") === "tab") return;
    if (e.key === "Escape") select(null);
    else if (e.key === "ArrowRight" && next) select(next);
    else if (e.key === "ArrowLeft" && prev) select(prev);
  }
</script>

<svelte:window onkeydown={onkey} />

<article class="panel" bind:this={panel} aria-label="{t.name} details">
  <header class="ph">
    <div class="nav">
      <button type="button" class="ib" disabled={!prev} onclick={() => prev && select(prev)} aria-label={prev ? `Previous: ${nameOf(prev)}` : "No previous type"}>←</button>
      <span class="pos">{idx + 1} of {order.length}</span>
      <button type="button" class="ib" disabled={!next} onclick={() => next && select(next)} aria-label={next ? `Next: ${nameOf(next)}` : "No next type"}>→</button>
      <span class="sp"></span>
      <button type="button" class="ib close" onclick={() => select(null)} aria-label="Close details">✕</button>
    </div>
    <div class="title">
      <span class="gl"><Glyph form={t.f.form[0]} size={40} /></span>
      <div>
        <h2>{t.name}</h2>
        <p class="use">{t.use}</p>
      </div>
    </div>
    <div class="tags">
      <span class="badge {statusClass(t.status)}">{t.statusNote}</span>
      {#each t.family as fam (fam)}<span class="badge fam">{fam}</span>{/each}
    </div>
    <div class="kwrow">
      <code>{t.keyword}</code>
    </div>
  </header>

  <div class="tabs" role="tablist" aria-label="{t.name} views" tabindex="-1" onkeydown={tabKey}>
    {#each TABS as x (x.id)}
      <button type="button" role="tab" id="tab-{x.id}" aria-selected={tab === x.id} aria-controls="pane-{x.id}" tabindex={tab === x.id ? 0 : -1} class:on={tab === x.id} onclick={() => (tab = x.id)}>
        {x.label}{#if x.id === "source" && edited}<span class="dot" aria-label="edited"></span>{/if}
      </button>
    {/each}
    <span class="sp"></span>
    <button type="button" class="copy" onclick={() => copy(code, "src")}>{copied === "src" ? "Copied" : "Copy source"}</button>
  </div>

  {#if tab === "preview"}
    <div class="pane" id="pane-preview" role="tabpanel" aria-labelledby="tab-preview">
      <Preview {code} plugin={t.status === "External plugin"} />
      {#if edited}<p class="note">Showing your edited source. <button type="button" class="link" onclick={() => delete ui.edits[t.id]}>Reset to the example</button></p>{/if}
    </div>
  {:else if tab === "source"}
    <div class="pane" id="pane-source" role="tabpanel" aria-labelledby="tab-source">
      <label for="src" class="sr">Mermaid source for {t.name}</label>
      <textarea id="src" spellcheck="false" value={code} oninput={(e) => (ui.edits[t.id] = e.currentTarget.value)}></textarea>
      <p class="note">
        Edits show in the Preview tab. Wrap the source in a <code>```mermaid</code> fence for Markdown.
        {#if edited}<button type="button" class="link" onclick={() => delete ui.edits[t.id]}>Reset to the example</button>{/if}
      </p>
    </div>
  {:else}
    <div class="pane" id="pane-details" role="tabpanel" aria-labelledby="tab-details">
      {#if answered.length}
        <h3>{s.level === 0 ? "Fits every answer" : `Differs on ${s.m.length} answer${s.m.length > 1 ? "s" : ""}`}</h3>
        <div class="scroll">
          <table class="fit">
            <thead><tr><th>Question</th><th>You chose</th><th>{t.name}</th></tr></thead>
            <tbody>
              {#each answered as f (f.key)}
                {@const ok = !s.m.includes(f.key)}
                <tr class:bad={!ok}>
                  <td>{f.label}</td>
                  <td>{ui.sel[f.key].join(", ")}</td>
                  <td><span class="mark" aria-label={ok ? "matches" : "differs"}>{ok ? "✓" : "✕"}</span> {valuesOf(t, f.key).join(", ")}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/if}

      <h3 class="cmph">Facets, compared with the {t.family.join(" and ")} family</h3>
      <p class="note top"><i class="sw same"></i>same as {t.name}, with any added detail <i class="sw diff"></i>differs. Click a column name to open that type.</p>
      <div class="scroll cmpwrap">
        <table class="cmp">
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
                    <td class="same" title="Same as {t.name}: {cell(x, r.i)}"><span class="sr">Same as {t.name}</span>{clarify(x, r)}</td>
                  {/if}
                {/each}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
  {/if}

  <p class="srcnote">
    Syntax reference: <a href="{DOC_BASE}{t.doc}.md">docs/syntax/{t.doc}.md</a>. The example is adapted from Mermaid's docs; the preview draws with Mermaid 12.3.0 from jsDelivr.
  </p>
</article>

<style>
  .panel {
    background: var(--bg);
    height: 100%;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 0 20px 28px;
  }
  .ph {
    position: sticky;
    top: 0;
    z-index: 2;
    background: var(--bg);
    padding: 10px 0 12px;
    border-bottom: 1px solid var(--line);
    margin-bottom: 4px;
  }
  .nav {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 8px;
  }
  .pos {
    font-size: 13px;
    color: var(--muted);
    font-variant-numeric: tabular-nums;
    min-width: 5em;
    text-align: center;
  }
  .sp {
    flex: 1;
  }
  .ib {
    width: 40px;
    height: 40px;
    border-radius: 4px;
    border: 1px solid var(--line);
    background: var(--bg);
    color: var(--ink);
    font-size: 17px;
    cursor: pointer;
  }
  .ib:hover:not(:disabled) {
    border-color: var(--line-strong);
  }
  .ib:disabled {
    opacity: 0.35;
    cursor: default;
  }
  .close {
    font-size: 15px;
  }
  .title {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 14px;
    align-items: start;
  }
  .gl {
    --glyph-fill: var(--accent);
    display: grid;
    place-items: center;
    width: 58px;
    height: 58px;
    border-radius: 6px;
    background: var(--panel);
  }
  h2 {
    font-family: var(--face-display);
    font-weight: 600;
    font-size: clamp(28px, 3vw, 36px);
    line-height: 1.05;
    letter-spacing: -0.02em;
    margin: 2px 0 4px;
  }
  .use {
    margin: 0;
    font-size: 16px;
  }
  .tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 10px;
  }
  .kwrow {
    margin-top: 8px;
  }
  .kwrow code {
    font-family: var(--face-mono);
    font-size: 14px;
    overflow-wrap: anywhere;
  }
  .badge {
    font-size: 13px;
    font-weight: 600;
    padding: 2px 8px;
    border-radius: 3px;
  }
  .badge.bt {
    background: var(--beta);
    color: var(--beta-ink);
  }
  .badge.pl {
    background: var(--plum);
    color: var(--plum-ink);
  }
  .badge.st,
  .badge.fam {
    background: var(--panel);
    color: var(--ink);
  }
  .tabs {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-top: 14px;
    border-bottom: 1px solid var(--line);
  }
  .tabs [role="tab"] {
    position: relative;
    min-height: 42px;
    padding: 0 14px;
    border: 0;
    border-bottom: 2px solid transparent;
    margin-bottom: -1px;
    background: none;
    color: var(--muted);
    font: inherit;
    font-size: 15px;
    font-weight: 500;
    cursor: pointer;
  }
  .tabs [role="tab"]:hover {
    color: var(--ink);
  }
  .tabs [role="tab"].on {
    color: var(--ink);
    border-bottom-color: var(--accent);
    font-weight: 600;
  }
  .tabs .dot {
    position: absolute;
    top: 9px;
    right: 5px;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--accent);
  }
  .tabs .copy {
    margin-bottom: 4px;
  }
  .pane {
    padding-top: 14px;
  }
  .pane textarea {
    min-height: 360px;
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .cmph {
    margin-top: 18px;
  }
  .pane > h3:first-child {
    margin-top: 0;
  }
  .note.top {
    margin: -4px 0 8px;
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
  h3 {
    font-size: 15px;
    font-weight: 600;
    margin: 0 0 8px;
  }
  .link {
    background: none;
    border: 0;
    padding: 4px 0;
    font: inherit;
    font-size: 14px;
    color: var(--ink);
    text-decoration: underline;
    text-underline-offset: 3px;
    cursor: pointer;
  }
  .copy {
    min-height: 36px;
    min-width: 76px;
    padding: 0 14px;
    border: 0;
    border-radius: 4px;
    background: var(--accent);
    color: var(--accent-ink);
    font: inherit;
    font-weight: 600;
    font-size: 14px;
    cursor: pointer;
  }
  textarea {
    width: 100%;
    min-height: 220px;
    resize: vertical;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--code-bg);
    color: var(--ink);
    font-family: var(--face-mono);
    font-size: 14px;
    line-height: 1.55;
    padding: 12px;
    tab-size: 2;
    white-space: pre;
    overflow: auto;
    display: block;
  }
  .note,
  .srcnote {
    font-size: 13px;
    color: var(--muted);
    margin: 6px 0 0;
  }
  .note code {
    font-family: var(--face-mono);
  }
  .srcnote {
    margin-top: 20px;
  }
  .srcnote a {
    color: var(--ink);
    overflow-wrap: anywhere;
  }
  .scroll {
    overflow-x: auto;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 14px;
  }
  th,
  td {
    text-align: left;
    vertical-align: top;
    padding: 6px 10px 6px 0;
    border-bottom: 1px solid var(--line);
  }
  thead th {
    font-weight: 600;
    color: var(--muted);
    font-size: 13px;
  }
  .fit .mark {
    font-weight: 600;
    color: var(--ink);
  }
  .fit tr.bad .mark {
    color: var(--accent);
  }
  .fit tr.bad td:last-child {
    font-weight: 600;
  }
  @media (max-width: 699px) {
    .ph {
      position: static;
    }
  }
</style>
