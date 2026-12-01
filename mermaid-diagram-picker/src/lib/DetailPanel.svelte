<script lang="ts">
  import { TYPES, DOC_BASE } from "./types";
  import Badge from "./Badge.svelte";
  import FitTable from "./FitTable.svelte";
  import CompareTable from "./CompareTable.svelte";
  import Glyph from "./Glyph.svelte";
  import Preview from "./Preview.svelte";
  import { MERMAID_VERSION } from "./mermaid";
  import { ui, select, type Scored } from "./state.svelte";

  let { s, order }: { s: Scored; order: string[] } = $props();

  const t = $derived(s.t);

  let copied = $state("");
  let panel: HTMLElement | undefined = $state();

  const code = $derived(ui.edits[t.id] ?? t.code);
  const edited = $derived(ui.edits[t.id] !== undefined && ui.edits[t.id] !== t.code);
  const idx = $derived(order.indexOf(t.id));
  const prev = $derived(idx > 0 ? order[idx - 1] : null);
  const next = $derived(idx >= 0 && idx < order.length - 1 ? order[idx + 1] : null);
  const nameOf = (id: string) => TYPES.find((x) => x.id === id)?.name ?? id;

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
      <span class="flex-1"></span>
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
      <Badge status={t.status} label={t.statusNote} size="lg" />
      {#each t.family as fam (fam)}<Badge label={fam} size="lg" />{/each}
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
    <span class="flex-1"></span>
    <button type="button" class="copy" onclick={() => copy(code, "src")}>{copied === "src" ? "Copied" : "Copy source"}</button>
  </div>

  {#if tab === "preview"}
    <div class="pane" id="pane-preview" role="tabpanel" aria-labelledby="tab-preview">
      <Preview {code} plugin={t.status === "External plugin"} />
      {#if edited}<p class="note">Showing your edited source. <button type="button" class="link" onclick={() => delete ui.edits[t.id]}>Reset to the example</button></p>{/if}
    </div>
  {:else if tab === "source"}
    <div class="pane" id="pane-source" role="tabpanel" aria-labelledby="tab-source">
      <label for="src" class="sr-only">Mermaid source for {t.name}</label>
      <textarea id="src" spellcheck="false" value={code} oninput={(e) => (ui.edits[t.id] = e.currentTarget.value)}></textarea>
      <p class="note">
        Edits show in the Preview tab. Wrap the source in a <code>```mermaid</code> fence for Markdown.
        {#if edited}<button type="button" class="link" onclick={() => delete ui.edits[t.id]}>Reset to the example</button>{/if}
      </p>
    </div>
  {:else}
    <div class="pane" id="pane-details" role="tabpanel" aria-labelledby="tab-details">
      <FitTable {s} />
      <CompareTable {t} />
    </div>
  {/if}

  <p class="srcnote">
    Syntax reference: <a href="{DOC_BASE}{t.doc}.md">docs/syntax/{t.doc}.md</a>. The example is adapted from Mermaid's docs; the preview draws with Mermaid {MERMAID_VERSION} from jsDelivr.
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
  .link {
    padding: 4px 0;
    font-size: 14px;
    text-underline-offset: 3px;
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
  @media (max-width: 699px) {
    .ph {
      position: static;
    }
  }
</style>
