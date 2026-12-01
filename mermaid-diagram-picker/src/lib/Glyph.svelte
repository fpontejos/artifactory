<script lang="ts">
  let { form, size = 30 }: { form: string; size?: number } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  {#if form === "Node-link graph"}
    <path d="M7 7l10 0M6.5 8.5l4.5 8M17.5 8.5l-4.5 8" />
    <circle cx="5" cy="7" r="2.6" fill="var(--glyph-fill)" /><circle cx="19" cy="7" r="2.6" fill="var(--glyph-fill)" /><circle cx="12" cy="18" r="2.6" fill="var(--glyph-fill)" />
  {:else if form === "Lifeline/sequence"}
    <rect x="2.5" y="2.5" width="6" height="4" rx="1" fill="var(--glyph-fill)" /><rect x="15.5" y="2.5" width="6" height="4" rx="1" fill="var(--glyph-fill)" />
    <path d="M5.5 7v15M18.5 7v15" stroke-dasharray="2 2" /><path d="M6 11h11m-2.5-2l2.5 2-2.5 2M18 17H7m2.5-2L7 17l2.5 2" />
  {:else if form === "Lanes"}
    <path d="M2 8h20M2 16h20" /><rect x="4" y="3" width="6" height="3" rx="1" fill="var(--glyph-fill)" /><rect x="12" y="10.5" width="6" height="3" rx="1" fill="var(--glyph-fill)" /><rect x="7" y="18" width="6" height="3" rx="1" fill="var(--glyph-fill)" /><path d="M10 4.5h1.5v6" />
  {:else if form === "Time axis"}
    <path d="M2 20h20M6 18v4M12 18v4M18 18v4" /><rect x="3" y="4" width="8" height="3" rx="1" fill="var(--glyph-fill)" /><rect x="9" y="9" width="9" height="3" rx="1" fill="var(--glyph-fill)" /><rect x="15" y="14" width="6" height="3" rx="1" fill="var(--glyph-fill)" />
  {:else if form === "Cartesian chart"}
    <path d="M3 2v19h19" /><path d="M7 21v-6M11 21v-10M15 21v-8M19 21v-13" stroke-width="2.6" />
  {:else if form === "Radial chart"}
    <circle cx="12" cy="12" r="9.5" /><path d="M12 12V2.5A9.5 9.5 0 0 1 20.5 16.3z" fill="var(--glyph-fill)" />
  {:else if form === "Area-proportional"}
    <rect x="2.5" y="2.5" width="11" height="12" fill="var(--glyph-fill)" /><rect x="13.5" y="2.5" width="8" height="7" /><rect x="13.5" y="9.5" width="8" height="12" /><rect x="2.5" y="14.5" width="11" height="7" />
  {:else if form === "Grid/columns"}
    <rect x="2.5" y="3" width="5.5" height="18" rx="1" /><rect x="9.25" y="3" width="5.5" height="18" rx="1" /><rect x="16" y="3" width="5.5" height="18" rx="1" /><rect x="3.5" y="5" width="3.5" height="3" fill="var(--glyph-fill)" /><rect x="10.25" y="5" width="3.5" height="3" fill="var(--glyph-fill)" /><rect x="10.25" y="10" width="3.5" height="3" fill="var(--glyph-fill)" />
  {:else if form === "Tree"}
    <path d="M12 6v4M5 14v-4h14v4M12 10v4" /><circle cx="12" cy="4" r="2.4" fill="var(--glyph-fill)" /><circle cx="5" cy="17" r="2.4" /><circle cx="12" cy="17" r="2.4" /><circle cx="19" cy="17" r="2.4" />
  {:else if form === "Regions"}
    <circle cx="9" cy="10" r="6.5" /><circle cx="15" cy="10" r="6.5" /><circle cx="12" cy="15" r="6.5" /><path d="M12 9.2a6.5 6.5 0 0 1 0 6.6 6.5 6.5 0 0 1 0-6.6z" fill="var(--glyph-fill)" />
  {:else if form === "Track"}
    <path d="M2 14h20M5 14c3 0 3-7 6-7h2c3 0 3 7 6 7" /><rect x="9" y="4.5" width="6" height="5" rx="2.5" fill="var(--glyph-fill)" /><rect x="9" y="11.5" width="6" height="5" rx="1" fill="var(--bg)" />
  {/if}
</svg>
