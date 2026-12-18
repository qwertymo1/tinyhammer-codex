<script lang="ts">
  import { href } from '../router';
  import Icon from './Icon.svelte';

  /** "unclear" links to Questions for the GM; "gm" marks a GM override; "warn" flags a problem; "info" is neutral. */
  let { kind = 'unclear', text }: { kind?: 'unclear' | 'gm' | 'warn' | 'info'; text?: string } = $props();
  const label = $derived(text ?? (kind === 'unclear' ? 'Unclear in source' : kind === 'gm' ? 'GM change' : ''));
</script>

{#if kind === 'unclear'}
  <a class="badge unclear" href={href('codex', 'questions')}><Icon name="alert" size={14} />{label}</a>
{:else}
  <span class="badge {kind}">{label}</span>
{/if}

<style>
  .badge {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 1px 7px;
    border: 1px solid currentColor;
    border-radius: 999px;
    font-family: var(--font-ui);
    font-size: var(--text-xs);
    font-weight: 700;
    line-height: 1.4;
    letter-spacing: 0.02em;
    white-space: nowrap;
    text-decoration: none;
    vertical-align: middle;
  }
  .unclear {
    color: var(--crimson-text);
  }
  :global(.leaf) .unclear {
    color: var(--crimson);
  }
  .gm {
    color: var(--gold);
  }
  .warn {
    color: var(--crimson-text);
  }
  .info {
    color: var(--bone-muted);
  }
</style>
