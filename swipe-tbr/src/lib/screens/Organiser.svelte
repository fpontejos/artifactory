<script lang="ts">
  import SyncButton from "../ui/SyncButton.svelte";
  import { ago, day, MOODS } from "../logic";
  import { S } from "../store.svelte";
  import { go, ui } from "../route.svelte";

  let confirm = $state<string | null>(null);
  let replacing = $state<string | null>(null);
  $effect(() => {
    if (S.isOwner && !S.sample && !S.links) void S.loadLinks();
  });

  function replace(name: string) {
    if (replacing === name) {
      replacing = null;
      void S.replaceLink(name);
    } else {
      replacing = name;
      setTimeout(() => replacing === name && (replacing = null), 4000);
    }
  }

  function pick(id: string) {
    if (confirm === id) {
      confirm = null;
      S.pick(id);
    } else {
      confirm = id;
      setTimeout(() => confirm === id && (confirm = null), 4000);
    }
  }

  const when = (iso: string) => {
    const d = new Date(iso);
    return isNaN(d.getTime()) ? "never" : d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  };
</script>

<header class="flex items-center gap-3">
  <button type="button" class="icon-btn" aria-label="Back" onclick={() => go("mine")}>
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 6-6 6 6 6" /></svg>
  </button>
  <h1 class="t-page">Organiser</h1>
</header>

