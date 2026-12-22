<script lang="ts">
  import { commit, doc, ui, undoStroke } from "../store.svelte";
  import Range from "./Range.svelte";

  const INKS = ["#e5246f", "#ffd84a", "#ffffff", "#111111", "#2bb673", "#2f7de1"];

  /** Phones show one step of the tool at a time; without it every group shows. */
  let { step }: { step?: string } = $props();
  const show = (k: string) => !step || step === k;
</script>
{#if !step}<p class="note type-caption">Draw on the collage while this tab is open. Each stroke is one undo step.</p>{/if}
{#if show("color")}
  <div class="row">
    {#each INKS as c (c)}
      <button class={["ka-tile ink", ui.brush.color === c && "ka-tile--selected"]} type="button" aria-label="Brush color {c}" aria-pressed={ui.brush.color === c} onclick={() => (ui.brush.color = c)}>
        <i style="background:{c}"></i>
      </button>
    {/each}
    <label class="swatch ka-label" for="brush-color"><input id="brush-color" type="color" bind:value={ui.brush.color} /> Custom</label>
  </div>
{/if}
{#if show("width")}
  <div class="group flush">
    <Range id="brush-width" label="Width" bind:value={ui.brush.width} min={2} max={80} step={1} onchange={() => {}} />
    <Range id="brush-opacity" label="Opacity" bind:value={ui.brush.opacity} min={0.1} max={1} step={0.05} show={(v) => Math.round(v * 100) + "%"} onchange={() => {}} />
    <div class="preview checker" aria-hidden="true">
      <i style="height:{Math.max(2, ui.brush.width * 0.45)}px;background:{ui.brush.color};opacity:{ui.brush.opacity}"></i>
    </div>
  </div>
{/if}
{#if show("strokes")}
  <div class="row">
    <button class="ka-button ka-button--outline type-body" type="button" disabled={!doc.strokes.length} onclick={undoStroke}>Undo last stroke</button>
    <button class="ka-button ka-button--outline type-body" type="button" disabled={!doc.strokes.length} onclick={() => ((doc.strokes = []), commit())}>Clear drawing</button>
    <span class="type-numeral">{doc.strokes.length} {doc.strokes.length === 1 ? "stroke" : "strokes"}</span>
  </div>
{/if}

<style>
  .ink {
    width: var(--target);
    height: var(--target);
  }
  .ink i {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    box-shadow: var(--shadow-xs);
  }
  .preview {
    display: grid;
    align-items: center;
    height: var(--target);
    padding: 0 var(--space-16);
    border-radius: var(--radius-lg);
  }
  .preview i {
    display: block;
    border-radius: 99px;
  }
</style>
