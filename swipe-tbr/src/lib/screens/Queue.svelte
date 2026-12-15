<script lang="ts">
  import Avatar from "../ui/Avatar.svelte";
  import BookFace from "../ui/BookFace.svelte";
  import Join from "./Join.svelte";
  import { plural, suggest } from "../logic";
  import type { Mark } from "../types";
  import { S } from "../store.svelte";

  type Kind = Mark | "skip" | "suggest";

  let skipped = $state<string[]>([]);
  let dx = $state(0);
  let dy = $state(0);
  let said = $state("");
  let prev = $state<{ id: string; kind: Mark | "skip" } | null>(null);
  let drag: { x: number; y: number } | null = null;

  const left = $derived(S.queue.filter((r) => !skipped.includes(r.book.id)));
  const row = $derived(left[0] ?? null);
  const book = $derived(row?.book ?? null);
  const sug = $derived(book ? suggest(book, S.myPrefs, Object.values(S.books)) : null);
  const WORD: Record<Mark | "skip", string> = { yes: "Yes", notNow: "Not now", skip: "Skip" };

  const hint = $derived(
    "Swipe right for yes, left for not now, down to skip" + (sug ? ", up to apply the suggestion." : "."),
  );

  /* Horizontal: answer. Down: skip. Up: apply the suggestion, if there is one. */
  const intent = $derived.by<Kind | null>(() => {
    if (Math.abs(dx) >= Math.abs(dy)) return dx > 60 ? "yes" : dx < -60 ? "notNow" : null;
    if (dy > 60) return "skip";
    return dy < -60 && sug ? "suggest" : null;
  });
  const intentText = $derived(
    !intent ? "" : intent === "suggest" ? `${WORD[sug!.mark]} · suggested` : WORD[intent],
  );
  /* Pulling up curves the card toward the suggested side. */
  const transform = $derived.by(() => {
    const ty = sug ? dy : Math.max(0, dy);
    const lift = sug ? Math.max(0, -dy) : 0;
    const curve = (sug?.mark === "yes" ? 1 : -1) * Math.min(140, (lift * lift) / 150);
    const tx = dx + curve;
    return `translate(${tx}px, ${ty}px) rotate(${tx / 30}deg)`;
  });

  function act(kind: Kind) {
    if (!book) return;
    const { id, title } = book;
    const viaSug = kind === "suggest";
    const k: Mark | "skip" = kind === "suggest" ? sug!.mark : kind;
    if (k === "skip") skipped.push(id);
    else if (!S.mark(id, k)) return;
    prev = { id, kind: k };
    said = `${title}: ${k === "skip" ? "Skipped" : WORD[k]}${viaSug ? " (suggestion applied)" : ""}`;
  }
  function back() {
    if (!prev) return;
    if (prev.kind === "skip") skipped = skipped.filter((id) => id !== prev!.id);
    else S.mark(prev.id, null);
    prev = null;
    said = "";
  }

  function down(e: PointerEvent) {
    if ((e.target as HTMLElement).closest("a,button")) return;
    drag = { x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (!drag) return;
    dx = e.clientX - drag.x;
    dy = e.clientY - drag.y;
  }
  function up() {
    if (!drag) return;
    drag = null;
    const k = S.canAct || intent === "skip" ? intent : null;
    dx = 0;
    dy = 0;
    if (k) act(k);
  }
</script>

{#if !S.meName}
  <Join />
{:else}
  <header class="flex items-center justify-between gap-3">
    <div class="flex min-w-0 flex-col gap-0.5">
      <h1 class="t-page">Queue</h1>
      <p class="t-sub">Would you read this? · <span class="tabular-nums">{S.queue.length}</span> left</p>
    </div>
    <Avatar />
  </header>

  {#if book && row}
    {#key book.id}
      <div
        class="swipe relative flex flex-col overflow-hidden rounded-3xl"
        style="transform:{transform}"
        role="group"
        aria-label="{book.title} by {book.author}. {hint.slice(0, -1)}, or use the buttons."
        onpointerdown={down}
        onpointermove={move}
        onpointerup={up}
        onpointercancel={up}
      >
        <BookFace {book} supporters={row.supporters} readers={row.readers} />
        {#if intent}
          <div class="display absolute top-4 left-1/2 -translate-x-1/2 rounded-full bg-white px-4 py-1.5 text-[18px] whitespace-nowrap text-ink shadow-md">
            {intentText}
          </div>
        {/if}
      </div>
    {/key}
    <div class="flex flex-col items-center gap-1">
      {#if sug}
        <p class="m-0 flex min-h-11 flex-col items-center justify-center text-center text-[14px] leading-[1.4]">
          <span class="font-bold">We think you'd say {sug.mark === "yes" ? "yes" : "not now"}</span>
          <span class="text-muted">{sug.why}</span>
        </p>
      {/if}
      <span class="seg lg w-full" role="group" aria-label="Would you read this?">
        <button type="button" class:suggested={sug?.mark === "notNow"} disabled={!S.canAct} onclick={() => act("notNow")}>Not now</button>
        <button type="button" class="skip" onclick={() => act("skip")}>Skip</button>
        <button type="button" class:suggested={sug?.mark === "yes"} disabled={!S.canAct} onclick={() => act("yes")}>Yes</button>
      </span>
      <div class="flex min-h-11 flex-col items-center justify-center">
        {#if prev}<button type="button" class="text-action" onclick={back}>Go back</button>{/if}
        <p role="status" class="t-sub text-center leading-[1.4]">{said || hint}</p>
      </div>
    </div>
  {:else}
    <div class="flex min-h-[380px] flex-col justify-center gap-2 rounded-3xl bg-card px-7 text-center">
      <div class="t-page">Nothing left to weigh in on.</div>
      <div class="t-sub leading-[1.4]">
        {skipped.length ? `You skipped ${plural(skipped.length, "book")}; they come back next time. ` : ""}Change any answer under Mine.
      </div>
    </div>
    {#if prev}
      <div class="flex flex-col items-center">
        <button type="button" class="text-action" onclick={back}>Go back</button>
        <p role="status" class="t-sub text-center leading-[1.4]">{said}</p>
      </div>
    {/if}
  {/if}
{/if}

<style>
  .swipe {
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    cursor: grab;
  }
</style>
