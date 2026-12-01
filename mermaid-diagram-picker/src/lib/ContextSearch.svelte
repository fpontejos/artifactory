<script lang="ts">
  import { TYPES } from "./types";
  import TypeRow from "./TypeRow.svelte";
  import { ui, words, relevance, misses } from "./state.svelte";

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
          <TypeRow t={h.t} dense lit={i === 0} note={h.fits ? undefined : " · differs from your answers"} />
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
  .none {
    margin: 0;
    font-size: 14px;
    color: var(--muted);
  }
</style>
