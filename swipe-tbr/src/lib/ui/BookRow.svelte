<script lang="ts">
  import type { Snippet } from "svelte";
  import { MOODS } from "../logic";
  import type { Book } from "../types";
  import { ui } from "../route.svelte";

  /* Kit book row, 64: title, author with a mood dot, and one trailing slot (a count or a status).
     The Pool passes a rank, whose badge carries the mood instead of the dot. */
  let { book, rank, trailing }: { book: Book; rank?: number; trailing: Snippet } = $props();
  const mood = $derived(MOODS[book.mood]);
</script>

<button type="button" class="row" onclick={() => (ui.sheet = book.id)}>
  {#if rank}
    <span
      class="box-border flex h-6 min-w-7 flex-none items-center justify-center rounded-full border px-2 text-[14px] font-semibold tabular-nums"
      style="border-color:{mood.edge};background:{mood.tint};color:{mood.deep}"
    >
      {rank}<span class="sr-only">, {mood.label}</span>
    </span>
  {/if}
  <span class="flex min-w-0 flex-1 flex-col gap-0.5">
    <span class="t-row truncate">{book.title}</span>
    <span class="t-sub flex items-center gap-1.5">
      {#if !rank}<span aria-hidden="true" class="dot" style="background:{mood.hue}"></span>{/if}
      <span class="truncate">{book.author}</span>
    </span>
  </span>
  {@render trailing()}
</button>
