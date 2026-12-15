<script lang="ts">
  import Avatar from "../ui/Avatar.svelte";
  import BookRow from "../ui/BookRow.svelte";
  import StanceToggle from "../ui/StanceToggle.svelte";
  import SyncButton from "../ui/SyncButton.svelte";
  import Join from "./Join.svelte";
  import { GENRES, MOODS, MOOD_KEYS } from "../logic";
  import type { Book } from "../types";
  import { S } from "../store.svelte";
  import { go } from "../route.svelte";

  type Filter = "listed" | "yes" | "notNow" | "read";

  let picked = $state<Filter | null>(null);
  let all = $state(false);
  let genres = $state(false);
  let panel = $state<HTMLElement | null>(null);

  const me = $derived(S.meName ?? "");

  /* Genre: the genres with a stance show here as preference rows; the sheet holds the full list. */
  const setGenres = $derived(GENRES.filter((g) => S.stance(g)));

  /* My answers: one list, four ways to look at it. */
  const byTitle = (a: Book, b: Book) => a.title.localeCompare(b.title);
  const live = $derived(Object.values(S.books).filter((b) => b.status !== "removed").sort(byTitle));
  const groups = $derived<Record<Filter, Book[]>>({
    listed: live.filter((b) => b.listers.includes(me)),
    yes: live.filter((b) => S.myPrefs?.marks[b.id] === "yes"),
    notNow: live.filter((b) => S.myPrefs?.marks[b.id] === "notNow"),
    read: live.filter((b) => S.myPrefs?.read[b.id]),
  });
  const FILTERS: [Filter, string][] = [["listed", "Listed"], ["yes", "Yes"], ["notNow", "Not now"], ["read", "Read"]];
  const filter = $derived<Filter>(picked ?? (FILTERS.find(([id]) => groups[id].length)?.[0] ?? "listed"));
  const shown = $derived(all ? groups[filter] : groups[filter].slice(0, 5));
  const count = $derived(new Map(S.ranking.map((r) => [r.book.id, r.supporters])));
  const EMPTY: Record<Filter, string> = {
    listed: "No books are listed under your name. Add rows to your tab of the sheet, then request a sync.",
    yes: "No yes answers yet. Answer books in the Queue, or open one in the Pool.",
    notNow: "Nothing marked not now.",
    read: "Nothing flagged as read. Use the menu on a book card.",
  };

  $effect(() => {
    if (genres && panel) panel.focus();
  });
</script>

<svelte:window onkeydown={(e) => e.key === "Escape" && (genres = false)} />

{#snippet genreRow(g: string)}
  <div class="row">
    <span class="t-row min-w-0 flex-1">{g}</span>
    <StanceToggle name={g} label={g} />
  </div>
{/snippet}

{#if !me}
  <Join />
{:else}
  <header class="flex items-center justify-between gap-3">
    <div class="flex min-w-0 flex-col gap-0.5">
      <h1 class="t-page">Mine</h1>
      <p class="t-sub truncate">{me} · preferences and answers</p>
    </div>
    <Avatar />
  </header>

  <section class="flex flex-col gap-2">
    <div class="flex flex-wrap items-baseline gap-x-2">
      <h2 class="t-section">Vibe</h2>
      <span class="t-sub">How it should feel right now</span>
    </div>
    <div class="rows-end flex flex-col">
      {#each MOOD_KEYS as id (id)}
        <div class="row">
          <span aria-hidden="true" class="dot lg" style="background:{MOODS[id].hue}"></span>
          <span class="flex min-w-0 flex-1 flex-col gap-0.5">
            <span class="t-row">{MOODS[id].name}</span>
            <span class="t-sub">{MOODS[id].feel}</span>
          </span>
          <StanceToggle name={id} label={MOODS[id].label} />
        </div>
      {/each}
    </div>
  </section>

  <section class="flex flex-col gap-2">
    <div class="flex flex-wrap items-baseline gap-x-2">
      <h2 class="t-section">Genre</h2>
      <span class="t-sub">What kind of book</span>
    </div>
    <div class="rows-end flex flex-col">
      {#each setGenres as g (g)}{@render genreRow(g)}{/each}
      <div class="row setting">
        <button type="button" class="text-action" onclick={() => (genres = true)}>Show all {GENRES.length} genres</button>
      </div>
    </div>
  </section>

  <section class="flex flex-col gap-2">
    <div class="flex min-h-11 items-center justify-between gap-2">
      <h2 class="t-section">My answers</h2>
      {#if groups[filter].length > 5}
        <button type="button" class="text-action" onclick={() => (all = !all)}>
          {all ? "Show fewer" : `Show all ${groups[filter].length}`}
        </button>
      {/if}
    </div>
    <span role="group" aria-label="Filter my answers" class="seg even">
      {#each FILTERS as [id, text] (id)}
        <button type="button" aria-pressed={filter === id} onclick={() => { picked = id; all = false; }}>
          {text} {groups[id].length}
        </button>
      {/each}
    </span>
    {#if S.queue.length}
      <button type="button" class="btn primary mt-1" onclick={() => go("queue")}>
        Continue the queue · {S.queue.length} left
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6" /></svg>
      </button>
    {/if}

    <div class="rows-end mt-1 flex flex-col">
      {#each shown as b (b.id)}
        <BookRow book={b}>
          {#snippet trailing()}
            {#if b.status === "picked"}
              <span class="badge">Picked</span>
            {:else}
              <span class="count">{count.get(b.id) ?? 0} <span>of {S.members.length}</span></span>
            {/if}
          {/snippet}
        </BookRow>
      {:else}
        <p class="row t-sub py-3 leading-[1.45]">{EMPTY[filter]}</p>
      {/each}
      <div class="row setting justify-between gap-3">
        <span class="t-cap">Changed your tab of the sheet? A sync brings the pool up to date.</span>
        <span class="flex-none"><SyncButton /></span>
      </div>
    </div>
  </section>
{/if}

{#if genres}
  <div class="fixed inset-0 z-20 flex flex-col justify-end">
    <button type="button" class="absolute inset-0 border-0 bg-[#0f172b]/60" aria-label="Close" onclick={() => (genres = false)}></button>
    <div
      bind:this={panel}
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      aria-label="Genre"
      class="relative mx-auto flex max-h-[88%] w-full max-w-[440px] flex-col rounded-t-3xl bg-white outline-none"
    >
      <div class="flex flex-col px-5 pt-2 pb-1">
        <span aria-hidden="true" class="sheet-handle"></span>
        <div class="flex items-center justify-between gap-3">
          <h2 class="t-sheet">Genre</h2>
          <button type="button" class="text-action" onclick={() => (genres = false)}>Done</button>
        </div>
      </div>
      <div class="flex flex-col overflow-y-auto px-5 pb-[max(20px,env(safe-area-inset-bottom,0px))]">
        {#each GENRES as g (g)}{@render genreRow(g)}{/each}
      </div>
    </div>
  </div>
{/if}
