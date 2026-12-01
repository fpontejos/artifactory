<script lang="ts">
  import type { DiagramType } from "./types";
  import Glyph from "./Glyph.svelte";
  import Badge from "./Badge.svelte";
  import { select } from "./state.svelte";

  let { t, note, current = false }: { t: DiagramType; note?: string; current?: boolean } = $props();
</script>

<button type="button" class:current onclick={() => select(t.id)}>
  <Glyph form={t.f.form[0]} size={26} />
  <span class="nm">{t.name}<Badge status={t.status} size="sm" /></span>
  <span class="us">{t.use}{note ?? ""}</span>
</button>

<style>
  button {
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
</style>
