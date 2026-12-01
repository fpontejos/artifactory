<script lang="ts">
  import { TYPES } from "./types";
  import Glyph from "./Glyph.svelte";
  import { ui, words, relevance, misses, select, statusClass } from "./state.svelte";

  const EXAMPLES = ["database schema", "login API calls", "release schedule", "root cause of an outage", "cloud infrastructure", "folder structure", "budget breakdown", "order status lifecycle"];

  const ranked = $derived.by(() => {
    if (!words().length) return [];
    return TYPES.map((t) => ({ t, r: relevance(t), fits: misses(t).length === 0 }))
      .filter((x) => x.r > 0)
      .sort((a, b) => Number(b.fits) - Number(a.fits) || b.r - a.r)
      .slice(0, 4);
  });
</script>

<section class="ctx" aria-label="Search by what you are modelling">
  <label for="ctx" class="lbl">What are you modelling?</label>
  <div class="field">
    <input id="ctx" type="search" autocomplete="off" placeholder="e.g. database schema, login flow, sprint board" bind:value={ui.q} />
  </div>
  {#if !ui.q}
    <div class="ex" role="group" aria-label="Examples">
      {#each EXAMPLES as e (e)}
        <button type="button" onclick={() => (ui.q = e)}>{e}</button>
      {/each}
    </div>
  {:else if ranked.length}
    <ol class="hits">
      {#each ranked as h, i (h.t.id)}
        <li>
          <button type="button" class:top={i === 0} onclick={() => select(h.t.id)}>
            <Glyph form={h.t.f.form[0]} size={22} />
            <span class="nm">{h.t.name}{#if h.t.status !== "Stable"}<span class="badge {statusClass(h.t.status)}">{h.t.status === "Beta" ? "beta" : "plugin"}</span>{/if}</span>
            <span class="us">{h.t.use}{#if !h.fits}<em> · differs from your answers</em>{/if}</span>
          </button>
        </li>
      {/each}
    </ol>
  {:else}
    <p class="none">No type mentions “{ui.q}”. Try a broader word, or answer the questions below.</p>
  {/if}
</section>

<style>
  .ctx {
    display: grid;
    gap: 8px;
  }
  .lbl {
    font-family: var(--face-display);
    font-weight: 600;
    font-size: 22px;
    line-height: 1.1;
  }
  input {
    width: 100%;
    min-height: 50px;
    padding: 0 14px;
    font: inherit;
    font-size: 17px;
    border: 1.5px solid var(--line-strong);
    border-radius: 6px;
    background: var(--bg);
    color: var(--ink);
  }
  .ex {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .ex button {
    min-height: 34px;
    padding: 0 12px;
    border-radius: 999px;
    border: 1px solid var(--line);
    background: var(--bg);
    color: var(--ink);
    font: inherit;
    font-size: 14px;
    cursor: pointer;
  }
  .ex button:hover {
    border-color: var(--line-strong);
  }
  .hits {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 4px;
  }
  .hits button {
    --glyph-fill: var(--panel);
    width: 100%;
    display: grid;
    grid-template-columns: 22px minmax(0, 1fr);
    gap: 0 10px;
    align-items: center;
    padding: 8px 10px;
    border: 1px solid var(--line);
    border-radius: 4px;
    background: var(--bg);
    color: var(--ink);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .hits button.top {
    --glyph-fill: var(--accent);
    border-color: var(--line-strong);
  }
  .hits button:hover {
    border-color: var(--line-strong);
  }
  .nm {
    font-weight: 600;
    display: flex;
    gap: 8px;
    align-items: center;
  }
  .us {
    grid-column: 2;
    font-size: 14px;
    color: var(--muted);
  }
  em {
    font-style: normal;
  }
  .none {
    margin: 0;
    font-size: 14px;
    color: var(--muted);
  }
  .badge {
    font-size: 12px;
    font-weight: 600;
    padding: 0 6px;
    border-radius: 3px;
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
