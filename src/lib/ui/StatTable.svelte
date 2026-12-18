<script lang="ts">
  import { STAT_KEYS, type Stats } from '../data/types';
  import { inches, signed, target } from './format';

  export interface StatRow {
    name: string;
    stats: Stats;
    note?: string;
    /** Stats that differ from the codex value (GM change or battle effect), drawn in gold. */
    changed?: (keyof Stats)[];
  }

  let { rows }: { rows: StatRow[] } = $props();

  const LABEL: Record<keyof Stats, string> = {
    m: 'M', adv: 'Adv', sr: 'SR', cr: 'CR', sv: 'Sv', a: 'A', s: 'S', t: 'T', w: 'W', ld: 'Ld', cmd: 'Cmd', int: 'Int',
  };
  const show = (k: keyof Stats, v: number) =>
    k === 'm' || k === 'adv' ? inches(v) : k === 'sr' || k === 'cr' || k === 'sv' ? target(v) : k === 'a' ? signed(v) : String(v);
</script>

<div class="table" role="table" aria-label="Model characteristics">
  <div class="row head" role="row">
    {#each STAT_KEYS as k (k)}<span role="columnheader">{LABEL[k]}</span>{/each}
  </div>
  {#each rows as r (r.name)}
    <div class="name" role="row">
      <span role="rowheader">{r.name}</span>{#if r.note}<span class="note">{r.note}</span>{/if}
    </div>
    <div class="row" role="row">
      {#each STAT_KEYS as k (k)}
        <span role="cell" class:changed={r.changed?.includes(k)} aria-label="{LABEL[k]} {show(k, r.stats[k])}">{show(k, r.stats[k])}</span>
      {/each}
    </div>
  {/each}
</div>

<style>
  .table {
    border: 1px solid var(--iron-line);
    border-radius: var(--radius);
    background: var(--iron-2);
    overflow-x: auto;
  }
  .row {
    display: grid;
    grid-template-columns: repeat(12, minmax(26px, 1fr));
    min-width: 330px;
    padding: 0 var(--space-1);
  }
  .row span {
    padding: var(--space-1) 0 var(--space-2);
    text-align: center;
    font-size: var(--text-sm);
    font-weight: 700;
  }
  .head {
    border-bottom: 1px solid var(--iron-line);
  }
  .head span {
    padding: var(--space-2) 0 var(--space-1);
    color: var(--bone-faint);
    font-size: 0.6875rem;
    font-weight: 800;
    letter-spacing: 0.03em;
    text-transform: uppercase;
  }
  .name {
    display: flex;
    justify-content: space-between;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3) 0;
    font-weight: 800;
  }
  .name + .row,
  .row + .name {
    border-top: 0;
  }
  .row:not(.head) + .name {
    border-top: 1px solid var(--iron-line);
  }
  .note {
    color: var(--bone-muted);
    font-weight: 500;
    font-size: var(--text-sm);
    white-space: nowrap;
  }
  .changed {
    color: var(--gold);
  }
</style>
