<script lang="ts">
  let { slug, title, description, tags }: { slug: string; title: string; description: string; tags: string[] } = $props();
</script>

<a class="tile" href="/{slug}/">
  <h2>{title}</h2>
  <p>{description}</p>
  <ul>
    {#each tags as tag}<li>{tag}</li>{/each}
  </ul>
  <span class="open" aria-hidden="true">Open</span>
</a>

<style>
  .tile {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 20px;
    background: var(--paper);
    border: 1px solid var(--line);
    border-radius: 10px;
    color: inherit;
    text-decoration: none;
    transition: border-color 120ms;
  }
  .tile:hover {
    border-color: var(--accent);
  }
  h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 600;
  }
  p {
    margin: 0;
    color: var(--muted);
    font-size: 15px;
  }
  ul {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 4px 0 0;
    padding: 0;
    list-style: none;
  }
  li {
    padding: 1px 8px;
    border: 1px solid var(--line-strong);
    border-radius: 999px;
    font-family: var(--face-mono);
    font-size: 12px;
    color: var(--muted);
  }
  .open {
    margin-top: auto;
    padding-top: 8px;
    font-size: 14px;
    font-weight: 500;
    color: var(--accent);
  }
</style>
