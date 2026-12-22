<script lang="ts">
  import { closeTool, ui, type Tab } from "../store.svelte";

  // The back button walks back through the screens that were opened: the tool, its step and the
  // export sheet. Each screen is a history entry; going back restores the one before it, and
  // returning to a screen already in the trail goes back to its entry instead of adding one.
  // Under the first screen is the entry the page was opened with: reaching it asks before leaving.
  // Browsers skip history entries added before the page was touched, so the trail starts on the
  // first touch or key press.
  type Snap = { tab: Tab; open: boolean; step: string | undefined; exportOpen: boolean };
  type Entry = { tagpi: true; i: number; snap: Snap };

  const wideQuery = window.matchMedia?.("(min-width: 900px)");
  const tool = (tab: Tab): Tab => (tab === "canvas" ? "layout" : tab);

  function snapshot(): Snap {
    return { tab: ui.tab, open: ui.open, step: ui.step[tool(ui.tab)], exportOpen: ui.exportOpen };
  }
  // Wide screens show a whole tool at once, so a screen there is the tab. On phones it is the
  // open tool and step, and every closed state is the same screen.
  function keyOf(s: Snap) {
    const screen = wideQuery?.matches ? s.tab : s.open ? `${tool(s.tab)}/${s.step ?? ""}` : "rest";
    return s.exportOpen ? screen + "+export" : screen;
  }

  let asking = $state(false);
  let leaving = false;
  // keys of the entries in the trail (null: left over from before a reload), and where we are in it
  let trail: (string | null)[] = [];
  let cur = -1;

  const kept = history.state as Entry | null;
  if (kept?.tagpi) {
    trail = Array(kept.i + 1).fill(null);
    cur = kept.i;
    trail[cur] = keyOf(snapshot());
  }

  function push() {
    const snap = snapshot();
    trail.length = cur + 1;
    trail.push(keyOf(snap));
    cur++;
    history.pushState({ tagpi: true, i: cur, snap } satisfies Entry, "");
  }

  function arm() {
    if (cur < 0 && !leaving && !asking) push();
  }

  // A screen change made in the app: add an entry, or step back to the entry it returns to.
  $effect(() => {
    const key = keyOf(snapshot());
    if (cur < 0 || key === trail[cur]) return;
    const at = trail.lastIndexOf(key, cur);
    if (at >= 0) {
      const steps = at - cur;
      cur = at;
      history.go(steps);
    } else push();
  });

  function restore(s: Snap) {
    if (ui.open && !s.open) closeTool();
    ui.tab = s.tab;
    if (s.step) ui.step[tool(s.tab)] = s.step;
    ui.open = s.open;
    ui.exportOpen = s.exportOpen;
  }

  function popped(e: PopStateEvent) {
    const entry = e.state as Entry | null;
    if (entry?.tagpi) {
      cur = entry.i;
      trail[cur] = keyOf(entry.snap);
      restore(entry.snap);
    } else if (!leaving) {
      trail = [];
      cur = -1;
      asking = true;
    }
  }

  function stay() {
    asking = false;
    push();
  }

  function leave() {
    asking = false;
    leaving = true;
    history.back();
    // an installed app opened on this page has nowhere to go back to: close it where that is allowed
    setTimeout(() => {
      if (document.visibilityState === "visible") window.close();
      leaving = false;
    }, 500);
  }
</script>

<svelte:window onpointerdowncapture={arm} onkeydowncapture={arm} onpopstate={popped} />

{#if asking}
  <div class="veil" role="presentation" onclick={(e) => e.target === e.currentTarget && stay()}>
    <div class="ka-sheet dialog" role="alertdialog" aria-modal="true" aria-labelledby="exit-title" aria-describedby="exit-text">
      <h2 class="ka-sheet__title type-heading" id="exit-title">Leave tagpi?</h2>
      <p class="type-body" id="exit-text">Your collage is saved on this device and will be here when you come back.</p>
      <div class="actions">
        <button class="ka-button ka-button--outline type-button" type="button" onclick={leave}>Leave</button>
        <!-- svelte-ignore a11y_autofocus -->
        <button class="ka-button type-button" type="button" autofocus onclick={stay}>Stay</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .veil {
    position: fixed;
    inset: 0;
    z-index: 40;
    display: grid;
    align-items: end;
    justify-items: center;
    background: color-mix(in srgb, var(--foreground) 50%, transparent);
  }
  .dialog {
    width: min(480px, 100%);
    padding-bottom: max(var(--space-20), env(safe-area-inset-bottom, 0px));
  }
  p {
    margin: 0;
    color: var(--muted-foreground);
  }
  .actions {
    display: flex;
    gap: var(--space-8);
  }
  .actions .ka-button {
    flex: 1;
  }
  @media (min-width: 900px) {
    .veil {
      align-items: center;
      padding: var(--space-24);
    }
    .dialog {
      box-shadow: var(--shadow-md);
      padding-bottom: var(--space-20);
    }
  }
</style>
