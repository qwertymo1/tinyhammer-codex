<script lang="ts">
  import { untrack } from 'svelte';
  import type { Counter, Flag, UnitState } from '../../lib/domain/battle';
  import Stepper from '../../lib/ui/Stepper.svelte';
  import { COUNTER_NAMES, FLAG_NAMES } from './game.svelte';

  /** Broken and Suppressed up front; tokens and states behind More, which names any that are set. */
  let { st, onadjust, ontoggle }: { st: UnitState; onadjust: (c: Counter, delta: number) => void; ontoggle: (f: Flag) => void } = $props();

  const MAIN: Counter[] = ['broken', 'suppressed'];
  const TOKENS: Counter[] = ['rattled', 'suppressionTokens'];
  const FLAGS = Object.keys(FLAG_NAMES) as (keyof typeof FLAG_NAMES)[];
  const set = $derived([
    ...TOKENS.filter((k) => st[k] > 0).map((k) => `${COUNTER_NAMES[k]} ${st[k]}`),
    ...FLAGS.filter((k) => st[k]).map((k) => FLAG_NAMES[k]),
  ]);
  /** Starts open when it holds something, such as tokens New turn asked to have tested. */
  let more = $state(untrack(() => set.length > 0));
</script>

{#snippet counter(k: Counter)}
  <Stepper compact label={COUNTER_NAMES[k]} value={st[k]} tone={MAIN.includes(k) ? 'warn' : 'plain'} onchange={(v) => onadjust(k, v - st[k])} />
{/snippet}

<div class="markers">
  <div class="pair">{#each MAIN as k (k)}{@render counter(k)}{/each}</div>
  <p>Each Broken makes SR, CR and OS 1 worse. Each Suppressed makes M, SR and CR 1 worse.</p>
  <details bind:open={more}>
    <summary>More{#if set.length}<span>{set.join(' · ')}</span>{/if}</summary>
    <div class="pair">{#each TOKENS as k (k)}{@render counter(k)}{/each}</div>
    <div class="flags">
      {#each FLAGS as f (f)}
        <button type="button" class:on={st[f]} aria-pressed={st[f]} onclick={() => ontoggle(f)}>{FLAG_NAMES[f]}</button>
      {/each}
    </div>
  </details>
</div>

<style>
  .markers,
  details[open] {
    display: grid;
    gap: var(--space-2);
  }
  .pair {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-2);
  }
  p {
    color: var(--bone-muted);
    font-size: var(--text-sm);
    line-height: 1.4;
  }
  summary {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: var(--tap);
    padding: 0 var(--space-3);
    border: 1px solid var(--iron-line);
    border-radius: var(--radius);
    font-weight: 700;
    cursor: pointer;
  }
  summary span {
    color: var(--gold);
    font-size: var(--text-sm);
  }
  details .pair {
    margin-top: var(--space-2);
  }
  .flags {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    margin-top: var(--space-2);
  }
  .flags button {
    min-height: var(--tap);
    padding: 0 var(--space-3);
    border: 1px solid var(--iron-line);
    border-radius: 999px;
    background: none;
    color: var(--bone-muted);
    font-size: var(--text-sm);
    font-weight: 700;
  }
  .flags .on {
    border-color: var(--gold);
    background: var(--iron-3);
    color: var(--gold);
  }
</style>
