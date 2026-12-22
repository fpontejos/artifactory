<script lang="ts">
  import { STICKERS } from "../catalog";
  import { addSticker, commit, doc, selectedItem } from "../store.svelte";
  import { unit } from "../render";
  import Range from "./Range.svelte";
  import LayerBar from "./LayerBar.svelte";

  let color = $state("#ffd84a");
  const s = $derived.by(() => {
    const it = selectedItem();
    return it?.kind === "sticker" ? it : null;
  });

  /** Phones show one step of the tool at a time; without it every group shows. */
  let { step }: { step?: string } = $props();
  const show = (k: string) => !step || step === k;
</script>
{#if show("shapes")}
  <div class="group">
    <label class="swatch ka-label" for="sticker-color"><input id="sticker-color" type="color" bind:value={color} /> Color for new stickers</label>
    <div class="grid">
      {#each STICKERS as st (st.id)}
        <button class="ka-tile" type="button" aria-label="Add {st.name}" title={st.name} onclick={() => addSticker(st.id, color)}>
          <svg viewBox="-6 -6 112 112" aria-hidden="true"><path d={st.d} fill={color} fill-rule="evenodd" opacity={st.alpha ?? 1} /></svg>
        </button>
      {/each}
    </div>
  </div>
{/if}

{#if s}
  {#if show("selected")}
    <div class="group">
      {#if !step}<p class="cap type-label">Selected sticker</p>{/if}
      <label class="swatch ka-label" for="sticker-own-color"><input id="sticker-own-color" type="color" bind:value={s.color} onchange={commit} /> Color</label>
      <Range id="sticker-size" label="Size" bind:value={s.size} min={40 * unit(doc)} max={900 * unit(doc)} step={1} show={(v) => Math.round(v) + " px"} />
    </div>
  {/if}
  {#if show("layer")}<LayerBar bare={!!step} />{/if}
{/if}

<style>
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(var(--thumb), 1fr));
    gap: var(--space-8);
  }
  .grid .ka-tile {
    width: auto;
    height: auto;
    aspect-ratio: 1;
    padding: var(--space-8);
    background: var(--muted);
  }
  /* a dark outline keeps light and dark sticker colours readable on the muted tile */
  svg path {
    stroke: var(--foreground);
    stroke-width: 5;
    stroke-linejoin: round;
  }
  svg {
    display: block;
    width: 100%;
    height: 100%;
  }
</style>
