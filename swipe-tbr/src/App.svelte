<script lang="ts">
  import BookOpenCheck from "@lucide/svelte/icons/book-open-check";
  import LibraryBig from "@lucide/svelte/icons/library-big";
  import Star from "@lucide/svelte/icons/star";
  import X from "@lucide/svelte/icons/x";
  import BookSheet from "./lib/ui/BookSheet.svelte";
  import SyncButton from "./lib/ui/SyncButton.svelte";
  import Mine from "./lib/screens/Mine.svelte";
  import Organiser from "./lib/screens/Organiser.svelte";
  import Pool from "./lib/screens/Pool.svelte";
  import Queue from "./lib/screens/Queue.svelte";
  import { go, ui, type View } from "./lib/route.svelte";
  import { S } from "./lib/store.svelte";

  S.start();

  const open = $derived(S.sample || (S.status === "ready" && !!S.club));
  const view = $derived<View>(ui.view === "organiser" && !S.isOwner ? "mine" : ui.view);
  const TABS: { id: View; text: string; icon: typeof Star }[] = [
    { id: "mine", text: "Mine", icon: Star },
    { id: "queue", text: "Queue", icon: BookOpenCheck },
    { id: "pool", text: "Pool", icon: LibraryBig },
  ];
</script>

<div class="mx-auto flex w-full max-w-[400px] flex-1 flex-col">
  {#if S.sample}
    <div class="flex items-center justify-between gap-2 pt-2">
      <span class="badge">Sample club · nothing is saved</span>
      <button type="button" class="text-action" onclick={() => S.exitSample()}>Exit</button>
    </div>
  {:else if S.actAs}
    <div class="flex items-center justify-between gap-2 pt-2">
      <span class="badge">Acting as {S.actAs} on this device</span>
      <button type="button" class="text-action" onclick={() => { S.actAs = null; go("organiser"); }}>Hand back</button>
    </div>
  {/if}

  {#if open}
    <main class="flex flex-1 flex-col gap-5 pb-6 {S.sample || S.actAs ? 'pt-3' : 'pt-5'}">
      {#if view === "queue"}<Queue />{:else if view === "mine"}<Mine />{:else if view === "organiser"}<Organiser />{:else}<Pool />{/if}
    </main>
    <nav
      class="sticky bottom-0 -mx-5 flex gap-2 border-t border-line bg-white px-5 pt-2 pb-[max(12px,env(safe-area-inset-bottom,0px))]"
      aria-label="Sections"
    >
      {#each TABS as t (t.id)}
        <button
          type="button"
          class="flex min-h-12 flex-1 flex-col items-center justify-center gap-1 border-0 bg-transparent text-[12px]"
          style={view === t.id ? "color:var(--ink);font-weight:700" : "color:var(--muted);font-weight:600"}
          aria-current={view === t.id ? "page" : undefined}
          onclick={() => go(t.id)}
        >
          <t.icon aria-hidden="true" size={22} strokeWidth={view === t.id ? 2.4 : 2} />
          {t.text}
        </button>
      {/each}
    </nav>
    <BookSheet />
  {:else}
    <main class="flex flex-1 flex-col justify-center gap-4 py-10">
      <div class="mark" aria-hidden="true"></div>
      <h1 class="t-page">Swipe TBR</h1>
      {#if S.status === "loading"}
        <p class="m-0 text-[16px] leading-[1.45] text-muted" role="status">
          {S.slow ? "The club's data can't be reached yet. Still trying; you can look at a sample club meanwhile." : "Opening the club…"}
        </p>
      {:else if S.status === "nodb"}
        <p class="m-0 text-[16px] leading-[1.45] text-muted">
          {#if S.problem === "nolink"}
            <strong>This address is missing its link.</strong> Open the full link the organiser sent you; it ends with a code after a # sign.
          {:else if S.problem === "badlink"}
            <strong>This link no longer works.</strong> It may have been replaced. Ask the organiser for a new one.
          {:else}
            <strong>The club's data can't be reached.</strong> Check your connection; the app keeps trying while this page is open.
          {/if}
        </p>
      {:else}
        <p class="m-0 text-[16px] leading-[1.45] text-muted"><strong>No books yet.</strong> A sync fills the pool from the members' tabs of the sheet.</p>
        <SyncButton primary />
      {/if}
      {#if S.status !== "loading" || S.slow}
        <button type="button" class="btn w-full" onclick={() => S.enterSample()}>Look around a sample club</button>
        <p class="t-cap">The sample is invented and stays on this device. It never touches the club's data.</p>
      {/if}
    </main>
  {/if}

  {#if S.toast}
    <div class="fixed inset-x-4 bottom-24 z-30 mx-auto flex max-w-[368px] items-center justify-between gap-3 rounded-2xl bg-primary py-1 pr-1 pl-4 text-[14px] font-semibold text-card shadow-lg" role="alert">
      <span class="min-w-0 flex-1 py-2">{S.toast.text}</span>
      {#if S.toast.action}
        {@const action = S.toast.action}
        <button type="button" class="min-h-11 flex-none border-0 bg-transparent px-3 text-[14px] font-semibold text-card underline" onclick={() => { action.run(); S.toast = null; }}>
          {action.label}
        </button>
      {/if}
      <button type="button" class="flex min-h-11 min-w-11 flex-none items-center justify-center border-0 bg-transparent text-card" aria-label="Close" onclick={() => (S.toast = null)}>
        <X aria-hidden="true" size={18} />
      </button>
    </div>
  {/if}
</div>

<style>
  .mark {
    width: 96px;
    height: 96px;
    border-radius: 24px;
    background:
      linear-gradient(#fff, #fff) 50% 0 / 4px 100% no-repeat,
      linear-gradient(#fff, #fff) 0 50% / 100% 4px no-repeat,
      conic-gradient(#ffedd4 0 25%, #fae8ff 0 50%, #dff2fe 0 75%, #d0fae5 0);
  }
</style>
