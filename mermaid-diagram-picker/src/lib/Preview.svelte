<script lang="ts">
  import { renderDiagram, MERMAID_VERSION } from "./mermaid";

  let { code, plugin = false }: { code: string; plugin?: boolean } = $props();

  let svg = $state("");
  let error = $state("");
  let busy = $state(true);
  let dark = $state(isDark());

  function isDark() {
    const t = document.documentElement.dataset.theme;
    if (t === "dark") return true;
    if (t === "light") return false;
    return matchMedia("(prefers-color-scheme: dark)").matches;
  }

  $effect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const sync = () => (dark = isDark());
    const mo = new MutationObserver(sync);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    mq.addEventListener("change", sync);
    return () => {
      mo.disconnect();
      mq.removeEventListener("change", sync);
    };
  });

  let run = 0;
  $effect(() => {
    const src = code;
    const d = dark;
    if (plugin) {
      busy = false;
      return;
    }
    const mine = ++run;
    busy = true;
    const timer = setTimeout(async () => {
      try {
        const out = await renderDiagram(src, d);
        if (mine !== run) return;
        svg = out;
        error = "";
      } catch (e) {
        if (mine !== run) return;
        error = e instanceof Error ? e.message : String(e);
      } finally {
        if (mine === run) busy = false;
      }
    }, 250);
    return () => clearTimeout(timer);
  });
</script>

<div class="pv" aria-busy={busy}>
  {#if plugin}
    <p class="msg">ZenUML is not in Mermaid's core bundle, so this page can't draw it. Load <code>@mermaid-js/mermaid-zenuml</code> and call <code>mermaid.registerExternalDiagrams</code> to render this source.</p>
  {:else if svg}
    <div class="svg" class:stale={!!error || busy}>{@html svg}</div>
  {:else if !error}
    <p class="msg">Loading the Mermaid {MERMAID_VERSION} renderer…</p>
  {/if}
  {#if error && !plugin}
    <p class="err" role="status"><strong>Can't render:</strong> {error.split("\n").slice(0, 4).join(" ")}</p>
  {/if}
</div>

<style>
  .pv {
    position: relative;
    min-height: 300px;
    display: grid;
    align-content: center;
    padding: 18px;
    background: var(--paper);
    border: 1px solid var(--line);
    border-radius: 6px;
    overflow: auto;
  }
  .svg {
    display: grid;
    place-items: center;
    transition: opacity 0.2s;
  }
  .svg :global(svg) {
    max-width: 100% !important;
    height: auto;
    max-height: 460px;
  }
  .stale {
    opacity: 0.45;
  }
  .msg {
    color: var(--muted);
    margin: 0;
    text-align: center;
    max-width: 44ch;
    justify-self: center;
  }
  .err {
    margin: 12px 0 0;
    padding: 8px 10px;
    border-radius: 4px;
    background: color-mix(in srgb, var(--accent) 12%, transparent);
    font-size: 14px;
    overflow-wrap: anywhere;
  }
  code {
    font-family: var(--face-mono);
    font-size: 0.9em;
    overflow-wrap: anywhere;
  }
</style>
