<script lang="ts">
  import { statusClass } from "./types";

  let { status, label, size = "md" }: { status?: string; label?: string; size?: "sm" | "md" | "lg" } = $props();

  const tone = $derived(status ? statusClass(status) : "st");
  const text = $derived(label ?? (status === "Beta" ? "beta" : status === "Stable" ? "" : "plugin"));
</script>

{#if text}<span class="badge {tone} {size}">{text}</span>{/if}

<style>
  .badge {
    font-weight: 600;
    border-radius: 3px;
    background: var(--panel);
    color: var(--ink);
  }
  .sm {
    font-size: 12px;
    padding: 0 6px;
  }
  .md {
    font-size: 13px;
    padding: 1px 7px;
    white-space: nowrap;
  }
  .lg {
    font-size: 13px;
    padding: 2px 8px;
  }
  .bt {
    background: var(--beta);
    color: var(--beta-ink);
  }
  .pl {
    background: var(--plum);
    color: var(--plum-ink);
  }
</style>
