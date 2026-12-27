<script lang="ts">
  import type { AttackLine } from '../../lib/domain/attacks';
  import AbilityChip from '../../lib/ui/AbilityChip.svelte';
  import { signed } from '../../lib/ui/format';
  import { openChart } from './game.svelte';

  /** Weapons with the rolls they need now. A Wound number opens the chart on its Strength. */
  let { title, lines, note }: { title: string; lines: AttackLine[]; note?: string } = $props();
  const roll = (n: number | null) => (n === null ? '–' : `${n}+`);
  const gold = (l: AttackLine, k: AttackLine['changed'][number]) => l.changed.includes(k);
</script>

<section>
  <div class="head">
    <h2>{title}</h2>
    <span>Hit</span>
    <span>Wound</span>
  </div>
  {#if note}<p class="note">{note}</p>{/if}
  <ul>
    {#each lines as l (l.key)}
      <li aria-label={l.name}>
        <div class="top">
          <div class="name">
            {#if l.count > 1}<span class="count">{l.count}×</span>{/if}
            {l.name}{#if l.profile}<span class="sub">{l.profile}</span>{/if}
            {#if l.who}<span class="sub">{l.who}</span>{/if}
          </div>
          <span class="roll" class:changed={gold(l, 'hit')} aria-label="Hit on {l.hit === null ? 'nothing' : roll(l.hit)}">{roll(l.hit)}</span>
          <button type="button" class="roll" aria-label="Wound on {l.s === null ? 'an unknown roll' : l.wound === null ? 'nothing' : roll(l.wound)}: open the wound chart" onclick={() => openChart(l.s)}>{l.s === null ? '?' : roll(l.wound)}</button>
        </div>
        <dl>
          <div><dt>Range</dt><dd class:changed={gold(l, 'range')}>{l.range}</dd></div>
          <div><dt>A</dt><dd class:changed={gold(l, 'attacks')}>{l.attacks}</dd></div>
          <div><dt>S</dt><dd class:changed={gold(l, 's')}>{l.s ?? l.printedS}</dd></div>
          <div><dt>AP</dt><dd class:changed={gold(l, 'ap')}>{signed(l.ap)}</dd></div>
          <div><dt>D</dt><dd class:changed={gold(l, 'd')}>{l.d}</dd></div>
          <div><dd class="type">{l.type}</dd></div>
        </dl>
        {#if l.abilities.length}
          <div class="chips">{#each l.abilities as a (a)}<AbilityChip text={a} />{/each}</div>
        {/if}
      </li>
    {/each}
  </ul>
</section>

<style>
  .head,
  .top {
    display: grid;
    grid-template-columns: 1fr 3.25rem 3.25rem;
    align-items: center;
    column-gap: var(--space-2);
  }
  .head {
    padding-bottom: var(--space-1);
    border-bottom: 1px solid var(--gold-dim);
    color: var(--bone-muted);
    font-size: var(--text-xs);
    font-weight: 800;
    text-align: center;
  }
  h2 {
    color: var(--gold);
    font-size: var(--text-xs);
    font-weight: 800;
    letter-spacing: 0.12em;
    text-align: left;
    text-transform: uppercase;
  }
  .note {
    padding-top: var(--space-2);
    color: var(--bone-muted);
    font-size: var(--text-sm);
    line-height: 1.4;
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: grid;
    gap: var(--space-1);
    padding: var(--space-2) 0 var(--space-3);
    border-bottom: 1px solid var(--iron-line);
  }
  .name {
    font-weight: 800;
    line-height: 1.25;
  }
  .count {
    color: var(--bone-muted);
  }
  .sub {
    display: block;
    color: var(--bone-muted);
    font-size: var(--text-sm);
    font-weight: 500;
  }
  .roll {
    display: grid;
    place-items: center;
    min-height: var(--tap);
    padding: 0;
    border: 0;
    background: none;
    color: var(--bone);
    font-size: var(--text-xl);
    font-weight: 800;
  }
  button.roll {
    border: 1px solid var(--iron-line);
    border-radius: var(--radius);
    background: var(--iron-3);
  }
  button.roll:active {
    background: var(--iron-4);
  }
  dl {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-3);
    margin: 0;
    font-size: var(--text-sm);
  }
  dl div {
    display: flex;
    gap: var(--space-1);
  }
  dt {
    color: var(--bone-faint);
    font-weight: 700;
  }
  dd {
    margin: 0;
    font-weight: 700;
  }
  .type {
    color: var(--bone-muted);
    font-weight: 500;
  }
  .changed {
    color: var(--gold);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    padding-top: var(--space-1);
  }
</style>
