<script lang="ts">
  import { onMount } from 'svelte';
  import { href } from '../../lib/router';
  import Header from '../../lib/ui/Header.svelte';
  import RichText from '../../lib/ui/RichText.svelte';
  import { chapters, scrollToId } from './state.svelte';
  import JumpBar from './JumpBar.svelte';

  let { file, target }: { file: string; target?: string } = $props();
  const chapter = $derived(chapters().find((c) => c.file === file));
  const slug = (id: string) => id.split('/')[1];
  onMount(() => scrollToId(target));
</script>

<Header title={chapter?.title ?? 'Not found'} back={href('codex')} />

{#if chapter}
  <JumpBar items={chapter.sections.map((s) => ({ id: slug(s.id), label: s.title.replace(/^Phase \d+: /, '') }))} />
  <article class="leaf">
    {#each chapter.sections as s (s.id)}
      <section id={slug(s.id)}>
        {#if s.title !== chapter.title}<h2>{s.title}</h2>{/if}
        <RichText md={s.body} />
        {#if slug(s.id).startsWith('wound-chart')}
          <a class="btn btn-primary tool" href={href('codex', 'wound-chart')}>Open the Wound Chart</a>
        {/if}
      </section>
    {/each}
  </article>
{:else}
  <p class="missing">This chapter is not in the Codex. <a href={href('codex')}>Back to the Codex</a></p>
{/if}

<style>
  .tool {
    margin-top: var(--space-4);
    color: var(--bone);
  }
  .missing {
    padding: var(--space-5) var(--space-4);
    color: var(--bone-muted);
  }
</style>
