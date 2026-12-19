<script lang="ts">
  import type { Weapon } from '../data/types';
  import { codex } from '../data/active.svelte';
  import { weaponCost } from '../domain/points';
  import AbilityChip from './AbilityChip.svelte';
  import { signed, twinAttacks } from './format';

  /** A weapon's cost and every profile, with tappable abilities. */
  let {
    weapon,
    twinLinked = false,
    twin = false,
    quad = false,
  }: { weapon: Weapon; twinLinked?: boolean; twin?: boolean; quad?: boolean } = $props();
  const prefix = $derived(quad ? 'Quad ' : twin ? 'Twin ' : twinLinked ? 'Twin-Linked ' : '');
  /** Twin and Quad fire twice the shots (Quad: the twin-linked profile, GM). */
  const doubled = $derived(twin || quad);
  const cost = $derived(weaponCost(prefix + weapon.name, codex));
  const tl = $derived(weaponCost('Twin-Linked ' + weapon.name, codex));
</script>

<div class="card">
  <p class="cost">
    {#if cost === null}No points cost listed{:else}{cost} pts{quad
        ? ' (quad: twin-linked, double shots)'
        : twin
          ? ' (twin: double shots)'
          : twinLinked
            ? ' (twin-linked)'
            : ''}{/if}
    {#if !twinLinked && !twin && !quad && weapon.cost !== null}<span class="tl">Twin-linked {tl} pts</span>{/if}
  </p>
  {#if weapon.note}<p class="note">{weapon.note}</p>{/if}
  {#each weapon.profiles as p (p.name)}
    <section class="profile">
      {#if weapon.profiles.length > 1}<h3>{p.name}</h3>{/if}
      <dl class="stats">
        <div><dt>Range</dt><dd>{p.range}</dd></div>
        <div><dt>A</dt><dd>{doubled && p.type !== 'Melee' ? twinAttacks(p.attacks) : p.attacks}</dd></div>
        <div><dt>Type</dt><dd>{p.type}</dd></div>
        <div><dt>Hit</dt><dd>{signed(p.hit)}</dd></div>
        <div><dt>AP</dt><dd>{signed(p.ap)}</dd></div>
        <div><dt>S</dt><dd>{p.s}</dd></div>
        <div><dt>D</dt><dd>{p.d}</dd></div>
      </dl>
      {#if p.abilities.length}
        <div class="abilities">
          {#each p.abilities as a (a)}<AbilityChip text={a} />{/each}
        </div>
      {/if}
    </section>
  {/each}
</div>

<style>
  .card {
    display: grid;
    gap: var(--space-4);
  }
  .cost {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: var(--space-3);
    color: var(--gold);
    font-size: var(--text-lg);
    font-weight: 800;
  }
  .tl {
    color: var(--bone-muted);
    font-size: var(--text-sm);
    font-weight: 500;
  }
  .note {
    color: var(--bone-muted);
    font-family: var(--font-prose);
    font-style: italic;
  }
  .profile {
    display: grid;
    gap: var(--space-3);
  }
  h3 {
    font-size: var(--text-md);
    font-weight: 800;
  }
  .stats {
    display: grid;
    grid-template-columns: 1.3fr 0.8fr 1.6fr 0.9fr 0.8fr 0.9fr 0.8fr;
    margin: 0;
    border: 1px solid var(--iron-line);
    border-radius: var(--radius);
    overflow: hidden;
  }
  .stats div {
    padding: var(--space-2) 2px;
    text-align: center;
  }
  .stats div + div {
    border-left: 1px solid var(--iron-line);
  }
  dt {
    color: var(--bone-faint);
    font-size: var(--text-xs);
    font-weight: 800;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  dd {
    margin: 2px 0 0;
    font-size: var(--text-md);
    font-weight: 700;
  }
  .abilities {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
</style>
