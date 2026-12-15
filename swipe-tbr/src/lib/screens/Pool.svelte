<script lang="ts">
  import Avatar from "../ui/Avatar.svelte";
  import BookRow from "../ui/BookRow.svelte";
  import SyncButton from "../ui/SyncButton.svelte";
  import { day } from "../logic";
  import { S } from "../store.svelte";

  let all = $state(false);
  let picked = $state(false);
  const total = $derived(S.members.length);
  const rows = $derived(all ? S.ranking : S.ranking.slice(0, 10));
</script>

{#if picked}
  <header class="flex items-center gap-3">
    <button type="button" class="icon-btn" aria-label="Back to the pool" onclick={() => (picked = false)}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 6-6 6 6 6" /></svg>
    </button>
    <h1 class="t-page">Picked so far</h1>
  </header>
  <div class="rows-end flex flex-col">
    {#each S.picked as b (b.id)}
      <BookRow book={b}>
        {#snippet trailing()}<span class="t-sub flex-none">{day(b.pickedAt)}</span>{/snippet}
      </BookRow>
    {:else}
      <p class="row t-sub">Nothing has been picked yet.</p>
    {/each}
  </div>
{:else}
  <header class="flex items-center justify-between gap-3">
    <div class="flex min-w-0 flex-col gap-0.5">
      <h1 class="t-page">Pool</h1>
      <p class="t-sub">Ranked by how many of {total} would read it now</p>
    </div>
    <Avatar />
  </header>
  <div class="flex flex-col">
    {#each rows as r, i (r.book.id)}
      <BookRow book={r.book} rank={i + 1}>
        {#snippet trailing()}<span class="count">{r.supporters} <span>of {total}</span></span>{/snippet}
      </BookRow>
    {:else}
      <p class="row t-sub">The pool is empty. A sync fills it from the members' tabs of the sheet.</p>
      <div class="py-2"><SyncButton primary /></div>
    {/each}
    <div class="row setting justify-between">
      {#if S.ranking.length > 10}
        <button type="button" class="text-action" onclick={() => (all = !all)}>
          {all ? "Show the top 10" : `Show all ${S.ranking.length} books`}
        </button>
      {:else}<span></span>{/if}
      <button type="button" class="text-action" onclick={() => (picked = true)}>Picked so far ({S.picked.length})</button>
    </div>
  </div>
{/if}
