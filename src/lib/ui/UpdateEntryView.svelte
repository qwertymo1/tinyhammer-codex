<script lang="ts">
  import type { UpdateEntry } from '../data/types';

  /** One entry of the update log: rules changes by name, then changes to the app. */
  let { entry }: { entry: UpdateEntry } = $props();
  const [y, m, d] = $derived(entry.date.split('-').map(Number));
  const date = $derived(new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }));
</script>

<article class="entry">
  <h2>{entry.title}</h2>
  <p class="date">{date}</p>
  {#if entry.rules?.length}
    <h3>Rules</h3>
    <dl>
      {#each entry.rules as r, i (i)}
        <dt>{r.name}</dt>
        {#each r.changes as c, j (j)}<dd>{c}</dd>{/each}
      {/each}
    </dl>
  {/if}
  {#if entry.app?.length}
    <h3>App</h3>
    <ul>
      {#each entry.app as a, i (i)}<li>{a}</li>{/each}
    </ul>
  {/if}
</article>

<style>
  .entry {
    padding: var(--space-4);
    border-top: 1px solid var(--iron-line);
  }
  h2 {
    font-size: var(--text-lg);
    font-weight: 800;
  }
  .date {
    margin-top: 2px;
    color: var(--bone-muted);
    font-size: var(--text-sm);
  }
  h3 {
    margin: var(--space-4) 0 var(--space-1);
    color: var(--gold);
    font-size: var(--text-sm);
    font-weight: 800;
  }
  dl,
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  dt {
    margin-top: var(--space-3);
    font-weight: 800;
  }
  h3 + dl dt:first-child {
    margin-top: 0;
  }
  dd {
    margin: 2px 0 0;
    color: var(--bone-muted);
  }
  li + li {
    margin-top: var(--space-2);
  }
</style>
