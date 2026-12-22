<script lang="ts">
  // The logo's patch, as the ground of a button: a soft square turned a few degrees, with a
  // stitched line inside its edge. Fills its positioned parent.
  let { cloth, stitch, turn = 4 }: { cloth: string; stitch: string; turn?: number } = $props();

  const PATCH = "M50 3C87 3 97 13 97 50C97 87 87 97 50 97C13 97 3 87 3 50C3 13 13 3 50 3Z";
</script>

<svg viewBox="0 0 100 100" aria-hidden="true">
  <g transform="rotate({turn} 50 50)">
    <path d={PATCH} fill={cloth} />
    <path class="stitch" d={PATCH} stroke={stitch} transform="translate(50 50) scale(0.78) translate(-50 -50)" />
  </g>
</svg>

<style>
  svg {
    position: absolute;
    inset: -2px;
    width: calc(100% + 4px);
    height: calc(100% + 4px);
    overflow: visible;
    filter: drop-shadow(0 6px 10px rgba(47, 47, 57, 0.22));
  }
  .stitch {
    fill: none;
    stroke-width: 3.6;
    stroke-linecap: round;
    stroke-dasharray: 7 8.5;
  }
</style>
