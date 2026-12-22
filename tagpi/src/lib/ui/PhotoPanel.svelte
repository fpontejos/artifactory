<script lang="ts">
  import { FILTERS } from "../pixels";
  import { MAX_ZOOM, MIN_ZOOM } from "../render";
  import { neutralAdjust } from "../types";
  import { clearSelectedPhoto, commit, doc, picker, selectedItem, selectedRef, ui } from "../store.svelte";
  import Range from "./Range.svelte";
  import LayerBar from "./LayerBar.svelte";
  import Tray from "./Tray.svelte";

  const ref = $derived(selectedRef());
  const frame = $derived.by(() => {
    const it = selectedItem();
    return it?.kind === "image" && doc.mode === "free" ? it : null;
  });
  const hasFrame = $derived(ui.sel?.type === "cell" || !!frame);
  const signed = (v: number) => (v > 0 ? "+" : "") + Math.round(v * 100);

  function turn() {
    if (!ref) return;
    const r = ref.rot + 90;
    ref.rot = r > 180 ? r - 360 : r;
    commit();
  }
  function flip(axis: "flipH" | "flipV") {
    if (!ref) return;
    ref[axis] = !ref[axis];
    commit();
  }
  function reset() {
    if (!ref) return;
    Object.assign(ref, { px: 0, py: 0, zoom: 1, rot: 0, flipH: false, flipV: false, adj: neutralAdjust() });
    commit();
  }

  /** Phones show one step of the tool at a time; without it every group shows. */
  let { step }: { step?: string } = $props();
  const show = (k: string) => !step || step === k;
</script>

{#if step === "replace"}
  <Tray compact />
  <p class="note type-caption">
    {#if !hasFrame}Tap a photo to place it. Select a {doc.mode === "grid" ? "cell" : "photo"} on the collage to crop, filter and adjust it.
    {:else if !ref}Tap a photo to fill this frame.
    {:else}Tap a photo to replace the one in this frame.{/if}
  </p>
  {#if ref}
    <div class="row"><button class="ka-button ka-button--outline type-body" type="button" onclick={clearSelectedPhoto}>Remove from this frame</button></div>
  {/if}
{/if}

{#if step}
  <!-- phones: the photo tray above covers an empty selection -->
{:else if !hasFrame}
  <p class="note type-caption">
    Select a {doc.mode === "grid" ? "cell" : "photo"} on the collage to crop, rotate and adjust it. Your original files stay untouched and are used at full
    resolution on export.
  </p>
  <div class="row">
    <button class="ka-button ka-button--outline type-body" type="button" onclick={() => picker.open("photos")}>Import photos</button>
  </div>
{:else if !ref}
  <p class="note type-caption">Tap a photo in the tray to fill this frame, or import a new one.</p>
  <div class="row">
    <button class="ka-button ka-button--outline type-body" type="button" onclick={() => picker.open("photos")}>Import a photo</button>
  </div>
{/if}

{#if ref && show("crop")}
  <div class="group">
    <div class="row">
      <button class="ka-button ka-button--outline type-body" type="button" onclick={turn}>Rotate 90°</button>
      <button class="ka-toggle" type="button" aria-pressed={ref.flipH} onclick={() => flip("flipH")}>Flip ↔</button>
      <button class="ka-toggle" type="button" aria-pressed={ref.flipV} onclick={() => flip("flipV")}>Flip ↕</button>
      {#if !step}
        <button class="ka-button ka-button--outline type-body" type="button" onclick={() => picker.open("photos")}>Replace</button>
        <button class="ka-button ka-button--outline type-body" type="button" onclick={clearSelectedPhoto}>Remove</button>
      {/if}
    </div>
    <Range id="photo-zoom" label="Zoom" bind:value={ref.zoom} min={MIN_ZOOM} max={MAX_ZOOM} show={(v) => v.toFixed(2) + "×"} />
    <Range id="photo-turn" label="Turn" bind:value={ref.rot} min={-180} max={180} step={1} show={(v) => Math.round(v) + "°"} />
  </div>
{/if}

{#if ref && show("filter")}
  <div class="group">
    {#if !step}<p class="cap type-label">Filter</p>{/if}
    <div class="scroller">
      {#each FILTERS as f (f.id)}
        <button class="ka-toggle" type="button" aria-pressed={ref.adj.filter === f.id} onclick={() => ((ref.adj.filter = f.id), commit())}>{f.name}</button>
      {/each}
    </div>
  </div>
{/if}

{#if ref && show("adjust")}
  <div class="group flush">
    {#if !step}<p class="cap type-label">Adjust</p>{/if}
    <Range id="adj-brightness" label="Brightness" bind:value={ref.adj.brightness} min={-1} show={signed} />
    <Range id="adj-contrast" label="Contrast" bind:value={ref.adj.contrast} min={-1} show={signed} />
    <Range id="adj-saturation" label="Saturation" bind:value={ref.adj.saturation} min={-1} show={signed} />
    <Range id="adj-temperature" label="Temperature" bind:value={ref.adj.temperature} min={-1} show={signed} />
    <Range id="adj-sharpen" label="Sharpen" bind:value={ref.adj.sharpen} />
    <div class="row"><button class="ka-button ka-button--outline type-body" type="button" onclick={reset}>Reset this photo</button></div>
  </div>
{/if}

{#if frame && show("frame")}
  <div class="group">
    {#if !step}<p class="cap type-label">Frame</p>{/if}
    <div class="row">
      {#if !frame.fixed}
        <button class="ka-toggle" type="button" aria-pressed={ui.crop} disabled={!frame.img} onclick={() => (ui.crop = !ui.crop)}>
          {ui.crop ? "Done cropping" : "Crop inside frame"}
        </button>
      {/if}
      <button class="ka-toggle" type="button" aria-pressed={frame.fixed} onclick={() => ((frame.fixed = !frame.fixed), commit())}>
        {frame.fixed ? "Unlock position" : "Lock position"}
      </button>
      <label class="swatch ka-label" for="frame-border-color"><input id="frame-border-color" type="color" bind:value={frame.borderColor} onchange={commit} /> Border</label>
    </div>
    <Range id="frame-border" label="Border width" bind:value={frame.border} min={0} max={60} step={1} />
    <Range id="frame-radius" label="Corner radius" bind:value={frame.radius} min={0} max={250} step={1} />
    <Range id="frame-shadow" label="Shadow" bind:value={frame.shadow} />
  </div>
  <LayerBar />
{/if}
