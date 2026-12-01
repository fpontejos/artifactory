<script lang="ts">
  import { FACETS, VALUE_HINTS } from "./types";
  import Glyph from "./Glyph.svelte";
  import { ui, count, select, statusClass, facetLabel, type Scored } from "./state.svelte";

  let { matches, near }: { matches: Scored[]; near: Scored[] } = $props();

  const steps = FACETS.filter((f) => !f.more);
  const done = $derived(ui.step >= steps.length);
  const f = $derived(steps[Math.min(ui.step, steps.length - 1)]);

  function answer(v: string) {
    ui.undo = null;
    ui.sel[f.key] = ui.sel[f.key].includes(v) && ui.sel[f.key].length === 1 ? [] : [v];
    // Jump to the shortlist once at most one type is left.
    const left = matches.length;
    ui.step = left <= 1 ? steps.length : ui.step + 1;
  }
  function refine() {
    ui.mode = "browse";
    ui.more = true;
  }
  const shortlist = $derived(matches.length ? matches : near);
</script>

<section class="card" aria-label="Guided questions">
  {#if !done}
    <div class="prog" aria-hidden="true">
      {#each steps as s, i (s.key)}
        <button type="button" class="dot" class:cur={i === ui.step} class:ans={ui.sel[s.key].length > 0} onclick={() => (ui.step = i)} tabindex="-1" aria-label={s.question}></button>
      {/each}
    </div>
    <p class="count">Question {ui.step + 1} of {steps.length}</p>
    <h2>{f.question}</h2>
    <div class="choices">
      {#each f.values as v (v)}
        {@const n = count(f.key, v)}
        {@const on = ui.sel[f.key].includes(v)}
        <button type="button" class="choice" class:on aria-pressed={on} disabled={n === 0 && !on} onclick={() => answer(v)}>
          {#if f.key === "form"}<Glyph form={v} size={22} />{/if}
          <span class="cv">{v}</span>
          <span class="n">{n}</span>
          {#if VALUE_HINTS[f.key]?.[v]}<span class="hint">{VALUE_HINTS[f.key]?.[v]}</span>{/if}
        </button>
      {/each}
    </div>
    <div class="foot">
      <button type="button" class="ghost" disabled={ui.step === 0} onclick={() => ui.step--}>Back</button>
      <button type="button" class="ghost" onclick={() => ui.step++}>{ui.sel[f.key].length ? "Next" : "Skip"}</button>
      <span class="sp"></span>
      <button type="button" class="solid" onclick={() => (ui.step = steps.length)}>See {matches.length} result{matches.length === 1 ? "" : "s"}</button>
    </div>
  {:else}
    <p class="count">{matches.length ? "Your shortlist" : "Nothing fits every answer; closest types"}</p>
    <h2>{matches.length === 1 ? "One type fits" : matches.length ? `${matches.length} types fit` : `${near.length} miss by one answer`}</h2>
    <ul class="short">
      {#each shortlist.slice(0, 12) as s (s.t.id)}
        <li>
          <button type="button" class:cur={ui.selected === s.t.id} onclick={() => select(s.t.id)}>
            <Glyph form={s.t.f.form[0]} size={26} />
            <span class="nm">{s.t.name}{#if s.t.status !== "Stable"}<span class="badge {statusClass(s.t.status)}">{s.t.status === "Beta" ? "beta" : "plugin"}</span>{/if}</span>
            <span class="us">{s.t.use}{#if s.level === 1} · differs on {facetLabel(s.m[0]).toLowerCase()}{/if}</span>
          </button>
        </li>
      {/each}
    </ul>
    {#if shortlist.length > 12}<p class="more">{shortlist.length - 12} more are lit in the grid.</p>{/if}
    <div class="foot">
      <button type="button" class="ghost" onclick={() => (ui.step = 0)}>Change answers</button>
      <span class="sp"></span>
      <button type="button" class="solid" onclick={refine}>Refine with 6 more questions</button>
    </div>
  {/if}
</section>

<style>
  .card {
    border: 1px solid var(--line);
    border-top: 3px solid var(--accent);
    border-radius: 6px;
    padding: 16px;
    background: var(--bg);
  }
  .prog {
    display: flex;
    gap: 6px;
    margin-bottom: 10px;
  }
  .dot {
    flex: 1;
    height: 6px;
    border: 0;
    padding: 0;
    border-radius: 3px;
    background: var(--line);
    cursor: pointer;
  }
  .dot.ans {
    background: var(--line-strong);
  }
  .dot.cur {
    background: var(--accent);
  }
  .count {
    margin: 0;
    font-size: 13px;
    color: var(--muted);
  }
  h2 {
    font-family: var(--face-display);
    font-weight: 600;
    font-size: 26px;
    line-height: 1.1;
    letter-spacing: -0.01em;
    margin: 2px 0 12px;
  }
  .choices {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 180px), 1fr));
    gap: 6px;
  }
  .choice {
    --glyph-fill: transparent;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 2px 8px;
    min-height: 52px;
    padding: 8px 10px;
    border: 1px solid var(--line);
    border-radius: 4px;
    background: var(--bg);
    color: var(--ink);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .choice:not(:has(svg)) .cv {
    grid-column: 1 / 3;
  }
  .choice:hover:not(:disabled) {
    border-color: var(--line-strong);
  }
  .choice.on {
    --glyph-fill: var(--accent);
    background: var(--sel-bg);
    color: var(--sel-ink);
    border-color: var(--accent);
  }
  .choice:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .cv {
    font-weight: 600;
    font-size: 15px;
  }
  .n {
    font-size: 13px;
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }
  .choice.on .n,
  .choice.on .hint {
    color: inherit;
    opacity: 0.8;
  }
  .hint {
    grid-column: 1 / -1;
    font-size: 13px;
    color: var(--muted);
    line-height: 1.35;
  }
  .foot {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    margin-top: 14px;
  }
  .sp {
    flex: 1;
  }
  .ghost,
  .solid {
    min-height: 42px;
    padding: 0 16px;
    border-radius: 4px;
    font: inherit;
    font-size: 15px;
    cursor: pointer;
  }
  .ghost {
    border: 1px solid var(--line);
    background: var(--bg);
    color: var(--ink);
  }
  .ghost:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .solid {
    border: 0;
    background: var(--accent);
    color: var(--accent-ink);
    font-weight: 600;
  }
  .short {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 4px;
  }
  .short button {
    --glyph-fill: var(--accent);
    width: 100%;
    display: grid;
    grid-template-columns: 26px minmax(0, 1fr);
    gap: 0 12px;
    align-items: center;
    padding: 10px 12px;
    border: 1px solid var(--line);
    border-radius: 4px;
    background: var(--bg);
    color: var(--ink);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .short button:hover {
    border-color: var(--line-strong);
  }
  .short button.cur {
    background: var(--sel-bg);
    color: var(--sel-ink);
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
    opacity: 0.8;
  }
  .more {
    margin: 8px 0 0;
    font-size: 13px;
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
