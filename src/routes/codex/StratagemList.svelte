<script lang="ts">
  import { onMount } from 'svelte';
  import { activeCodex } from '../../lib/data/active.svelte';
  import { href } from '../../lib/router';
  import Header from '../../lib/ui/Header.svelte';
  import { scrollToId } from './state.svelte';

  let { target }: { target?: string } = $props();
  const stratagems = activeCodex().stratagems;
  onMount(() => scrollToId(target));
</script>

<Header title="Stratagems" back={href('codex')} />

<article class="leaf">
  {#each stratagems as s (s.id)}
    <section id={s.id}>
      <div class="head">
        <h2>{s.name}</h2>
        <span class="cost">{s.cost} SP</span>
      </div>
      <dl>
        <dt>Who</dt><dd>{s.who}</dd>
        <dt>When</dt><dd>{s.when}</dd>
        <dt>Effect</dt><dd>{s.what}</dd>
        <dt>Limit</dt><dd>{s.limit}</dd>
      </dl>
    </section>
  {/each}
</article>

<style>
  .head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-3);
  }
  .cost {
    flex: none;
    padding: 0 var(--space-2);
    border: 1px solid var(--crimson);
    border-radius: var(--radius);
    color: var(--crimson);
    font-weight: 800;
  }
  dl {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: var(--space-2) var(--space-3);
    margin: 0;
  }
  dt {
    color: var(--ink-gold);
    font-size: var(--text-xs);
    font-weight: 800;
    letter-spacing: 0.06em;
    line-height: 1.9;
    text-transform: uppercase;
  }
  dd {
    margin: 0;
    font-family: var(--font-prose);
    line-height: 1.5;
  }
</style>
