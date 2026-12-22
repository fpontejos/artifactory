<script lang="ts">
  import { fontCss, type Template } from "../catalog";
  import { doc, ui } from "../store.svelte";

  // A small preview of a template as it will look once applied: its own background and
  // lettering, with the project's photos in the frames in the order applyTemplate uses.
  let { template: t, edge = 84 }: { template: Template; edge?: number } = $props();

  const [rw, rh] = $derived(t.ratio.split(":").map(Number));
  const k = $derived(edge / Math.max(rw, rh));
  const W = $derived(rw * k);
  const H = $derived(rh * k);
  // The canvas unit (1/1000 of the short side) at preview scale: borders and radii use it.
  const u = $derived(Math.min(W, H) / 1000);

  const thumbs = $derived(new Map(ui.assets.map((a) => [a.id, a.thumb])));
  const pool = $derived.by(() => {
    const placed = [...doc.grid.slots, ...doc.items.map((i) => (i.kind === "image" ? i.img : null))].flatMap((r) => (r ? [r.asset] : []));
    return [...new Set([...placed, ...ui.assets.map((a) => a.id)])];
  });

  const gradient = $derived.by(() => {
    const a = ((t.background.angle ?? 0) * Math.PI) / 180;
    const dx = Math.sin(a);
    const dy = -Math.cos(a);
    const len = (Math.abs(W * dx) + Math.abs(H * dy)) / 2;
    return { x1: W / 2 - dx * len, y1: H / 2 - dy * len, x2: W / 2 + dx * len, y2: H / 2 + dy * len };
  });
</script>

<svg viewBox="0 0 {W} {H}" width={W} height={H} aria-hidden="true">
  <defs>
    <linearGradient id="tpl-bg-{t.id}" gradientUnits="userSpaceOnUse" {...gradient}>
      <stop offset="0" stop-color={t.background.from} />
      <stop offset="1" stop-color={t.background.to} />
    </linearGradient>
    {#each t.placeholders as p, i}
      <clipPath id="tpl-clip-{t.id}-{i}">
        <rect x={(p.x - p.w / 2) * W} y={(p.y - p.h / 2) * H} width={p.w * W} height={p.h * H} rx={(p.radius ?? 0) * u} />
      </clipPath>
    {/each}
  </defs>

  <rect width={W} height={H} fill={t.background.type === "gradient" ? `url(#tpl-bg-${t.id})` : t.background.color} />

  {#each t.placeholders as p, i}
    {@const x = (p.x - p.w / 2) * W}
    {@const y = (p.y - p.h / 2) * H}
    {@const b = (p.border ?? 0) * u}
    {@const src = thumbs.get(pool[i])}
    <g transform="rotate({p.rot ?? 0} {p.x * W} {p.y * H})" class={{ lifted: !!p.shadow }}>
      {#if b}
        <!-- a print: white border, deeper along the bottom -->
        <rect x={x - b} y={y - b} width={p.w * W + 2 * b} height={p.h * H + b * 4.2} fill="#fff" />
      {/if}
      {#if src}
        <image href={src} {x} {y} width={p.w * W} height={p.h * H} preserveAspectRatio="xMidYMid slice" clip-path="url(#tpl-clip-{t.id}-{i})" />
      {:else}
        <rect {x} {y} width={p.w * W} height={p.h * H} rx={(p.radius ?? 0) * u} class="slot" />
      {/if}
    </g>
  {/each}

  {#each t.texts as x}
    {@const size = x.size * W}
    {@const lines = x.text.split("\n")}
    <text
      transform="rotate({x.rot ?? 0} {x.x * W} {x.y * H})"
      text-anchor="middle"
      dominant-baseline="central"
      fill={x.color}
      style="font:{fontCss(x.font, size)};letter-spacing:{(x.spacing ?? 0) * size}px"
    >
      {#each lines as line, n}
        <tspan x={x.x * W} y={x.y * H + (n - (lines.length - 1) / 2) * size * 1.05}>{line}</tspan>
      {/each}
    </text>
  {/each}
</svg>

<style>
  svg {
    display: block;
    flex: none;
    box-shadow: var(--shadow-xs);
  }
  .slot {
    fill: var(--slot);
    stroke: var(--muted-foreground);
    stroke-width: 0.75;
    stroke-dasharray: 2 1.5;
  }
  .lifted {
    filter: drop-shadow(0 1px 1.5px rgba(47, 47, 57, 0.35));
  }
</style>
