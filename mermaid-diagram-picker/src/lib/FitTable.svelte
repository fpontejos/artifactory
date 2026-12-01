<script lang="ts">
  import { FACETS, valuesOf } from "./types";
  import { ui, type Scored } from "./state.svelte";

  let { s }: { s: Scored } = $props();

  const t = $derived(s.t);
  const answered = $derived(FACETS.filter((f) => ui.sel[f.key].length));
</script>

{#if answered.length}
  <h3>{s.level === 0 ? "Fits every answer" : `Differs on ${s.m.length} answer${s.m.length > 1 ? "s" : ""}`}</h3>
  <div class="scroll">
    <table class="fit data-table">
      <thead><tr><th>Question</th><th>You chose</th><th>{t.name}</th></tr></thead>
      <tbody>
        {#each answered as f (f.key)}
          {@const ok = !s.m.includes(f.key)}
          <tr class:bad={!ok}>
            <td>{f.label}</td>
            <td>{ui.sel[f.key].join(", ")}</td>
            <td><span class="mark" aria-label={ok ? "matches" : "differs"}>{ok ? "✓" : "✕"}</span> {valuesOf(t, f.key).join(", ")}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}

<style>
  h3 {
    font-size: 15px;
    font-weight: 600;
    margin: 0 0 8px;
  }
  .scroll {
    overflow-x: auto;
  }
  .fit .mark {
    font-weight: 600;
    color: var(--ink);
  }
  .fit tr.bad .mark {
    color: var(--accent);
  }
  .fit tr.bad td:last-child {
    font-weight: 600;
  }
</style>
