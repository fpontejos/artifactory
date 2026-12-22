<script lang="ts" generics="T extends string">
  import Plus from "@lucide/svelte/icons/plus";

  // Phones: one floating button at the bottom left opens the tools as a stack above it.
  // Each entry is [id, name, icon path on a 24px grid]; the first sits nearest the button.
  let { tools, onpick }: { tools: [T, string, string][]; onpick: (id: T) => void } = $props();

  const PATCH = "M50 3C87 3 97 13 97 50C97 87 87 97 50 97C13 97 3 87 3 50C3 13 13 3 50 3Z";

  let open = $state(false);
  let root = $state<HTMLDivElement>();

  function pick(id: T) {
    open = false;
    onpick(id);
  }

  function keys(e: KeyboardEvent) {
    if (!open || e.key !== "Escape") return;
    e.stopPropagation();
    open = false;
    root?.querySelector<HTMLButtonElement>(".main")?.focus();
  }
</script>

<svelte:window onkeydowncapture={keys} />

{#if open}<div class="scrim" role="presentation" onclick={() => (open = false)}></div>{/if}

<div class="fab" bind:this={root}>
  {#if open}
    <ul id="fab-tools" class="actions" aria-label="Tools">
      {#each tools as [id, name, icon], i (id)}
        <li style:--i={i}>
          <button class="action type-label" type="button" onclick={() => pick(id)}>
            <span class="disc"><svg class="ka-icon" viewBox="0 0 24 24" aria-hidden="true"><path d={icon} /></svg></span>
            <span class="name">{name}</span>
          </button>
        </li>
      {/each}
    </ul>
  {/if}
  <button class="main" type="button" aria-label={open ? "Close tools" : "Tools"} aria-expanded={open} aria-controls="fab-tools" onclick={() => (open = !open)}>
    <!-- The logo's patch: a soft, slightly turned square with a stitched line inside its edge. -->
    <svg class="patch" viewBox="0 0 100 100" aria-hidden="true">
      <g transform="rotate(4 50 50)">
        <path class="cloth" d={PATCH} />
        <path class="stitch" d={PATCH} transform="translate(50 50) scale(0.78) translate(-50 -50)" />
      </g>
    </svg>
    <Plus class="ka-icon" aria-hidden="true" />
  </button>
</div>

<style>
  .scrim {
    position: fixed;
    inset: 0;
    z-index: 14;
    background: color-mix(in srgb, var(--foreground) 35%, transparent);
  }
  .fab {
    position: relative;
    z-index: 15;
    width: 56px;
    height: 56px;
  }
  .main {
    position: relative;
    width: 56px;
    height: 56px;
    display: grid;
    place-items: center;
    padding: 0;
    border: 0;
    border-radius: 30%;
    background: none;
    color: var(--primary-foreground);
    cursor: pointer;
  }
  .patch {
    position: absolute;
    inset: -2px;
    width: calc(100% + 4px);
    height: calc(100% + 4px);
    overflow: visible;
    filter: drop-shadow(0 6px 10px rgba(47, 47, 57, 0.22));
  }
  .cloth {
    fill: var(--primary);
  }
  .stitch {
    fill: none;
    stroke: color-mix(in srgb, var(--primary) 25%, white);
    stroke-width: 3.6;
    stroke-linecap: round;
    stroke-dasharray: 7 8.5;
  }
  .main :global(.ka-icon) {
    position: relative;
    width: 24px;
    height: 24px;
    transition: transform 0.18s ease;
  }
  .main[aria-expanded="true"] :global(.ka-icon) {
    transform: rotate(45deg);
  }
  .main:focus-visible,
  .action:focus-visible {
    outline: 3px solid var(--foreground);
    outline-offset: 2px;
  }
  .actions {
    position: absolute;
    left: 6px;
    bottom: calc(100% + var(--space-12));
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column-reverse;
    gap: var(--space-12);
  }
  li {
    animation: rise 0.18s ease backwards;
    animation-delay: calc(var(--i) * 25ms);
  }
  .action {
    display: flex;
    align-items: center;
    gap: var(--space-12);
    padding: 0;
    border: 0;
    background: none;
    color: var(--foreground);
    font-family: var(--font-sans);
    white-space: nowrap;
    cursor: pointer;
    border-radius: var(--radius-md);
  }
  .disc {
    width: var(--target);
    height: var(--target);
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--card);
    box-shadow: var(--shadow-md);
  }
  .name {
    padding: var(--space-4) var(--space-12);
    border-radius: var(--radius-md);
    background: var(--card);
    box-shadow: var(--shadow-md);
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    li {
      animation: none;
    }
    .main :global(.ka-icon) {
      transition: none;
    }
  }
</style>
