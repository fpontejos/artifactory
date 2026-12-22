<script lang="ts">
  import { commit } from "../store.svelte";

  let {
    id,
    label,
    value = $bindable(),
    min = 0,
    max = 1,
    step = 0.01,
    show,
    onchange = commit,
  }: {
    id: string;
    label: string;
    value: number;
    min?: number;
    max?: number;
    step?: number;
    show?: (v: number) => string;
    /** Runs when the thumb is released. Defaults to saving an undo step. */
    onchange?: () => void;
  } = $props();

  const text = $derived(show ? show(value) : max <= 1 && min >= -1 ? String(Math.round(value * 100)) : String(Math.round(value)));
  const fraction = $derived(Math.max(0, Math.min(1, (value - min) / (max - min || 1))));
</script>

<div class="range">
  <label class="ka-label" for={id}>{label}</label>
  <output class="type-numeral" for={id}>{text}</output>
  <input class="ka-slider" style="--f:{fraction}" {id} type="range" {min} {max} {step} bind:value {onchange} />
</div>
