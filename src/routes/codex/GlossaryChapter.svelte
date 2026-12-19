<script lang="ts">
  import { onMount } from 'svelte';
  import { activeCodex } from '../../lib/data/active.svelte';
  import type { GlossaryEntry } from '../../lib/data/types';
  import { GLOSSARY_CHAPTERS } from '../../lib/domain/search';
  import { href } from '../../lib/router';
  import Header from '../../lib/ui/Header.svelte';
  import RichText from '../../lib/ui/RichText.svelte';
  import { scrollToId } from './state.svelte';

  let { kind, target }: { kind: string; target?: string } = $props();
  const title = $derived(GLOSSARY_CHAPTERS[kind as GlossaryEntry['kind']] ?? 'Glossary');
  const entries = $derived(
    activeCodex()
      .glossary.filter((g) => g.kind === kind)
      .sort((a, b) => a.name.localeCompare(b.name)),
  );
  onMount(() => scrollToId(target));
</script>

<Header {title} back={href('codex')} />

<article class="leaf">
  {#each entries as g (g.id)}
    <section id={g.id} class="entry">
      <h2>{g.name}</h2>
      <RichText md={g.text} exclude={g.id} />
    </section>
  {:else}
    <p>No entries.</p>
  {/each}
</article>

<style>
  .entry :global(h2) {
    font-size: var(--text-lg);
    margin-bottom: var(--space-1);
  }
  .leaf .entry + .entry {
    margin-top: var(--space-4);
    padding-top: var(--space-4);
  }
</style>
