<script lang="ts">
  import { MOODS, listerLine } from "../logic";
  import type { Book } from "../types";
  import { S } from "../store.svelte";

  /* The mood-coloured card face. In a sheet it carries the handle and a Done action. */
  let { book, supporters, readers = 0, onDone }: { book: Book; supporters: number; readers?: number; onDone?: () => void } =
    $props();

  let menu = $state(false);
  const mood = $derived(MOODS[book.mood]);
  const read = $derived(!!S.myPrefs?.read[book.id]);
  const hasMenu = $derived(!!S.meName || !!book.goodreadsUrl);
</script>

<div
  class="relative box-border flex flex-col gap-2.5 text-white"
  style="background:{mood.hue};{onDone ? 'min-height:270px;padding:8px 20px 24px' : 'min-height:250px;padding:10px 12px 24px 20px'}"
>
  {#if onDone}
    <button type="button" class="-my-2.5 flex h-6 items-center justify-center self-center border-0 bg-transparent px-10" aria-label="Close" onclick={onDone}>
      <span class="h-1 w-9 rounded-full bg-white/60"></span>
    </button>
  {/if}
  <div class="flex min-h-11 items-center justify-between gap-2">
    <span class="text-[14px] font-bold">{mood.label}</span>
    <span class="flex items-center gap-2">
      {#if hasMenu}
        <button
          type="button"
          class="flex size-11 items-center justify-center rounded-full border-0 bg-transparent text-white"
          aria-label="More for {book.title}"
          aria-expanded={menu}
          onclick={() => (menu = !menu)}
        >
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg>
        </button>
      {/if}
      {#if onDone}
        <button type="button" class="text-action text-white" onclick={onDone}>Done</button>
      {/if}
    </span>
  </div>
  {#if menu}
    <div class="absolute right-3 z-10 flex w-60 flex-col rounded-2xl bg-white px-4 text-ink shadow-lg" style="top:{onDone ? 68 : 58}px">
      {#if S.meName}
        <button
          type="button"
          class="t-row flex min-h-14 items-center justify-between border-0 bg-transparent p-0 text-left disabled:opacity-50"
          aria-pressed={read}
          disabled={!S.canAct}
          onclick={() => S.setRead(book.id, !read)}
        >
          I've read it
          <span
            aria-hidden="true"
            class="flex size-6 items-center justify-center rounded-full border"
            style={read ? "background:var(--selected);border-color:var(--selected);color:var(--card)" : "background:var(--card);border-color:var(--line)"}
          >
            {#if read}
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10" /></svg>
            {/if}
          </span>
        </button>
      {/if}
      {#if book.goodreadsUrl}
        <a
          href={book.goodreadsUrl}
          target="_blank"
          rel="noopener noreferrer"
          class="t-row flex min-h-14 items-center justify-between no-underline"
          style={S.meName ? "border-top:1px solid var(--line)" : ""}
        >
          View on Goodreads
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M9 7h8v8" /></svg>
        </a>
      {/if}
    </div>
  {/if}
  <h2 class="display m-0 mt-auto leading-[1.05]" style="font-size:{book.title.length > 22 ? 30 : 40}px">{book.title}</h2>
  <div class="text-[18px] font-medium">{book.author}</div>
</div>
<div class="flex flex-col gap-3 p-5 text-muted" style="background:{mood.tint}">
  {#if book.note}
    <p class="m-0 text-[16px] leading-[1.4] font-medium">
      “{book.note}”
      <span class="mt-0.5 block text-[12px] font-normal">{listerLine(book)}</span>
    </p>
  {/if}
  <p class="m-0 text-[14px]">
    <strong>{supporters} of {S.members.length}</strong> would read it now{readers ? ` · ${readers} ${readers === 1 ? "has" : "have"} read it` : ""}
  </p>
</div>
