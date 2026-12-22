<script lang="ts">
  import { RATIOS } from "../catalog";
  import { commit, doc, loadExample, picker, resize, startOver, ui } from "../store.svelte";
  import Range from "./Range.svelte";

  let cw = $state(0);
  let ch = $state(0);
  let confirming = $state<"" | "blank" | "example">("");
  $effect(() => {
    cw = doc.w;
    ch = doc.h;
  });

  const TYPES = [
    ["color", "Color"],
    ["gradient", "Gradient"],
    ["blur", "Blur"],
    ["image", "Image"],
  ] as const;

  function setType(type: (typeof TYPES)[number][0]) {
    doc.bg.type = type;
    if ((type === "blur" || type === "image") && !doc.bg.asset) doc.bg.asset = ui.assets[0]?.id ?? null;
    commit();
  }

  /** Phones show one step of the tool at a time; without it every group shows. */
  let { step }: { step?: string } = $props();
  const show = (k: string) => !step || step === k;
</script>

{#if show("ratio")}
<div class="group">
  {#if !step}<p class="cap type-label">Aspect ratio</p>{/if}
  <div class="scroller">
    {#each RATIOS as r (r.id)}
      {@const k = 22 / Math.max(r.w, r.h)}
      <button class={["ka-tile ratio type-code", doc.ratio === r.id && "ka-tile--selected"]} type="button" aria-pressed={doc.ratio === r.id} onclick={() => resize(r.w, r.h, r.id)}>
        <i style="width:{r.w * k}px;height:{r.h * k}px"></i>{r.id}
      </button>
    {/each}
  </div>
  <form
    class="row"
    onsubmit={(e) => {
      e.preventDefault();
      resize(cw, ch, "custom");
    }}
  >
    <label class="ka-field ka-field--horizontal ka-label" for="canvas-w">W <input class="ka-input type-body" id="canvas-w" type="number" min="200" max="4096" bind:value={cw} /></label>
    <label class="ka-field ka-field--horizontal ka-label" for="canvas-h">H <input class="ka-input type-body" id="canvas-h" type="number" min="200" max="4096" bind:value={ch} /></label>
    <button class="ka-button ka-button--outline type-body" type="submit" disabled={cw === doc.w && ch === doc.h}>Set size</button>
  </form>
  <p class="note type-caption">Custom sizes are in pixels, 200 to 4096 per side.</p>
</div>
{/if}

{#if show("background")}
<div class="group">
  {#if !step}<p class="cap type-label">Background</p>{/if}
  <div class="ka-toggle-group" role="group" aria-label="Background type">
    {#each TYPES as [id, name] (id)}
      <button class="ka-toggle-group__item" type="button" aria-pressed={doc.bg.type === id} onclick={() => setType(id)}>{name}</button>
    {/each}
  </div>
  {#if doc.bg.type === "color"}
    <label class="swatch ka-label" for="bg-color"><input id="bg-color" type="color" bind:value={doc.bg.color} onchange={commit} /> Fill color</label>
  {:else if doc.bg.type === "gradient"}
    <div class="row">
      <label class="swatch ka-label" for="bg-from"><input id="bg-from" type="color" bind:value={doc.bg.from} onchange={commit} /> From</label>
      <label class="swatch ka-label" for="bg-to"><input id="bg-to" type="color" bind:value={doc.bg.to} onchange={commit} /> To</label>
    </div>
    <Range id="bg-angle" label="Angle" bind:value={doc.bg.angle} min={0} max={360} step={5} show={(v) => v + "°"} />
  {:else}
    <div class="scroller">
      {#each ui.assets as a (a.id)}
        <button class={["ka-tile", doc.bg.asset === a.id && "ka-tile--selected"]} type="button" aria-label="Use {a.name}" aria-pressed={doc.bg.asset === a.id} onclick={() => ((doc.bg.asset = a.id), commit())}>
          <img src={a.thumb} alt="" />
        </button>
      {/each}
      <button class="ka-tile ka-tile--placeholder upload type-tab" type="button" onclick={() => picker.open("background")}>
        <svg class="ka-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12M12 6v12" /></svg>Upload
      </button>
    </div>
    {#if doc.bg.type === "blur"}
      <Range id="bg-blur" label="Blur" bind:value={doc.bg.blur} />
    {/if}
  {/if}
</div>
{/if}

{#if !step || step === "templates"}
<div class="group">
  <p class="cap type-label">Project</p>
  <div class="row">
    {#if confirming === "blank"}
      <span class="note type-caption" style="flex-basis:100%">Remove all photos and layers?</span>
      <button class="ka-button ka-button--destructive type-body" type="button" onclick={() => ((confirming = ""), startOver())}>Start over</button>
      <button class="ka-button ka-button--outline type-body" type="button" onclick={() => (confirming = "")}>Keep it</button>
    {:else if confirming === "example"}
      <span class="note type-caption" style="flex-basis:100%">Replace all photos and layers with the example collage and its sample photos?</span>
      <button class="ka-button ka-button--destructive type-body" type="button" onclick={() => ((confirming = ""), loadExample())}>Reset to example</button>
      <button class="ka-button ka-button--outline type-body" type="button" onclick={() => (confirming = "")}>Keep it</button>
    {:else}
      <button class="ka-button ka-button--outline type-body" type="button" onclick={() => (confirming = "blank")}>Start a blank project</button>
      <button class="ka-button ka-button--outline type-body" type="button" onclick={() => (confirming = "example")}>Reset to example</button>
    {/if}
  </div>
</div>
{/if}

<style>
  .ratio {
    flex-direction: column;
    justify-content: flex-end;
    gap: var(--space-4);
    padding-bottom: 6px;
  }
  .upload {
    flex-direction: column;
  }
  .ratio i {
    display: block;
    border: 2px solid currentColor;
  }
  .ka-field--horizontal {
    flex: 1 1 96px;
  }
  .ka-input {
    min-width: 0;
  }
</style>
