<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';

  let { title, back, actions }: { title: string; back?: string; actions?: Snippet } = $props();
</script>

<header>
  {#if back}
    <a class="back" href={back} aria-label="Back"><Icon name="back" /></a>
  {/if}
  <h1 class:with-back={!!back}>{title}</h1>
  {#if actions}<div class="actions">{@render actions()}</div>{/if}
</header>

<style>
  header {
    position: sticky;
    top: 0;
    z-index: 10;
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-height: calc(var(--header-h) + var(--safe-top));
    padding: var(--safe-top) var(--space-2) 0 var(--space-4);
    border-bottom: 1px solid var(--iron-line);
    background: var(--iron-1);
  }
  h1 {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    color: var(--bone);
    font-family: var(--font-display);
    font-size: var(--text-2xl);
    font-weight: 700;
    letter-spacing: 0.01em;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  h1.with-back {
    font-size: var(--text-xl);
  }
  .back {
    display: grid;
    place-items: center;
    width: var(--tap);
    height: var(--tap);
    margin-left: calc(-1 * var(--space-3));
    color: var(--bone-muted);
  }
  .actions {
    display: flex;
    gap: var(--space-1);
  }
</style>
