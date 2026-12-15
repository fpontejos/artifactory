<script lang="ts">
  import { S } from "../store.svelte";

  let { primary = false }: { primary?: boolean } = $props();
</script>

{#if !S.readOnly && !S.sample}
  <button type="button" class={primary ? "btn w-full" : "text-action"} disabled={S.syncing} onclick={() => S.requestSync()}>
    {S.syncing ? "Syncing…" : "Request sync"}
  </button>
{/if}
