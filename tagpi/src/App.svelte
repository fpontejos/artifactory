<script lang="ts">
  import logo from "./assets/logo.png";
  import ImageDown from "@lucide/svelte/icons/image-down";
  import SquareCheck from "@lucide/svelte/icons/square-check";
  import { FONTS } from "./lib/catalog";
  import { closeTool, doc, importFiles, init, openTool, picker, redo, removeSelected, select, selectedItem, selectedRef, ui, undo, type Tab } from "./lib/store.svelte";
  import Stage from "./lib/Stage.svelte";
  import Tray from "./lib/ui/Tray.svelte";
  import LayoutPanel from "./lib/ui/LayoutPanel.svelte";
  import CanvasPanel from "./lib/ui/CanvasPanel.svelte";
  import PhotoPanel from "./lib/ui/PhotoPanel.svelte";
  import TextPanel from "./lib/ui/TextPanel.svelte";
  import StickersPanel from "./lib/ui/StickersPanel.svelte";
  import DrawPanel from "./lib/ui/DrawPanel.svelte";
  import ExportDialog from "./lib/ui/ExportDialog.svelte";
  import ExitGuard from "./lib/ui/ExitGuard.svelte";
  import InstallButton from "./lib/ui/InstallButton.svelte";
  import ToolFab from "./lib/ui/ToolFab.svelte";

  // Tab icons: 24px grid, 2px round stroke, drawn by the ka-icon class.
  const TABS: [Tab, string, string][] = [
    ["layout", "Layout", "M4 4h16v16H4zM12 4v16M4 12h8"],
    ["canvas", "Canvas", "M6 2v16h16M2 6h16v16"],
    ["photo", "Photos", "M4 5h16v14H4zM4 17l5-5 4 4 3-3 4 4M9 9.5h.01"],
    ["text", "Text", "M5 7V4h14v3M12 4v16M9 20h6"],
    ["stickers", "Stickers", "M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z"],
    ["draw", "Draw", "M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"],
  ];

  // Phones: tools open one at a time from the floating button, which leads with photos and folds Canvas into Layout.
  const PHONE_TABS = (["photo", "layout", "text", "stickers", "draw"] as Tab[]).map((id) => TABS.find((t) => t[0] === id)!);

  // The steps of the open tool, in order. Only steps that apply to the current selection are listed.
  const steps = $derived.by((): [string, string][] => {
    const it = selectedItem();
    switch (ui.tab) {
      case "photo": {
        const framed = ui.sel?.type === "cell" || (it?.kind === "image" && doc.mode === "free");
        if (!framed) return [["replace", "Photos"]];
        if (!selectedRef()) return [["replace", "Photos"]];
        const list: [string, string][] = [["replace", "Replace"], ["crop", "Crop"], ["filter", "Filter"], ["adjust", "Adjust"]];
        if (it?.kind === "image" && doc.mode === "free") list.push(["frame", "Frame"]);
        return list;
      }
      case "text":
        return it?.kind === "text"
          ? [["words", "Words"], ["font", "Font"], ["style", "Color"], ["size", "Size"], ["effects", "Effects"], ["layer", "Layer"]]
          : [["words", "Words"]];
      case "stickers":
        return it?.kind === "sticker" ? [["shapes", "Shapes"], ["selected", "Color and size"], ["layer", "Layer"]] : [["shapes", "Shapes"]];
      case "draw":
        return [["color", "Color"], ["width", "Width"], ["strokes", "Strokes"]];
      default:
        return doc.mode === "grid"
          ? [["templates", "Templates"], ["layouts", "Layouts"], ["ratio", "Ratio"], ["spacing", "Spacing"], ["background", "Background"]]
          : [["templates", "Templates"], ["layouts", "Layouts"], ["ratio", "Ratio"], ["background", "Background"]];
    }
  });
  const tool = $derived<Tab>(ui.tab === "canvas" ? "layout" : ui.tab);
  const step = $derived(steps.some(([id]) => id === ui.step[tool]) ? ui.step[tool] : steps[0][0]);
  const TOOL_NAME: Record<Tab, string> = { layout: "Layout", canvas: "Layout", photo: "Photos", text: "Text", stickers: "Stickers", draw: "Draw" };

  // Nothing to work on yet: the first screen asks for photos, and there is nothing to export.
  const fresh = $derived(ui.ready && !ui.assets.length);
  const blank = $derived(fresh && !doc.items.length && !doc.strokes.length);

  // Wide screens put the photo tray under the collage and show whole panels; phones reveal a tool in steps.
  const wideQuery = window.matchMedia?.("(min-width: 900px)");
  let wide = $state(wideQuery?.matches ?? false);
  $effect(() => {
    const on = () => (wide = wideQuery!.matches);
    wideQuery?.addEventListener("change", on);
    return () => wideQuery?.removeEventListener("change", on);
  });

  let photos = $state<HTMLInputElement>();
  let camera = $state<HTMLInputElement>();
  let background = $state<HTMLInputElement>();

  $effect(() => {
    picker.open = (kind) => (kind === "photos" ? photos : kind === "camera" ? camera : background)?.click();
    void init();
    for (const f of FONTS) {
      document.fonts
        ?.load(f.css.replace("1px", "24px"))
        .then(() => ui.tick++)
        .catch(() => {});
    }
  });

  function picked(e: Event, into: "canvas" | "background") {
    const input = e.currentTarget as HTMLInputElement;
    if (input.files?.length) void importFiles([...input.files], into);
    input.value = "";
  }

  function keys(e: KeyboardEvent) {
    const el = e.target as HTMLElement;
    if (el.closest("input, textarea, select") || ui.exportOpen) return;
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === "z") {
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    } else if (mod && e.key.toLowerCase() === "y") {
      e.preventDefault();
      redo();
    } else if (e.key === "Delete" || e.key === "Backspace") removeSelected();
    else if (e.key === "Escape") select(null);
  }
