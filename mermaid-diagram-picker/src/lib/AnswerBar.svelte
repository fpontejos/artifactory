<script lang="ts">
  import { FACETS } from "./types";
  import { ui, removeValue, clearAll, restoreUndo, activeCount } from "./state.svelte";

  const pills = $derived(FACETS.flatMap((f) => ui.sel[f.key].map((v) => ({ key: f.key, label: f.label, v }))));
</script>

{#if pills.length || ui.undo}
  <div class="bar" aria-label="Your answers">
    {#each pills as p (p.key + p.v)}
      <button type="button" class="pill" onclick={() => removeValue(p.key, p.v)} aria-label="Remove {p.label}: {p.v}">
        <span class="k">{p.label}</span>{p.v}<span class="x" aria-hidden="true">×</span>
      </button>
    {/each}
    {#if activeCount()}<button type="button" class="link" onclick={clearAll}>Start over</button>{/if}
    {#if ui.undo}<button type="button" class="link" onclick={restoreUndo}>Undo</button>{/if}
  </div>
{/if}

<style>
  .bar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 34px;
    padding: 0 6px 0 10px;
    border-radius: 999px;
    border: 0;
    background: var(--sel-bg);
    color: var(--sel-ink);
    font: inherit;
    font-size: 14px;
    cursor: pointer;
  }
  .k {
    opacity: 0.7;
  }
  .x {
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: color-mix(in srgb, var(--accent) 16%, transparent);
    font-size: 15px;
    line-height: 1;
  }
  .pill:hover .x {
    background: var(--accent);
    color: var(--accent-ink);
  }
  .link {
    background: none;
    border: 0;
    padding: 4px 2px;
    min-height: 34px;
    font: inherit;
    font-size: 14px;
    color: var(--ink);
    text-decoration: underline;
    text-underline-offset: 3px;
    cursor: pointer;
  }
</style>
