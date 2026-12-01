<script lang="ts">
  import type { DiagramType } from "./types";
  import Glyph from "./Glyph.svelte";
  import Badge from "./Badge.svelte";
  import { select } from "./state.svelte";

  let { t, note, dense = false, lit = false, current = false }: { t: DiagramType; note?: string; dense?: boolean; lit?: boolean; current?: boolean } = $props();
</script>

<button type="button" class:dense class:lit class:current onclick={() => select(t.id)}>
  <Glyph form={t.f.form[0]} size={dense ? 22 : 26} />
  <span class="nm">{t.name}<Badge status={t.status} size="sm" /></span>
  <span class="us">{t.use}{note ?? ""}</span>
</button>

<style>
  button {
    --glyph-fill: var(--panel);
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
  button.dense {
    grid-template-columns: 22px minmax(0, 1fr);
    gap: 0 10px;
    padding: 8px 10px;
  }
  button.lit {
    --glyph-fill: var(--accent);
  }
  button.dense.lit {
    border-color: var(--line-strong);
  }
  button:hover {
    border-color: var(--line-strong);
  }
  button.current {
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
  .dense .us {
    color: var(--muted);
    opacity: 1;
  }
</style>
