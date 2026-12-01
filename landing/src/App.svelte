<script lang="ts">
  import artifacts from "./artifacts.json";
  import Tile from "./lib/Tile.svelte";
</script>

<main>
  <header>
    <h1>Artifactory apps</h1>
    <p>Small single-page apps built as Svelte artifacts.</p>
  </header>
  <section class="grid" aria-label="Apps">
    {#each artifacts as artifact (artifact.slug)}
      <Tile {...artifact} />
    {/each}
  </section>
</main>

<style>
  main {
    max-width: 960px;
    margin: 0 auto;
    padding: 56px 20px;
  }
  header {
    margin-bottom: 32px;
  }
  h1 {
    margin: 0;
    font-size: 28px;
    font-weight: 600;
  }
  header p {
    margin: 4px 0 0;
    color: var(--muted);
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 16px;
  }
</style>
