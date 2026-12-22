<script lang="ts">
  import LayoutGridPlus from "@lucide/svelte/icons/layout-grid-plus";
  import Patch from "./Patch.svelte";

  // Shown only where the app can be added to the home screen and is not already running from it.
  // Chrome and Edge hand over an install prompt; iOS has no prompt, so the steps are spelled out.
  // `patch` draws it as the logo's pistachio patch, for its place beside the floating tools button.
  let { patch = false }: { patch?: boolean } = $props();

  type InstallPrompt = Event & { prompt(): Promise<unknown>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

  const nav = navigator as Navigator & { standalone?: boolean };
  const standalone = window.matchMedia?.("(display-mode: standalone)").matches || nav.standalone === true;
  const ios = /iPad|iPhone|iPod/.test(nav.userAgent) || (nav.platform === "MacIntel" && nav.maxTouchPoints > 1);

  let prompt = $state.raw<InstallPrompt | null>(null);
  let installed = $state(standalone);
  let steps = $state(false);

  $effect(() => {
    const ready = (e: Event) => {
      e.preventDefault();
      prompt = e as InstallPrompt;
    };
    const done = () => ((installed = true), (prompt = null));
    window.addEventListener("beforeinstallprompt", ready);
    window.addEventListener("appinstalled", done);
    return () => {
      window.removeEventListener("beforeinstallprompt", ready);
      window.removeEventListener("appinstalled", done);
    };
  });

  async function install() {
    if (!prompt) return void (steps = true);
    await prompt.prompt();
    // a prompt can be used once; the browser fires the event again if it can be offered again
    prompt = null;
  }
</script>

<svelte:window onkeydown={(e) => e.key === "Escape" && (steps = false)} />

{#if !installed && (prompt || ios)}
  {#if patch}
    <button class="patch" type="button" aria-label="Install app" title="Install app" onclick={install}>
      <Patch cloth="#b0c65d" stitch="#eaf2cb" turn={-4} />
      <LayoutGridPlus class="ka-icon" aria-hidden="true" />
    </button>
  {:else}
    <button class="ka-button ka-button--secondary ka-button--icon" type="button" aria-label="Install app" title="Install app" onclick={install}>
      <LayoutGridPlus class="ka-icon" aria-hidden="true" />
    </button>
  {/if}
{/if}

{#if steps}
  <div class="veil" role="presentation" onclick={(e) => e.target === e.currentTarget && (steps = false)}>
    <div class="ka-sheet dialog" role="dialog" aria-modal="true" aria-labelledby="install-title">
      <header>
        <h2 class="ka-sheet__title type-heading" id="install-title">Install tagpi</h2>
        <button class="ka-button ka-button--ghost ka-button--icon" type="button" aria-label="Close" onclick={() => (steps = false)}>
          <svg class="ka-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </header>
      <ol class="type-body">
        <li>
          Tap Share
          <svg class="ka-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1" /></svg>
          in the browser's toolbar.
        </li>
        <li>Choose Add to Home Screen.</li>
        <li>Tap Add.</li>
      </ol>
    </div>
  </div>
{/if}

<style>
  .patch {
    position: relative;
    width: 56px;
    height: 56px;
    display: grid;
    place-items: center;
    padding: 0;
    border: 0;
    border-radius: 30%;
    background: none;
    color: var(--foreground);
    cursor: pointer;
  }
  .patch :global(.ka-icon) {
    position: relative;
  }
  .patch:focus-visible {
    outline: 3px solid var(--foreground);
    outline-offset: 2px;
  }
  .veil {
    position: fixed;
    inset: 0;
    z-index: 20;
    display: grid;
    align-items: end;
    justify-items: center;
    background: color-mix(in srgb, var(--foreground) 50%, transparent);
  }
  .dialog {
    width: min(480px, 100%);
    padding-bottom: max(var(--space-20), env(safe-area-inset-bottom, 0px));
  }
  header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  ol {
    margin: 0;
    list-style: decimal;
    padding-left: var(--space-20);
    display: grid;
    gap: var(--space-8);
  }
  li .ka-icon {
    display: inline-block;
    vertical-align: text-bottom;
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
