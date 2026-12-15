<script lang="ts">
  import type { Stance } from "../types";
  import { S } from "../store.svelte";

  /* Kit choice control, 44: the Selected colour marks the chosen segment for vibes and genres alike. */
  let { name, label }: { name: string; label: string } = $props();
  const value = $derived(S.stance(name));
  const set = (s: Stance) => S.setStance(name, value === s ? null : s);
</script>

<span role="group" aria-label={label} class="seg flex-none">
  <button type="button" aria-pressed={value === "upFor"} disabled={!S.canAct} onclick={() => set("upFor")}>Up for</button>
  <button type="button" aria-pressed={value === "notNow"} disabled={!S.canAct} onclick={() => set("notNow")}>Not now</button>
</span>
