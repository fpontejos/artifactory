<script lang="ts">
  import { FACETS, MORE_COUNT } from "./types";
  import Glyph from "./Glyph.svelte";
  import { ui, count, toggle } from "./state.svelte";
</script>

<aside class="filters" aria-label="Questions">
  {#each FACETS.filter((f) => !f.more || ui.more) as f, i (f.key)}
    <details open={i === 0 || ui.sel[f.key].length > 0}>
      <summary>
        <span class="qq">{f.question}</span>
        {#if ui.sel[f.key].length}<span class="chosen">{ui.sel[f.key].join(", ")}</span>{/if}
      </summary>
      <div class="chips">
        {#each f.values as v (v)}
          {@const on = ui.sel[f.key].includes(v)}
          {@const c = count(f.key, v)}
          <button type="button" class="chip" class:on aria-pressed={on} disabled={!on && c === 0} onclick={() => toggle(f.key, v)}>
            {#if f.key === "form"}<Glyph form={v} size={16} />{/if}
            <span>{v}</span><span class="n">{c}</span>
          </button>
        {/each}
      </div>
    </details>
  {/each}
  <button type="button" class="morebtn" aria-expanded={ui.more} onclick={() => (ui.more = !ui.more)}>
    {ui.more ? "Fewer questions" : `${MORE_COUNT} more questions`}
  </button>
  <p class="hint">Pick several answers in one question to widen; answers across questions narrow. Numbers show how many types each answer leaves.</p>
</aside>

<style>
  .filters {
    background: var(--panel);
    border-radius: 6px;
    padding: 14px;
  }
  details {
    border-bottom: 1px solid var(--line);
  }
  summary {
    display: grid;
    gap: 2px;
    padding: 10px 0;
    min-height: 44px;
    cursor: pointer;
    list-style: none;
    position: relative;
    padding-right: 22px;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  summary::after {
    content: "+";
    position: absolute;
    right: 2px;
    top: 9px;
    font-size: 18px;
    color: var(--muted);
  }
  details[open] summary::after {
    content: "–";
  }
  .qq {
    font-weight: 600;
    font-size: 15px;
  }
  .chosen {
    font-size: 13px;
    color: var(--accent);
    font-weight: 600;
  }
  details[open] .chips {
    padding-bottom: 12px;
  }
  .chips {
    clear: both;
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }
  .chip {
    --glyph-fill: transparent;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 34px;
    padding: 0 9px;
    border-radius: 4px;
    border: 1px solid var(--line);
    background: var(--bg);
    color: var(--ink);
    font: inherit;
    font-size: 14px;
    cursor: pointer;
  }
  .chip:hover:not(:disabled) {
    border-color: var(--line-strong);
  }
  .chip.on {
    --glyph-fill: var(--accent);
    background: var(--sel-bg);
    color: var(--sel-ink);
    border-color: var(--accent);
  }
  .chip:disabled {
    opacity: 0.38;
    cursor: default;
  }
  .n {
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    color: var(--muted);
  }
  .chip.on .n {
    color: inherit;
    opacity: 0.75;
  }
  .morebtn {
    margin-top: 10px;
    width: 100%;
    min-height: 44px;
    border: 1px dashed var(--muted);
    border-radius: 4px;
    background: transparent;
    color: var(--ink);
    font: inherit;
    font-size: 14px;
    cursor: pointer;
  }
  .hint {
    font-size: 13px;
    color: var(--muted);
    margin: 10px 0 0;
  }
</style>
