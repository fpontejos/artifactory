<script lang="ts">
  let { step = 1 }: { step?: number } = $props();
  let count = $state(0);
  let doubled = $derived(count * 2);
</script>

<button
  type="button"
  class="rounded-md bg-accent px-3 py-2 text-accent-ink"
  onclick={() => (count += step)}
>
  Count {count} (doubled {doubled})
</button>
