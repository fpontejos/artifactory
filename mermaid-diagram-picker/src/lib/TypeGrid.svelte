<script lang="ts">
  import { FAMILIES } from "./types";
  import Glyph from "./Glyph.svelte";
  import { ui, select, clearAll, facetLabel, statusClass, type Scored } from "./state.svelte";

  let { scored, matches, compact = false }: { scored: Scored[]; matches: number; compact?: boolean } = $props();
</script>

<section class="results" class:compact class:neutral={matches === scored.length} aria-label="Diagram types">
  {#if matches === 0 && !compact}
    <p class="empty">Nothing satisfies every answer{ui.q ? ` and “${ui.q}”` : ""}. Types that miss by one answer are outlined; remove an answer or <button type="button" class="link" onclick={clearAll}>clear all</button>.</p>
  {/if}
  <div class="fams">
    {#each FAMILIES as fam (fam)}
      {@const members = scored.filter((s) => s.t.family.includes(fam))}
      <div class="fam">
        <h3>{fam} <span>{members.filter((s) => s.level === 0).length}/{members.length}</span></h3>
        <div class="tiles">
          {#each members as s (s.t.id)}
            <button type="button" class="tile lv{s.level}" class:cur={ui.selected === s.t.id} aria-pressed={ui.selected === s.t.id} onclick={() => select(ui.selected === s.t.id ? null : s.t.id)}>
              <Glyph form={s.t.f.form[0]} size={24} />
              <span class="tn">{s.t.name}</span>
              {#if s.t.status !== "Stable"}<span class="badge {statusClass(s.t.status)}">{s.t.status === "Beta" ? "beta" : "plugin"}</span>{/if}
              {#if s.level === 1 && !compact}<span class="miss">differs on {facetLabel(s.m[0]).toLowerCase()}</span>{/if}
            </button>
          {/each}
        </div>
      </div>
    {/each}
  </div>
</section>

<style>
  .empty {
    margin: 0 0 14px;
    color: var(--muted);
  }
  .link {
    background: none;
    border: 0;
    padding: 0;
    font: inherit;
    color: var(--ink);
    text-decoration: underline;
    cursor: pointer;
  }
  .fams {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 230px), 1fr));
    gap: 18px 16px;
  }
  .fam h3 {
    display: flex;
    justify-content: space-between;
    font-size: 13px;
    font-weight: 600;
    color: var(--muted);
    margin: 0 0 6px;
  }
  .fam h3 span {
    font-variant-numeric: tabular-nums;
    font-weight: 400;
  }
  .tiles {
    display: grid;
    gap: 4px;
  }
  .tile {
    --glyph-fill: var(--panel);
    display: grid;
    grid-template-columns: 24px minmax(0, 1fr) auto;
    align-items: center;
    gap: 0 10px;
    min-height: 44px;
    padding: 6px 10px;
    border-radius: 4px;
    border: 1px solid var(--line);
    background: var(--bg);
    color: var(--ink);
    font: inherit;
    font-size: 15px;
    text-align: left;
    cursor: pointer;
    transition:
      opacity 0.25s,
      background 0.2s,
      border-color 0.2s;
  }
  .tile.lv0 {
    --glyph-fill: var(--accent);
    border-color: var(--line-strong);
    font-weight: 500;
  }
  .tile.lv1 {
    opacity: 0.6;
    border-style: dashed;
  }
  .tile.lv2 {
    opacity: 0.32;
  }
  .neutral .tile.lv0:not(.cur) {
    --glyph-fill: var(--panel);
    border-color: var(--line);
    font-weight: 500;
  }
  .neutral .tile.lv0:not(.cur):hover {
    border-color: var(--line-strong);
  }
  .tile:hover {
    opacity: 1;
  }
  .tile.cur {
    background: var(--sel-bg);
    color: var(--sel-ink);
    border-color: var(--accent);
    opacity: 1;
  }
  .compact .fams {
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 190px), 1fr));
    gap: 14px 14px;
  }
  .compact .tile {
    min-height: 40px;
    font-size: 14px;
    padding: 4px 8px;
  }
  .tn {
    overflow-wrap: anywhere;
  }
  .miss {
    grid-column: 2 / -1;
    font-size: 13px;
    font-weight: 400;
    color: var(--muted);
  }
  .tile.cur .miss {
    color: inherit;
  }
  .badge {
    font-size: 13px;
    font-weight: 600;
    padding: 1px 7px;
    border-radius: 3px;
    white-space: nowrap;
  }
  .badge.bt {
    background: var(--beta);
    color: var(--beta-ink);
  }
  .badge.pl {
    background: var(--plum);
    color: var(--plum-ink);
  }
</style>
