<script lang="ts">
  import type { Doc } from "../types";
  import { exportDoc, type ExportOptions } from "../export";
  import { doc, ui } from "../store.svelte";
  import Range from "./Range.svelte";

  let opts = $state<ExportOptions>({ format: "jpeg", quality: 0.92, edge: 2000, transparent: false });
  let phase = $state<"idle" | "working" | "done">("idle");
  let progress = $state("");
  let message = $state("");
  let result = $state.raw<{ blob: Blob; url: string; w: number; h: number } | null>(null);

  const k = $derived(opts.edge / Math.max(doc.w, doc.h));
  const outW = $derived(Math.round(doc.w * k));
  const outH = $derived(Math.round(doc.h * k));
  const size = (b: number) => (b > 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.round(b / 1024) + " kB");

  const filename = $derived(result ? `tagpi-${result.w}x${result.h}.${opts.format === "png" ? "png" : "jpg"}` : "");
  const file = $derived(result ? new File([result.blob], filename, { type: result.blob.type }) : null);
  // phones offer the system share sheet, which is also how a photo reaches the camera roll
  const canShare = $derived(!!file && !!navigator.canShare?.({ files: [file] }));

  function changed() {
    if (result) URL.revokeObjectURL(result.url);
    result = null;
    phase = "idle";
    message = "";
  }

  async function render() {
    changed();
    phase = "working";
    try {
      const out = await exportDoc($state.snapshot(doc) as Doc, $state.snapshot(opts), (t) => (progress = t));
      result = { ...out, url: URL.createObjectURL(out.blob) };
      phase = "done";
    } catch (err) {
      phase = "idle";
      message = err instanceof Error ? err.message : "The export failed. Try a smaller size.";
    }
  }

  async function share() {
    if (!file) return;
    try {
      await navigator.share({ files: [file] });
    } catch (err) {
      if ((err as { name?: string })?.name !== "AbortError") message = "Sharing failed. Use Save image instead.";
    }
  }

  function close() {
    changed();
    ui.exportOpen = false;
  }
</script>

<svelte:window onkeydown={(e) => e.key === "Escape" && close()} />

<div class="veil" role="presentation" onclick={(e) => e.target === e.currentTarget && close()}>
  <div class="ka-sheet dialog" role="dialog" aria-modal="true" aria-labelledby="export-title">
    <header>
      <h2 class="ka-sheet__title type-heading" id="export-title">Export</h2>
      <button class="ka-button ka-button--ghost ka-button--icon" type="button" aria-label="Close" onclick={close}>
        <svg class="ka-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
      </button>
    </header>

    <div class="group">
      <p class="cap type-label">Format</p>
      <div class="ka-toggle-group" role="group" aria-label="Format">
        <button class="ka-toggle-group__item" type="button" aria-pressed={opts.format === "jpeg"} onclick={() => ((opts.format = "jpeg"), changed())}>JPEG</button>
        <button class="ka-toggle-group__item" type="button" aria-pressed={opts.format === "png"} onclick={() => ((opts.format = "png"), changed())}>PNG · lossless</button>
      </div>
      {#if opts.format === "jpeg"}
        <Range id="export-quality" label="Quality" bind:value={opts.quality} min={0.5} max={1} onchange={changed} />
      {:else}
        <label class="ka-field ka-field--horizontal ka-label" for="export-transparent">
          <input class="ka-checkbox" id="export-transparent" type="checkbox" bind:checked={opts.transparent} onchange={changed} /> Transparent background
        </label>
      {/if}
    </div>

    <div class="group">
      <p class="cap type-label">Longest edge</p>
      <div class="ka-toggle-group" role="group" aria-label="Longest edge in pixels">
        {#each [2000, 3000, 4096] as edge (edge)}
          <button class="ka-toggle-group__item" type="button" aria-pressed={opts.edge === edge} onclick={() => ((opts.edge = edge), changed())}>{edge} px</button>
        {/each}
      </div>
    </div>

    <div class="ka-item ka-item--muted">
      <div class="ka-item__content">
        <p class="ka-item__title type-label">Output</p>
        <p class="ka-item__description type-code">{outW} × {outH} px · {doc.ratio} · {opts.format === "png" ? "PNG" : "JPEG"}</p>
      </div>
    </div>

    {#if phase === "done" && result}
      <div class="preview checker">
        <img src={result.url} alt="Exported collage preview" />
      </div>
      <p class="size type-code">{result.w} × {result.h} px · {size(result.blob.size)}</p>
      <a class="ka-button type-button" href={result.url} download={filename}>Save image</a>
      {#if canShare}
        <button class="ka-button ka-button--outline type-button" type="button" onclick={share}>Share</button>
      {/if}
    {:else}
      <button class="ka-button type-button" type="button" disabled={phase === "working"} onclick={render}>
        {phase === "working" ? progress || "Rendering" : "Export image"}
      </button>
      {#if phase !== "working"}<p class="note type-caption center">Renders from your original files.</p>{/if}
    {/if}
    {#if message}<p class="note type-caption" role="status">{message}</p>{/if}
  </div>
</div>

<style>
  .veil {
    position: fixed;
    inset: 0;
    z-index: 20;
    display: grid;
    align-items: end;
    justify-items: center;
    background: color-mix(in srgb, var(--foreground) 50%, transparent);
  }
  .dialog {
    width: min(480px, 100%);
    max-height: 100%;
    overflow-y: auto;
    padding-bottom: max(var(--space-20), env(safe-area-inset-bottom, 0px));
  }
  header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .preview {
    display: grid;
    place-items: center;
    padding: var(--space-12);
    border-radius: var(--radius-lg);
  }
  .preview img {
    display: block;
    max-width: 100%;
    max-height: 38vh;
    box-shadow: var(--shadow-md);
  }
  .size {
    margin: 0;
  }
  .center {
    text-align: center;
  }
  @media (min-width: 900px) {
    .veil {
      align-items: center;
      padding: var(--space-24);
    }
    .dialog {
      box-shadow: var(--shadow-md);
      padding-bottom: var(--space-20);
    }
  }
</style>
