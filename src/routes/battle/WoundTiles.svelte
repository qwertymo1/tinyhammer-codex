<script lang="ts">
  import type { ArmyUnit } from '../../lib/domain/army';
  import { baseStats, type UnitState } from '../../lib/domain/battle';
  import Icon from '../../lib/ui/Icon.svelte';
  import { codex } from './game.svelte';

  /** Every model with its own minus and plus, so any wound can be put back where it came from. */
  let { unit, st, onset }: { unit: ArmyUnit; st: UnitState; onset: (model: number, wounds: number, delta: number) => void } = $props();

  const groups = $derived.by(() => {
    let at = 0;
    return unit.groups.map((g) => {
      const alike = unit.groups.filter((x) => x.profile === g.profile);
      // Models of one type with different gear are told apart by what only they carry.
      const special = alike.length > 1 ? g.loadout.filter((i) => !alike.every((x) => x.loadout.some((j) => j.name === i.name))).map((i) => i.name) : [];
      const first = at;
      at += g.count;
      return {
        profile: g.profile,
        special: special.join(', '),
        max: baseStats(unit, g.profile, codex).w,
        models: Array.from({ length: g.count }, (_, i) => first + i),
      };
    });
  });
  const single = $derived(st.wounds.length === 1);
</script>

<div class="wounds">
  {#each groups as g, gi (gi)}
    {#if groups.length > 1}
      <h3>{g.profile}{#if g.special}<span>{g.special}</span>{/if}</h3>
    {/if}
    <div class="tiles" class:single>
      {#each g.models as m, i (m)}
        {@const w = st.wounds[m] ?? 0}
        {@const who = g.models.length > 1 ? `${g.profile} ${i + 1}` : g.profile}
        <div class="tile" class:hurt={w > 0 && w < g.max} class:dead={w === 0} role="group" aria-label="{who}: {w} of {g.max} wounds">
          <button type="button" aria-label="Take a wound from {who}" disabled={w <= 0} onclick={() => onset(m, w - 1, -1)}><Icon name="minus" size={20} /></button>
          <output aria-live="polite">{#if w === 0}<span class="out">Dead</span>{:else}{w}<span class="max">/{g.max}</span>{/if}</output>
          <button type="button" aria-label="Give a wound back to {who}" disabled={w >= g.max} onclick={() => onset(m, w + 1, 1)}><Icon name="plus" size={20} /></button>
        </div>
      {/each}
    </div>
  {/each}
</div>

<style>
  .wounds {
    display: grid;
    gap: var(--space-2);
  }
  h3 {
    margin-top: var(--space-1);
    font-size: var(--text-sm);
    font-weight: 800;
  }
  h3 span {
    margin-left: var(--space-2);
    color: var(--bone-muted);
    font-weight: 500;
  }
  .tiles {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: var(--space-2);
  }
  .tiles.single {
    grid-template-columns: 1fr;
  }
  .tile {
    display: grid;
    grid-template-columns: 48px 1fr 48px;
    align-items: center;
    min-height: 48px;
    border: 1px solid var(--iron-line);
    border-radius: var(--radius);
    background: var(--iron-2);
  }
  .single .tile {
    grid-template-columns: 72px 1fr 72px;
    min-height: 64px;
  }
  .tile.hurt {
    border-color: var(--crimson);
  }
  .tile.dead {
    border-style: dashed;
    background: var(--iron-1);
  }
  button {
    display: grid;
    place-items: center;
    align-self: stretch;
    padding: 0;
    border: 0;
    background: var(--iron-3);
    color: var(--bone);
    touch-action: manipulation;
  }
  button:active:not(:disabled) {
    background: var(--iron-4);
  }
  button:disabled {
    background: none;
    color: var(--iron-4);
  }
  output {
    text-align: center;
    font-size: var(--text-lg);
    font-weight: 800;
  }
  .single output {
    font-size: 2.25rem;
    line-height: 1;
  }
  .hurt output {
    color: var(--crimson-text);
  }
  .max {
    color: var(--bone-muted);
    font-size: 0.7em;
  }
  .out {
    color: var(--bone-faint);
    font-size: var(--text-sm);
  }
</style>
