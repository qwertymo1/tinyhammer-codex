<script lang="ts">
  import { PHASES } from '../../lib/domain/phases';

  /** The turn's phases in order and who goes first in each. `detail` adds what happens in them. */
  let { detail = false }: { detail?: boolean } = $props();
</script>

<ol class="guide">
  {#each PHASES as p, i (p.id)}
    <li>
      <span class="n">{i + 1}</span>
      <span class="name">{p.name}</span>
      <span class="who">{p.who}</span>
      {#if detail}<span class="what">{p.summary}</span>{/if}
    </li>
  {/each}
</ol>

<style>
  .guide {
    margin: 0;
    padding: 0;
    border: 1px solid var(--iron-line);
    border-radius: var(--radius);
    background: var(--iron-2);
    list-style: none;
  }
  li {
    display: grid;
    grid-template-columns: 1.25rem 7.25rem 1fr;
    column-gap: var(--space-2);
    align-items: baseline;
    padding: var(--space-2) var(--space-3);
  }
  li + li {
    border-top: 1px solid var(--iron-line);
  }
  .n {
    color: var(--gold);
    font-weight: 800;
  }
  .name {
    font-weight: 800;
  }
  .who {
    color: var(--bone-muted);
    font-size: var(--text-sm);
    line-height: 1.35;
  }
  .what {
    grid-column: 2 / -1;
    padding-top: var(--space-1);
    font-size: var(--text-sm);
    line-height: 1.4;
  }
</style>
