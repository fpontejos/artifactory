<script lang="ts">
  import { S } from "../store.svelte";
  import { go } from "../route.svelte";
</script>

{#if S.isOwner}
  <button type="button" class="icon-btn" aria-label="Organiser tools" onclick={() => go("organiser")}>
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></svg>
  </button>
{/if}
