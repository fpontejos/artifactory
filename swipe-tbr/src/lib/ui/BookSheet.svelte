<script lang="ts">
  import BookFace from "./BookFace.svelte";
  import { S } from "../store.svelte";
  import { ui } from "../route.svelte";

  const row = $derived(
    ui.sheet
      ? (S.ranking.find((r) => r.book.id === ui.sheet) ??
        (S.books[ui.sheet] ? { book: S.books[ui.sheet], supporters: 0, readers: 0 } : null))
      : null,
  );
  const book = $derived(row?.book ?? null);
  const mark = $derived(book ? (S.myPrefs?.marks[book.id] ?? null) : null);
  const mine = $derived(book ? S.mySupport(book) : null);

  let confirm = $state(false);
  let panel = $state<HTMLElement | null>(null);

  $effect(() => {
    if (book && panel) panel.focus();
  });
  $effect(() => {
    void ui.sheet;
    confirm = false;
  });

  const close = () => (ui.sheet = null);

  function pick() {
    if (!book) return;
    if (confirm) {
      S.pick(book.id);
      close();
    } else {
      confirm = true;
      setTimeout(() => (confirm = false), 4000);
    }
  }
</script>

<svelte:window onkeydown={(e) => e.key === "Escape" && ui.sheet && close()} />

{#if book && row}
  <div class="fixed inset-0 z-20 flex flex-col justify-end">
    <button type="button" class="absolute inset-0 border-0 bg-[#0f172b]/60" aria-label="Close" onclick={close}></button>
    <div
      bind:this={panel}
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      aria-label="{book.title} by {book.author}"
      class="relative mx-auto flex max-h-[94%] w-full max-w-[440px] flex-col overflow-y-auto rounded-t-3xl bg-white outline-none"
    >
      {#key book.id}
        <BookFace {book} supporters={row.supporters} readers={row.readers} onDone={close} />
      {/key}
      <div class="flex flex-col items-stretch gap-2 px-5 pt-4 pb-[max(20px,env(safe-area-inset-bottom,0px))]">
        {#if book.status === "picked"}
          <p class="t-sub py-1 text-center leading-[1.4]">Picked for the club. It is no longer in the pool.</p>
          {#if S.isOwner}
            <button type="button" class="btn" onclick={() => { S.unpick(book.id); close(); }}>Return to pool</button>
          {/if}
        {:else}
          {#if S.meName}
            <span class="seg lg" role="group" aria-label="Would you read this?">
              <button type="button" aria-pressed={mark === "notNow"} disabled={!S.canAct} onclick={() => S.mark(book.id, mark === "notNow" ? null : "notNow")}>Not now</button>
              <button type="button" aria-pressed={mark === "yes"} disabled={!S.canAct} onclick={() => S.mark(book.id, mark === "yes" ? null : "yes")}>Yes</button>
            </span>
            {#if mine && mine.value !== null}
              <p class="t-sub py-1 text-center leading-[1.4]">{mine.text}{mark ? " Tap it again to clear." : ""}</p>
            {/if}
          {:else}
            <p class="t-sub py-1 text-center leading-[1.4]">Answering needs your own member link. Ask the organiser for it.</p>
          {/if}
          {#if S.isOwner}
            <button type="button" class="btn" class:primary={confirm} onclick={pick}>
              {confirm ? "Tap again to pick" : "Pick for the club"}
            </button>
          {/if}
        {/if}
      </div>
    </div>
  </div>
{/if}