<section class="flex flex-col gap-2">
  <div class="flex flex-wrap items-baseline gap-x-2">
    <h2 class="t-section">Pick the next book</h2>
    <span class="t-sub">Top of the ranking</span>
  </div>
  <div class="flex flex-col">
    {#each S.ranking.slice(0, 5) as r (r.book.id)}
      <div class="row">
        <button type="button" class="flex min-h-11 min-w-0 flex-1 flex-col justify-center gap-0.5 border-0 bg-transparent p-0 text-left" onclick={() => (ui.sheet = r.book.id)}>
          <span class="t-row w-full truncate">{r.book.title}</span>
          <span class="t-sub flex w-full items-center gap-1.5">
            <span aria-hidden="true" class="dot" style="background:{MOODS[r.book.mood].hue}"></span>
            <span class="truncate">{r.book.author}</span>
          </span>
        </button>
        <span class="count">{r.supporters} <span>of {S.members.length}</span></span>
        <button type="button" class="btn compact flex-none" class:primary={confirm === r.book.id} onclick={() => pick(r.book.id)}>
          {confirm === r.book.id ? "Tap again" : "Pick"}
        </button>
      </div>
    {:else}
      <p class="row t-sub">The pool is empty.</p>
    {/each}
  </div>
</section>

<div class="rows-end flex flex-col">
  <details>
    <summary class="row setting"><b>Members</b><span>{S.members.length}</span><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6" /></svg></summary>
    <div class="flex flex-col pb-2">
      {#each S.members as name (name)}
        {@const changed = ago(S.by[name]?.updatedAt ?? "")}
        {@const t = S.links?.members[name]}
        <div class="flex min-h-14 flex-wrap items-center gap-x-3 py-1">
          <div class="flex min-w-0 flex-1 flex-col gap-0.5">
            <span class="t-row">{name}</span>
            <span class="t-cap">{changed ? `changed ${changed}` : "nothing set yet"}</span>
          </div>
          {#if t}
            <button type="button" class="text-action flex-none" onclick={() => S.copy(S.linkFor(t), `${name}'s link`)}>Copy link</button>
            <button type="button" class="text-action flex-none" onclick={() => replace(name)}>{replacing === name ? "Tap again" : "Replace"}</button>
          {/if}
          <button type="button" class="text-action flex-none" onclick={() => { S.actAs = name; go("queue"); }}>Act as</button>
        </div>
      {/each}
      <p class="t-cap pt-1 pb-2">
        Send each member their own link; whoever opens it answers as that member. “Replace” gives a member a new link and
        turns the old one off. “Act as” lets you enter answers for a member on this device.
      </p>
    </div>
  </details>

  <details>
    <summary class="row setting"><b>Picked so far</b><span>{S.picked.length}</span><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6" /></svg></summary>
    <div class="flex flex-col pb-2">
      {#each S.picked as b (b.id)}
        <div class="flex min-h-14 items-center gap-3">
          <div class="flex min-w-0 flex-1 flex-col gap-0.5">
            <span class="t-row truncate">{b.title}</span>
            <span class="t-cap">{day(b.pickedAt)}</span>
          </div>
          <button type="button" class="text-action flex-none" onclick={() => S.unpick(b.id)}>Return to pool</button>
        </div>
      {:else}
        <p class="t-sub pb-3">Nothing has been picked yet.</p>
      {/each}
    </div>
  </details>

  <details>
    <summary class="row setting"><b>Pool and sync</b><span>{S.pool.length} books</span><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6" /></svg></summary>
    <div class="flex flex-col gap-3 pb-4">
      <div class="flex items-center justify-between gap-3">
        <div class="flex flex-col gap-0.5">
          <span id="cap-label" class="t-row">Rows from each tab</span>
          <span class="t-cap">Applies at the next sync</span>
        </div>
        <div class="flex flex-none items-center gap-1.5" role="group" aria-labelledby="cap-label">
          <button type="button" class="size-11 rounded-full border border-line bg-card text-[16px] font-bold" aria-label="Fewer rows" onclick={() => S.setPoolCap((S.club?.poolCap ?? 30) - 5)}>−</button>
          <output class="w-9 text-center text-[16px] font-bold tabular-nums">{S.club?.poolCap}</output>
          <button type="button" class="size-11 rounded-full border border-line bg-card text-[16px] font-bold" aria-label="More rows" onclick={() => S.setPoolCap((S.club?.poolCap ?? 30) + 5)}>+</button>
        </div>
      </div>
      <dl class="m-0 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-[14px]">
        <dt class="text-muted">Last sync</dt>
        <dd class="m-0 text-right font-semibold">{when(S.club?.lastSync ?? "")}</dd>
        {#if S.club?.syncReport}
          <dt class="text-muted">Added at last sync</dt>
          <dd class="m-0 text-right font-semibold tabular-nums">{S.club.syncReport.added}</dd>
          <dt class="text-muted">Duplicate rows merged</dt>
          <dd class="m-0 text-right font-semibold tabular-nums">{S.club.syncReport.merged}</dd>
          <dt class="text-muted">Uncertain moods</dt>
          <dd class="m-0 text-right font-semibold tabular-nums">{S.club.syncReport.uncertainMoods}</dd>
        {/if}
      </dl>
      <p class="t-cap">
        A sync reads every member's tab and updates the pool. Answers and read flags are kept. Members can request one too.
        Correct a mood or genre in the sheet's _pool tab and later syncs keep it.
      </p>
      <SyncButton primary />
    </div>
  </details>

  {#if !S.sample}
    <details>
      <summary class="row setting"><b>Club link</b><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6" /></svg></summary>
      <div class="flex flex-col gap-3 pb-4">
        <p class="t-cap">
          The club link shows the pool and the ranking to anyone who has it, and saves nothing. Member links are under
          Members. Keep the organiser link you are using now to yourself.
        </p>
        {#if S.links}
          {@const club = S.links.club}
          <button type="button" class="btn w-full" onclick={() => S.copy(S.linkFor(club), "Club link")}>Copy the club link</button>
        {/if}
      </div>
    </details>
  {/if}
</div>

<style>
  summary {
    cursor: pointer;
    list-style: none;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  summary b {
    flex: 1;
    font-size: 16px;
    font-weight: 600;
  }
  summary span {
    font-size: 14px;
    color: var(--muted);
  }
  summary svg {
    flex: none;
    color: var(--muted);
  }
  details[open] > summary svg {
    transform: rotate(180deg);
  }
</style>
