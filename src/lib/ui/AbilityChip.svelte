<script lang="ts">
  import { activeCodex } from '../data/active.svelte';
  import { findGlossary } from '../domain/rules';
  import Badge from './Badge.svelte';

  /** A weapon or unit ability. Tap to read its rule inline; undefined abilities say so. */
  let { text }: { text: string } = $props();
  const entry = $derived(findGlossary(text, activeCodex().glossary));
  let open = $state(false);
</script>

<span class="wrap" class:open>
  <button type="button" class="chip" aria-expanded={open} onclick={() => (open = !open)}>{text}</button>
  {#if open}
    <span class="def">
      {#if entry}
        <strong>{entry.name}.</strong> {entry.text}
      {:else}
        Not defined in the rules. <Badge />
      {/if}
    </span>
  {/if}
</span>

<style>
  .wrap {
    display: contents;
  }
  .chip {
    min-height: var(--tap);
    padding: 2px 10px;
    border: 1px solid var(--iron-line);
    border-radius: 999px;
    background: var(--iron-3);
    color: var(--bone);
    font-size: var(--text-sm);
    font-weight: 700;
  }
  .open .chip {
    border-color: var(--gold);
    color: var(--gold);
  }
  .def {
    flex-basis: 100%;
    padding: var(--space-2) var(--space-3);
    border-left: 0;
    border-radius: var(--radius);
    background: var(--iron-1);
    color: var(--bone);
    font-family: var(--font-prose);
    font-size: var(--text-sm);
    line-height: 1.5;
  }
</style>
