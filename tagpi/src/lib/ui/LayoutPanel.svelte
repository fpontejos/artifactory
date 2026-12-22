<script lang="ts">
  import { TEMPLATES, layoutRects, layoutsFor, type Layout } from "../catalog";
  import { applyLayout, applyTemplate, doc, setCellCount, setMode } from "../store.svelte";
  import Range from "./Range.svelte";
  import TemplateThumb from "./TemplateThumb.svelte";

  const count = $derived(doc.grid.slots.length);
  const layouts = $derived(layoutsFor(count));
  const same = (l: Layout) =>
    l.dir === doc.grid.dir && l.counts.length === doc.grid.tracks.length && l.counts.every((c, i) => doc.grid.tracks[i].cells.length === c);

  // Keep the selected layout in view when the cell count or the arrangement changes.
  let row = $state<HTMLDivElement>();
  const current = $derived(layouts.findIndex(same));
  $effect(() => {
    void count;
    if (!row || current < 0) return;
    const el = row.children[current] as HTMLElement | undefined;
    if (!el) return;
    const a = row.getBoundingClientRect();
    const b = el.getBoundingClientRect();
    if (b.left >= a.left && b.right <= a.right) return;
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    row.scrollTo({ left: row.scrollLeft + b.left - a.left - (a.width - b.width) / 2, behavior: calm ? "auto" : "smooth" });
  });

  /** Phones show one step of the tool at a time; without it every group shows. */
  let { step }: { step?: string } = $props();
  const show = (k: string) => !step || step === k;
</script>
{#if show("layouts")}
  {#if step && doc.mode === "grid"}
    <div class="group">
      <div class="lead">
        <div class="ka-toggle-group" role="group" aria-label="Layout mode">
          <button class="ka-toggle-group__item" type="button" aria-pressed="true" onclick={() => setMode("grid")}>Grid</button>
          <button class="ka-toggle-group__item" type="button" aria-pressed="false" onclick={() => setMode("free")}>Freestyle</button>
        </div>
      <div class="ka-button-group">
        <button class="ka-button ka-button--outline ka-button--icon" type="button" aria-label="Fewer cells" disabled={count <= 1} onclick={() => setCellCount(count - 1)}>
          <svg class="ka-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12" /></svg>
        </button>
        <output class="ka-button-group__text type-numeral">{count} {count === 1 ? "cell" : "cells"}</output>
        <button class="ka-button ka-button--outline ka-button--icon" type="button" aria-label="More cells" disabled={count >= 25} onclick={() => setCellCount(count + 1)}>
          <svg class="ka-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12M12 6v12" /></svg>
        </button>
      </div>
      </div>
    <div class="scroller" bind:this={row}>
      {#each layouts as l, i (i + "-" + count)}
        <button class={["ka-tile thumb", same(l) && "ka-tile--selected"]} type="button" aria-label="Layout {i + 1}" aria-pressed={same(l)} onclick={() => applyLayout(l)}>
          <svg viewBox="0 0 44 44" width="40" height="40" aria-hidden="true">
            {#each layoutRects(l) as [x, y, w, h]}
              <rect x={x * 40 + 2.6} y={y * 40 + 2.6} width={w * 40 - 1.2} height={h * 40 - 1.2} />
            {/each}
          </svg>
        </button>
      {/each}
    </div>
    </div>
  {:else}
    <div class="ka-toggle-group" role="group" aria-label="Layout mode">
      <button class="ka-toggle-group__item" type="button" aria-pressed={doc.mode === "grid"} onclick={() => setMode("grid")}>Grid</button>
      <button class="ka-toggle-group__item" type="button" aria-pressed={doc.mode === "free"} onclick={() => setMode("free")}>Freestyle</button>
    </div>
    {#if doc.mode === "grid"}
      <div class="group">
        <div class="row">
          <p class="cap type-label" style="flex:1">Cells</p>
      <div class="ka-button-group">
        <button class="ka-button ka-button--outline ka-button--icon" type="button" aria-label="Fewer cells" disabled={count <= 1} onclick={() => setCellCount(count - 1)}>
          <svg class="ka-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12" /></svg>
        </button>
        <output class="ka-button-group__text type-numeral">{count} {count === 1 ? "cell" : "cells"}</output>
        <button class="ka-button ka-button--outline ka-button--icon" type="button" aria-label="More cells" disabled={count >= 25} onclick={() => setCellCount(count + 1)}>
          <svg class="ka-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12M12 6v12" /></svg>
        </button>
      </div>
        </div>
    <div class="scroller" bind:this={row}>
      {#each layouts as l, i (i + "-" + count)}
        <button class={["ka-tile thumb", same(l) && "ka-tile--selected"]} type="button" aria-label="Layout {i + 1}" aria-pressed={same(l)} onclick={() => applyLayout(l)}>
          <svg viewBox="0 0 44 44" width="40" height="40" aria-hidden="true">
            {#each layoutRects(l) as [x, y, w, h]}
              <rect x={x * 40 + 2.6} y={y * 40 + 2.6} width={w * 40 - 1.2} height={h * 40 - 1.2} />
            {/each}
          </svg>
        </button>
      {/each}
    </div>
      </div>
    {:else}
      <p class="note type-caption">Tap a photo in the tray to add it as a loose print. Photos, text and stickers move freely and can overlap.</p>
    {/if}
  {/if}
{/if}

{#if show("spacing") && doc.mode === "grid"}
  <div class="group flush">
    <Range id="grid-outer" label="Outer border" bind:value={doc.grid.outer} min={0} max={120} step={1} />
    <Range id="grid-gap" label="Spacing" bind:value={doc.grid.gap} min={0} max={90} step={1} />
    <Range id="grid-radius" label="Corner radius" bind:value={doc.grid.radius} min={0} max={250} step={1} />
  </div>
{/if}

{#if show("templates")}
  <div class="group">
    <div>
      {#if !step}<p class="cap type-label">Templates</p>{/if}
      <p class="note type-caption">A template replaces the current arrangement and keeps your photos. Undo brings it back.</p>
    </div>
  <div class={["templates", step && "strip"]}>
    {#each TEMPLATES as t (t.id)}
      <button class="ka-tile tpl type-caption" type="button" onclick={() => applyTemplate(t)}>
        <span class="art"><TemplateThumb template={t} edge={64} /></span>
        {t.name}
      </button>
    {/each}
  </div>
  </div>
{/if}

<style>
  .thumb {
    width: var(--thumb-layout);
    height: var(--thumb-layout);
  }
  .thumb rect {
    fill: var(--border);
  }
  .thumb.ka-tile--selected rect {
    fill: var(--primary);
  }
  .templates {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-8);
  }
  .tpl {
    flex-direction: column;
    gap: var(--space-8);
    width: auto;
    height: auto;
    padding: var(--space-8) var(--space-4);
  }
  /* Every preview sits in the same 68px square, so the names line up across a row. */
  .art {
    display: grid;
    place-items: center;
    height: 68px;
  }
  .lead {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-12);
  }
  .lead .ka-toggle-group {
    flex: 1 1 168px;
  }
  /* Wide screens: the four templates share one row, so they show without scrolling. */
  @media (min-width: 900px) {
    .templates {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }
  /* Phones: templates sit in one row that scrolls sideways. */
  .templates.strip {
    display: flex;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .templates.strip .tpl {
    flex: none;
    width: 100px;
  }
</style>
