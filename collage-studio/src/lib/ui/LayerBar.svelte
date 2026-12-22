<script lang="ts">
  import { duplicateSelected, removeSelected, reorder } from "../store.svelte";

  /** bare: no heading, for a step that is already named Layer. */
  let { bare = false }: { bare?: boolean } = $props();
</script>

<div class="group">
  {#if !bare}<p class="cap type-label">Layer</p>{/if}
  <div class="row">
    <button class="ka-button ka-button--outline type-body" type="button" onclick={() => reorder("front")}>To front</button>
    <button class="ka-button ka-button--outline type-body" type="button" onclick={() => reorder("forward")}>Forward</button>
    <button class="ka-button ka-button--outline type-body" type="button" onclick={() => reorder("backward")}>Backward</button>
    <button class="ka-button ka-button--outline type-body" type="button" onclick={() => reorder("back")}>To back</button>
    <button class="ka-button ka-button--outline type-body" type="button" onclick={duplicateSelected}>Duplicate</button>
    <button class="ka-button ka-button--outline type-body" type="button" onclick={removeSelected}>Delete</button>
  </div>
</div>
