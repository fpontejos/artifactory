<script lang="ts">
  // The back button asks before it leaves the app. A marker entry sits on top of the history;
  // going back pops it, which opens the question. "Stay" puts the marker back, "Leave" goes on.
  // Browsers skip history entries added before the page was touched, so the marker is added on
  // the first touch or key press.
  let asking = $state(false);
  let armed = false;
  let leaving = false;

  function arm() {
    if (armed || leaving || asking) return;
    history.pushState({ tagpi: "guard" }, "");
    armed = true;
  }

  function back() {
    if (leaving) return;
    armed = false;
    asking = true;
  }

  function stay() {
    asking = false;
    arm();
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

<svelte:window onpointerdowncapture={arm} onkeydowncapture={arm} onpopstate={back} />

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
