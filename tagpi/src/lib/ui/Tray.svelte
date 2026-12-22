<script lang="ts">
  import { MAX_ASSETS } from "../assets";
  import { deleteAsset, doc, picker, placeAsset, ui } from "../store.svelte";

  /** compact: one row of tiles with no heading, for the phone sheet. */
  let { compact = false }: { compact?: boolean } = $props();
  let editing = $state(false);
  const full = $derived(ui.assets.length >= MAX_ASSETS);
  const used = $derived(
    new Set([...doc.grid.slots.map((s) => (doc.mode === "grid" ? s?.asset : null)), ...doc.items.map((i) => (i.kind === "image" && doc.mode === "free" ? i.img?.asset : null))]),
  );
</script>

<section class="tray" aria-label="Photos in this project">
  {#if !compact}
    <p class="cap type-label">Photos <span class="type-numeral">{ui.assets.length} of {MAX_ASSETS}</span></p>
  {/if}
  <div class="scroller">
    <button class="ka-tile ka-tile--placeholder add type-tab" type="button" aria-label="Add photos, {ui.assets.length} of {MAX_ASSETS} used" disabled={full} onclick={() => picker.open("photos")}>
      <svg class="ka-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12M12 6v12" /></svg>{compact ? `${ui.assets.length} of ${MAX_ASSETS}` : "Add"}
    </button>
    <button class="ka-tile ka-tile--placeholder add" type="button" aria-label="Take a photo" title="Camera" disabled={full} onclick={() => picker.open("camera")}>
      <svg class="ka-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.4" /></svg>
    </button>
    {#each ui.assets as a (a.id)}
      <button
        class={["ka-tile photo", used.has(a.id) && "used"]}
        type="button"
        aria-label={editing ? `Remove ${a.name} from the project` : `Place ${a.name}`}
        title={a.name}
        onclick={() => (editing ? deleteAsset(a.id) : placeAsset(a.id))}
      >
        <img src={a.thumb} alt="" />
        {#if used.has(a.id) && !editing}<i aria-hidden="true"><svg class="ka-icon" viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></i>{/if}
        {#if editing}<b aria-hidden="true"><svg class="ka-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></b>{/if}
      </button>
    {/each}
    {#if compact && ui.assets.length}
      <button class="ka-tile edit type-tab" type="button" aria-label={editing ? "Done removing photos" : "Edit photos"} aria-pressed={editing} onclick={() => (editing = !editing)}>
        {editing ? "Done" : "Edit"}
      </button>
    {/if}
  </div>
  {#if !compact && ui.assets.length}
    <button class="ka-button ka-button--ghost ka-button--sm type-body" type="button" aria-label={editing ? "Done removing photos" : "Edit photos"} onclick={() => (editing = !editing)}>{editing ? "Done" : "Edit"}</button>
  {/if}
</section>

<style>
  /* One row: the count, the tiles, then Edit. */
  .tray {
    display: flex;
    align-items: center;
    gap: var(--space-16);
    min-width: 0;
  }
  .tray .scroller {
    flex: 1;
    min-width: 0;
  }
  .cap {
    white-space: nowrap;
  }
  .cap span {
    margin-left: var(--space-4);
    color: var(--foreground);
  }
  .add {
    flex-direction: column;
  }
  .photo {
    position: relative;
  }
  /* A photo already placed in the collage carries a check in the corner. */
  .photo i {
    position: absolute;
    top: 3px;
    right: 3px;
    display: grid;
    place-items: center;
    width: 16px;
    height: 16px;
    border-radius: var(--radius-sm);
    background: var(--primary);
    color: var(--primary-foreground);
  }
  .photo i .ka-icon {
    width: 12px;
    height: 12px;
    stroke-width: 3;
  }
  .edit {
    background: none;
    cursor: pointer;
  }
  .edit[aria-pressed="true"] {
    background: var(--accent);
  }
  .photo b {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    background: color-mix(in srgb, var(--destructive) 80%, transparent);
    color: var(--on-status);
  }
</style>
