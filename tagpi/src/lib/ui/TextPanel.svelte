<script lang="ts">
  import { FONTS } from "../catalog";
  import { addText, commit, doc, selectedItem } from "../store.svelte";
  import { unit } from "../render";
  import Range from "./Range.svelte";
  import LayerBar from "./LayerBar.svelte";

  const t = $derived.by(() => {
    const it = selectedItem();
    return it?.kind === "text" ? it : null;
  });
  const ALIGN = ["left", "center", "right"] as const;

  /** Phones show one step of the tool at a time; without it every group shows. */
  let { step }: { step?: string } = $props();
  const show = (k: string) => !step || step === k;
</script>
{#if show("words")}
  <div class="row">
    <button class="ka-button ka-button--outline type-body" type="button" onclick={addText}>Add text</button>
    {#if !t}<span class="note type-caption">Tap a text layer on the collage to edit it.</span>{/if}
  </div>
{/if}

{#if t}
  {#if !step}
    <div class="group">
    <div class="ka-field">
      <label class="ka-label" for="text-content">Words</label>
      <textarea class="ka-input type-body" id="text-content" rows="2" bind:value={t.text} onchange={commit}></textarea>
    </div>
    <div class="scroller">
      {#each FONTS as f (f.id)}
        <button class="ka-toggle" type="button" aria-pressed={t.font === f.id} style="font:{f.css.replace('1px', '17px')}" onclick={() => ((t.font = f.id), commit())}>
          {f.name}
        </button>
      {/each}
    </div>
    <div class="row">
      <label class="swatch ka-label" for="text-color"><input id="text-color" type="color" bind:value={t.color} onchange={commit} /> Color</label>
      <div class="ka-toggle-group" role="group" aria-label="Alignment" style="flex:1;min-width:200px">
        {#each ALIGN as a (a)}
          <button class="ka-toggle-group__item" type="button" aria-pressed={t.align === a} onclick={() => ((t.align = a), commit())}>{a[0].toUpperCase() + a.slice(1)}</button>
        {/each}
      </div>
    </div>
    <Range id="text-size" label="Size" bind:value={t.size} min={20 * unit(doc)} max={600 * unit(doc)} step={1} show={(v) => Math.round(v) + " px"} />
    <Range id="text-leading" label="Line height" bind:value={t.lineHeight} min={0.7} max={2} show={(v) => v.toFixed(2)} />
    <Range id="text-spacing" label="Letter spacing" bind:value={t.spacing} min={-0.05} max={0.6} show={(v) => v.toFixed(2) + " em"} />
    </div>
  {:else if step === "words"}
    <div class="ka-field">
      <label class="ka-label" for="text-content">Words</label>
      <textarea class="ka-input type-body" id="text-content" rows="2" bind:value={t.text} onchange={commit}></textarea>
    </div>
  {:else if step === "font"}
    <div class="fonts">

      {#each FONTS as f (f.id)}
        <button class="ka-toggle" type="button" aria-pressed={t.font === f.id} style="font:{f.css.replace('1px', '17px')}" onclick={() => ((t.font = f.id), commit())}>
          {f.name}
        </button>
      {/each}
        </div>
  {:else if step === "style"}
    <div class="row">
      <label class="swatch ka-label" for="text-color"><input id="text-color" type="color" bind:value={t.color} onchange={commit} /> Color</label>
      <div class="ka-toggle-group" role="group" aria-label="Alignment" style="flex:1;min-width:200px">
        {#each ALIGN as a (a)}
          <button class="ka-toggle-group__item" type="button" aria-pressed={t.align === a} onclick={() => ((t.align = a), commit())}>{a[0].toUpperCase() + a.slice(1)}</button>
        {/each}
      </div>
    </div>
  {:else if step === "size"}
    <div class="group flush">
    <Range id="text-size" label="Size" bind:value={t.size} min={20 * unit(doc)} max={600 * unit(doc)} step={1} show={(v) => Math.round(v) + " px"} />
    <Range id="text-leading" label="Line height" bind:value={t.lineHeight} min={0.7} max={2} show={(v) => v.toFixed(2)} />
    <Range id="text-spacing" label="Letter spacing" bind:value={t.spacing} min={-0.05} max={0.6} show={(v) => v.toFixed(2) + " em"} />
    </div>
  {/if}
  {#if show("effects")}
    <div class="group">
      {#if !step}<p class="cap type-label">Effects</p>{/if}
    <div class="row">
      <label class="swatch ka-label" for="text-outline-color"><input id="text-outline-color" type="color" bind:value={t.outlineColor} onchange={commit} /> Outline</label>
      <label class="swatch ka-label" for="text-shadow-color"><input id="text-shadow-color" type="color" bind:value={t.shadowColor} onchange={commit} /> Shadow</label>
      {#if t.highlight}
        <label class="swatch ka-label" for="text-highlight"><input id="text-highlight" type="color" bind:value={t.highlight} onchange={commit} /> Highlight</label>
        <button class="ka-button ka-button--outline type-body" type="button" onclick={() => ((t.highlight = ""), commit())}>No highlight</button>
      {:else}
        <button class="ka-button ka-button--outline type-body" type="button" onclick={() => ((t.highlight = "#b7cb6c"), commit())}>Add highlight</button>
      {/if}
    </div>
    <Range id="text-outline" label="Outline width" bind:value={t.outline} />
    <Range id="text-shadow" label="Shadow" bind:value={t.shadow} />
    </div>
  {/if}
  {#if show("layer")}<LayerBar bare={!!step} />{/if}
{/if}

<style>
  /* Phones: the six fonts sit in a grid, so none is hidden off the edge. */
  .fonts {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-8);
  }
</style>
