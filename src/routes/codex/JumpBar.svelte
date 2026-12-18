<script lang="ts">
  /** Horizontal row of in-page links, pinned under the header, for long pages read one-handed. */
  let { items }: { items: { id: string; label: string }[] } = $props();
</script>

{#if items.length > 1}
  <nav class="jump" aria-label="On this page">
    {#each items as it (it.id)}
      <a href={'#' + it.id} onclick={(e) => {
          e.preventDefault();
          document.getElementById(it.id)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
        }}>{it.label}</a>
    {/each}
  </nav>
{/if}

<style>
  .jump {
    position: sticky;
    top: calc(var(--header-h) + var(--safe-top));
    z-index: 5;
    display: flex;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
    overflow-x: auto;
    scrollbar-width: none;
    background: var(--iron-1);
    border-bottom: 1px solid var(--iron-line);
  }
  a {
    display: inline-flex;
    align-items: center;
    flex: none;
    min-height: var(--tap);
    padding: 0 var(--space-3);
    border: 1px solid var(--iron-line);
    border-radius: 999px;
    color: var(--bone-muted);
    font-size: var(--text-sm);
    font-weight: 700;
    text-decoration: none;
    white-space: nowrap;
  }
  a:active {
    border-color: var(--gold);
    color: var(--gold);
  }
</style>