</script>

<svelte:window onkeydown={keys} />

<div class="shell">
  <header>
    <a class="ka-button ka-button--ghost ka-button--icon" href="/" aria-label="Back to all apps" title="Back to all apps">
      <img class="logo" src={logo} alt="" width="32" height="32" />
    </a>
    <h1 class="type-display-sm">tagpi</h1>
    <p class="status">
      {#if ui.saved}
        <span class="saved" role="img" aria-label="Saved" title="Saved">
          <SquareCheck class="ka-icon" aria-hidden="true" />
        </span>
      {:else}
        <span class="type-caption">Works offline</span>
      {/if}
    </p>
    {#if wide}<InstallButton />{/if}
    <button class="ka-button ka-button--secondary ka-button--icon" type="button" aria-label="Undo" title="Undo" disabled={!ui.canUndo} onclick={undo}>
      <svg class="ka-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5 4 10l5 5M4 10h10a5 5 0 0 1 0 10h-3" /></svg>
    </button>
    <button class="ka-button ka-button--secondary ka-button--icon" type="button" aria-label="Redo" title="Redo" disabled={!ui.canRedo} onclick={redo}>
      <svg class="ka-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5 5 5-5 5m5-5H10a5 5 0 0 0 0 10h3" /></svg>
    </button>
    <button class={["ka-button type-button", blank && "ka-button--secondary", !wide && "ka-button--icon"]} type="button" aria-label="Export" title="Export" disabled={blank} onclick={() => (ui.exportOpen = true)}>
      <ImageDown class="ka-icon" aria-hidden="true" />{#if wide}Export{/if}
    </button>
  </header>

  <main class="stage">
    {#if ui.ready}
      <Stage />
    {:else}
      <p class="opening type-body">Opening your draft</p>
    {/if}
    {#if ui.busy}<p class="busy ka-badge ka-badge--secondary type-caption" role="status">{ui.busy}</p>{/if}
  </main>

  {#if wide}
    <div class="ka-card tray">
      {#if fresh}
        <div class="start-row">
          <div>
            <p class="type-label">Drop photos here</p>
            <p class="note type-caption">Add up to 25. JPEG, PNG, HEIC or WebP. Your originals stay untouched.</p>
          </div>
          <button class="ka-button type-button" type="button" onclick={() => picker.open("photos")}>
            <svg class="ka-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12M12 6v12" /></svg>Add photos
          </button>
          <button class="ka-button ka-button--outline type-button" type="button" onclick={() => picker.open("camera")}>
            <svg class="ka-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.4" /></svg>Take a photo
          </button>
        </div>
      {:else}
        <Tray />
      {/if}
    </div>
  {/if}

  {#snippet tabbar(tabs: [Tab, string, string][], current: Tab | null, pick: (id: Tab) => void)}
    <nav class="ka-tabbar" aria-label="Tools">
      {#each tabs as [id, name, icon] (id)}
        <button class="ka-tabbar__tab type-tab" type="button" aria-current={current === id ? "true" : undefined} onclick={() => pick(id)}>
          <span class="ka-tabbar__icon"><svg class="ka-icon" viewBox="0 0 24 24" aria-hidden="true"><path d={icon} /></svg></span>
          {name}
        </button>
      {/each}
    </nav>
  {/snippet}

  {#if wide}
    <div class="dock">
      <div class="ka-sheet sheet">
        <section class="panel" aria-label="{ui.tab} tools">
          {#if ui.tab === "layout"}<LayoutPanel />
          {:else if ui.tab === "canvas"}<CanvasPanel />
          {:else if ui.tab === "photo"}<PhotoPanel />
          {:else if ui.tab === "text"}<TextPanel />
          {:else if ui.tab === "stickers"}<StickersPanel />
          {:else}<DrawPanel />{/if}
        </section>
      </div>
      <hr class="ka-separator" />
      {@render tabbar(TABS, ui.tab, (id) => (ui.tab = id))}
    </div>
  {:else if ui.open}
    <!-- Phones, a tool open: its steps in a row, then only the controls of the open step. -->
    <div class="dock open">
      <div class="steps">
        <div class="scroller" role="tablist" aria-label="{TOOL_NAME[ui.tab]} steps">
          {#each steps as [id, name] (id)}
            <button class="ka-toggle type-body" type="button" role="tab" aria-selected={step === id} aria-pressed={step === id} onclick={() => (ui.step[tool] = id)}>{name}</button>
          {/each}
        </div>
        <button class="ka-button ka-button--outline type-body" type="button" onclick={closeTool}>
          <svg class="ka-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>Done
        </button>
      </div>
      <section class="panel" aria-label="{TOOL_NAME[ui.tab]} tools">
        {#if tool === "layout"}<LayoutPanel {step} /><CanvasPanel {step} />
        {:else if tool === "photo"}<PhotoPanel {step} />
        {:else if tool === "text"}<TextPanel {step} />
        {:else if tool === "stickers"}<StickersPanel {step} />
        {:else}<DrawPanel {step} />{/if}
      </section>
    </div>
  {:else}
    <!-- Phones at rest: a floating tools button at the bottom left, over the start panel while the project has no photos. -->
    <div class="rest">
      <div class="fabs">
        <ToolFab tools={PHONE_TABS} onpick={(id) => openTool(id)} />
        <InstallButton patch />
      </div>
      {#if fresh}
        <div class="dock">
          <section class="start">
            <div>
              <h2 class="type-heading">Start with your photos</h2>
              <p class="note type-body">Add up to 25. Your originals stay untouched.</p>
            </div>
            <div class="start-actions">
              <button class="ka-button type-button" type="button" onclick={() => picker.open("photos")}>
                <svg class="ka-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12M12 6v12" /></svg>Add photos
              </button>
              <button class="ka-button ka-button--outline type-button" type="button" onclick={() => picker.open("camera")}>
                <svg class="ka-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.4" /></svg>Camera
              </button>
            </div>
            <button class="ka-button ka-button--link type-body" type="button" onclick={() => openTool("layout", "templates")}>Start from a template</button>
          </section>
        </div>
      {/if}
    </div>
  {/if}
</div>

<input bind:this={photos} id="file-photos" class="hidden" type="file" accept="image/*,.heic,.heif" multiple onchange={(e) => picked(e, "canvas")} />
<input bind:this={camera} id="file-camera" class="hidden" type="file" accept="image/*" capture="environment" onchange={(e) => picked(e, "canvas")} />
<input bind:this={background} id="file-background" class="hidden" type="file" accept="image/*,.heic,.heif" onchange={(e) => picked(e, "background")} />

{#if ui.exportOpen}<ExportDialog />{/if}
<ExitGuard />
{#if ui.toast}
  <div class="toast ka-alert" role="alert">
    <svg class="ka-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5h.01" /></svg>
    <p class="ka-alert__title type-body">{ui.toast}</p>
  </div>
{/if}

<style>
  .shell {
    height: 100%;
    display: grid;
    grid-template-areas: "head" "stage" "dock";
    grid-template-columns: minmax(0, 1fr);
    /* the collage takes what the dock leaves: the row of the floating button at rest, a fixed-height sheet while a tool is open */
    grid-template-rows: auto minmax(0, 1fr) auto;
    gap: var(--space-8);
    padding-top: var(--space-8);
  }
  header {
    grid-area: head;
    display: flex;
    align-items: center;
    gap: var(--space-8);
  }
  @media (max-width: 420px) {
    header {
      gap: var(--space-4);
    }
  }
  .logo {
    display: block;
    width: 32px;
    height: 32px;
  }
  h1 {
    margin: 0;
  }
  .status {
    flex: 1;
    min-width: 0;
    margin: 0;
    display: flex;
    color: var(--muted-foreground);
    overflow: hidden;
    white-space: nowrap;
  }
  .saved {
    display: flex;
    align-items: center;
    flex: none;
    padding: 0 var(--space-8);
  }
  .saved :global(.ka-icon) {
    width: 18px;
    height: 18px;
    color: var(--success-text);
  }
  .stage {
    grid-area: stage;
    position: relative;
    min-height: 0;
  }
  .opening {
    height: 100%;
    margin: 0;
    display: grid;
    place-items: center;
    color: var(--muted-foreground);
  }
  .busy {
    position: absolute;
    left: 50%;
    bottom: var(--space-8);
    transform: translateX(-50%);
    margin: 0;
    box-shadow: var(--shadow-xs);
  }
  /* The bottom panel runs to the screen edges; its content keeps the gutter. */
  .dock {
    grid-area: dock;
    min-height: 0;
    display: flex;
    flex-direction: column;
    margin-left: calc(var(--gutter-l) * -1);
    margin-right: calc(var(--gutter-r) * -1);
    background: var(--card);
    box-shadow: var(--shadow-sheet);
  }
  /* Phones at rest: the floating button keeps its own row, so it never covers the collage. */
  .rest {
    grid-area: dock;
    display: flex;
    flex-direction: column;
    gap: var(--space-12);
    padding-bottom: max(var(--space-16), env(safe-area-inset-bottom, 0px));
  }
  .fabs {
    display: flex;
    align-items: center;
    gap: var(--space-12);
  }
  .rest:has(.dock) {
    padding-bottom: 0;
  }
  /* One height for every tool and step, so the collage does not resize while you move between steps. */
  .dock.open {
    height: min(42dvh, 320px);
    padding-bottom: env(safe-area-inset-bottom, 0px);
  }
  .steps {
    display: flex;
    align-items: center;
    gap: var(--space-8);
    padding: var(--space-16) var(--gutter-r) 0 var(--gutter-l);
  }
  .steps .scroller {
    flex: 1;
    min-width: 0;
    gap: var(--space-4);
  }
  .steps .ka-toggle:not([aria-pressed="true"]) {
    background: none;
    color: var(--muted-foreground);
  }
  .steps .ka-toggle[aria-pressed="true"] {
    font-weight: 700;
  }
  .steps > .ka-button {
    flex: none;
    padding: 0 var(--space-12);
  }
  .dock.open .panel {
    gap: var(--space-16);
    margin: 0;
    padding: var(--space-16) var(--gutter-r) var(--space-16) var(--gutter-l);
  }
  .start {
    display: grid;
    gap: var(--space-16);
    justify-items: center;
    padding: var(--space-20) var(--gutter-r) calc(var(--space-12) + env(safe-area-inset-bottom, 0px)) var(--gutter-l);
  }
  .start > div:first-child {
    justify-self: stretch;
  }
  .start h2 {
    margin: 0;
  }
  .start-actions {
    justify-self: stretch;
    display: flex;
    gap: var(--space-8);
  }
  .start-actions .ka-button:first-child {
    flex: 1;
  }
  .start-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-8) var(--space-16);
  }
  .start-row p {
    margin: 0;
  }
  .sheet {
    flex: 1;
    min-height: 0;
    gap: var(--space-12);
    padding: var(--space-20) var(--gutter-r) 0 var(--gutter-l);
  }
  .panel {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-content: start;
    gap: var(--space-20);
    /* room for control shadows and focus rings at the scroll edges */
    margin-inline: -4px;
    padding: 2px 4px var(--space-16);
    scrollbar-width: thin;
  }
  .dock .ka-separator {
    background: var(--muted);
  }
  .ka-tabbar {
    padding: 0 var(--gutter-r) env(safe-area-inset-bottom, 0px) var(--gutter-l);
  }
  .hidden {
    position: fixed;
    left: -200vw;
    width: 1px;
    height: 1px;
    opacity: 0;
  }
  .toast {
    position: fixed;
    left: var(--space-16);
    right: var(--space-16);
    /* above the row of the floating button */
    bottom: calc(72px + var(--space-16) + env(safe-area-inset-bottom, 0px));
    z-index: 30;
    margin: 0 auto;
    max-width: 420px;
    box-shadow: var(--shadow-md);
  }
  @media (min-width: 900px) {
    .shell {
      grid-template-areas: "head head" "stage dock" "tray dock";
      grid-template-columns: minmax(0, 1fr) 400px;
      grid-template-rows: auto minmax(0, 1fr) auto;
      column-gap: var(--space-24);
      row-gap: var(--space-16);
      padding: var(--space-12) 0 var(--space-24);
    }
    /* the tray is as wide as its row of photos and sits centred under the collage */
    .tray {
      grid-area: tray;
      justify-self: center;
      min-width: 0;
      max-width: 100%;
      padding: var(--space-12) var(--space-16);
    }
    .dock {
      margin: 0;
      box-shadow: var(--shadow-md);
    }
    .dock .ka-tabbar {
      order: -2;
      padding: 0 var(--space-8);
    }
    .dock .ka-separator {
      order: -1;
    }
    .sheet {
      box-shadow: none;
      padding: var(--space-20) var(--space-16) 0;
    }
    .toast {
      bottom: var(--space-24);
    }
  }
</style>
