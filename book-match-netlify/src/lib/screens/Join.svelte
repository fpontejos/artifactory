<script lang="ts">
  import { go } from "../route.svelte";
  import { S } from "../store.svelte";
</script>

<header class="flex flex-col gap-0.5">
  <h1 class="t-page">{S.isOwner ? "Organiser link" : "Club link"}</h1>
  <p class="t-sub">{S.club?.name}</p>
</header>
{#if S.isOwner}
  <p class="t-sub leading-[1.45]">
    This link runs the club and is not tied to a member. To answer as yourself, open your own member link, or choose
    “Act as” next to your name in Organiser.
  </p>
  <button type="button" class="btn w-full" onclick={() => go("organiser")}>Open Organiser</button>
{:else}
  <p class="t-sub leading-[1.45]">
    This is the club's shared link. You can see the pool and how the books rank, but answers are saved only from a
    member's own link. Ask the organiser for yours.
  </p>
  <button type="button" class="btn w-full" onclick={() => go("pool")}>See the pool</button>
{/if}
