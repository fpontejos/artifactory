<script lang="ts">
  import { TYPES } from "./lib/types";
  import Filters from "./lib/Filters.svelte";
  import Guided from "./lib/Guided.svelte";
  import AnswerBar from "./lib/AnswerBar.svelte";
  import TypeGrid from "./lib/TypeGrid.svelte";
  import DetailPanel from "./lib/DetailPanel.svelte";
  import ThemeToggle from "./lib/ThemeToggle.svelte";
  import { ui, score, persist, select } from "./lib/state.svelte";

  $effect(() => {
    void JSON.stringify(ui.sel);
    void ui.more;
    void ui.mode;
    persist();
  });

  const scored = $derived(score());
  const matches = $derived(scored.filter((s) => s.level === 0));
  const near = $derived(scored.filter((s) => s.level === 1));
  const current = $derived(ui.selected ? scored.find((s) => s.t.id === ui.selected) : undefined);
  // Prev/next walks matches, then near misses, then the rest.
  const order = $derived([0, 1, 2].flatMap((lv) => scored.filter((s) => s.level === lv).map((s) => s.t.id)));

  // On a phone the panel sits above the lists, so bring it into view on selection.
  $effect(() => {
    if (ui.selected && innerWidth < 700) document.querySelector(".dcol")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  const headline = $derived(
    matches.length === 0 ? "No type fits every answer" : matches.length === TYPES.length ? `All ${TYPES.length} types` : matches.length === 1 ? `${matches[0].t.name} is the one` : `${matches.length} types fit`,
  );
</script>

<div class="app {ui.mode}" class:open={!!current}>
  <header class="top">
    <h1>Mermaid diagram picker</h1>
    <div class="tools">
      <div class="modes" role="tablist" aria-label="Mode">
        <button type="button" role="tab" aria-selected={ui.mode === "guide"} class:on={ui.mode === "guide"} onclick={() => (ui.mode = "guide")}>Guide me</button>
        <button type="button" role="tab" aria-selected={ui.mode === "browse"} class:on={ui.mode === "browse"} onclick={() => (ui.mode = "browse")}>Browse all</button>
      </div>
      <a class="home" href="https://artifactory-apps.netlify.app/" aria-label="Back to all apps" title="Back to all apps">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M3 11l9-8 9 8M5 9.5V21h5v-6h4v6h5V9.5" />
        </svg>
      </a>
      <ThemeToggle />
    </div>
  </header>

  <div class="shell">
    <div class="left">
      <AnswerBar />
      {#if ui.mode === "guide"}
        <Guided {matches} {near} />
      {:else}
        <Filters />
      {/if}
    </div>
    <main class="mid">
      <div class="rhead">
        <h2 class="rh">{headline}</h2>
        {#if matches.length < TYPES.length}<span class="legend"><i class="k0"></i>fits <i class="k1"></i>misses one</span>{/if}
      </div>
      <TypeGrid {scored} matches={matches.length} compact={ui.mode === "guide"} />
    </main>
    {#if current}
      <div class="dcol">
        <DetailPanel s={current} {order} />
      </div>
    {/if}
  </div>
</div>

<style>
  .app {
    max-width: 1560px;
    margin: 0 auto;
    padding-bottom: 40px;
  }
  .top {
    display: flex;
    flex-wrap: wrap;
    gap: 12px 24px;
    align-items: center;
    justify-content: space-between;
    padding-top: clamp(18px, 2.6vw, 30px);
    margin-bottom: 18px;
  }
  h1 {
    font-family: var(--face-display);
    font-weight: 600;
    font-size: clamp(32px, 4vw, 44px);
    line-height: 1.05;
    letter-spacing: -0.02em;
    margin: 0;
  }
  .tools {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .home {
    display: inline-grid;
    place-items: center;
    width: 46px;
    height: 46px;
    border-radius: 6px;
    background: var(--panel);
    color: var(--ink);
  }
  .modes {
    display: inline-flex;
    padding: 3px;
    border-radius: 6px;
    background: var(--panel);
  }
  .modes button {
    min-height: 40px;
    padding: 0 16px;
    border: 0;
    border-radius: 4px;
    background: transparent;
    color: var(--ink);
    font: inherit;
    font-size: 15px;
    font-weight: 600;
    cursor: pointer;
  }
  .modes button.on {
    background: var(--bg);
    color: var(--ink);
    box-shadow: 0 1px 3px color-mix(in srgb, #000 12%, transparent);
  }
  .shell {
    display: grid;
    grid-template-columns: minmax(0, 440px) minmax(0, 1fr);
    gap: 28px;
    align-items: start;
  }
  .browse .shell {
    grid-template-columns: minmax(0, 330px) minmax(0, 1fr);
  }
  .shell {
    grid-template-areas: "l m";
  }
  .left {
    grid-area: l;
  }
  .mid {
    grid-area: m;
  }
  .dcol {
    grid-area: d;
  }
  /* A type is selected: questions and list shrink to single-column panels, details take the rest. */
  .open .shell,
  .open.browse .shell {
    grid-template-columns: minmax(0, 300px) minmax(0, 230px) minmax(0, 1fr);
    grid-template-areas: "l m d";
    gap: 18px;
  }
  .open .mid :global(.fams) {
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }
  .open .mid,
  .open .left {
    position: sticky;
    top: 10px;
    max-height: calc(100vh - 20px);
    overflow-y: auto;
    overscroll-behavior: contain;
    padding-right: 4px;
  }
  .left {
    display: grid;
    gap: 16px;
  }
  .dcol {
    position: sticky;
    container-type: inline-size;
    top: 10px;
    height: calc(100vh - 20px);
    overflow: hidden;
    border: 1px solid var(--line);
    border-top: 3px solid var(--accent);
    border-radius: 6px;
  }
  .rhead {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 6px 16px;
    margin-bottom: 12px;
  }
  .rh {
    font-family: var(--face-display);
    font-weight: 600;
    font-size: 22px;
    line-height: 1.1;
    margin: 0;
  }
  .legend {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    color: var(--muted);
  }
  .legend i {
    display: inline-block;
    width: 14px;
    height: 14px;
    border-radius: 3px;
    border: 1.5px solid var(--line-strong);
  }
  .legend i.k1 {
    border-style: dashed;
    opacity: 0.7;
    margin-left: 8px;
  }
  @media (max-width: 1099px) {
    .open .shell,
    .open.browse .shell {
      grid-template-columns: minmax(0, 260px) minmax(0, 1fr);
      grid-template-areas: "l d" "m d";
    }
    .open .left,
    .open .mid {
      position: static;
      max-height: none;
      overflow: visible;
    }
  }
  @media (max-width: 900px) {
    .shell,
    .browse .shell {
      grid-template-columns: minmax(0, 1fr);
      grid-template-areas: "l" "m";
    }
  }
  @media (max-width: 699px) {
    .open .shell,
    .open.browse .shell {
      grid-template-columns: minmax(0, 1fr);
      grid-template-areas: "d" "l" "m";
    }
    .dcol {
      position: static;
      height: auto;
      overflow: visible;
    }
    .dcol :global(.panel) {
      height: auto;
      overflow: visible;
    }
  }
</style>
