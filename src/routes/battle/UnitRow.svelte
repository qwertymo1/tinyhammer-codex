<script lang="ts">
  import type { ArmyUnit } from '../../lib/domain/army';
  import { wargear } from '../../lib/domain/attacks';
  import { baseStats, modelProfiles, type Counter, type GameState } from '../../lib/domain/battle';
  import { href } from '../../lib/router';
  import Icon from '../../lib/ui/Icon.svelte';
  import { codex, COUNTER_NAMES, FLAG_NAMES, unitName } from './game.svelte';

  /** One unit on the battle list: what is left of it, what it carries and what is wrong with it. */
  let { game, unit }: { game: GameState; unit: ArmyUnit } = $props();
  const st = $derived(game.units[unit.uid]);
  const left = $derived(st.wounds.reduce((a, b) => a + b, 0));
  const full = $derived(modelProfiles(unit).reduce((a, p) => a + baseStats(unit, p, codex).w, 0));
  const alive = $derived(st.wounds.filter((w) => w > 0).length);
  const gear = $derived(wargear(unit, st, codex));
  const trouble = $derived([
    ...(st.shattered ? ['Shattered'] : []),
    ...(['broken', 'suppressed', 'rattled', 'suppressionTokens'] as Counter[]).filter((k) => st[k] > 0).map((k) => `${COUNTER_NAMES[k]} ${st[k]}`),
  ]);
  const states = $derived((Object.keys(FLAG_NAMES) as (keyof typeof FLAG_NAMES)[]).filter((k) => st[k]).map((k) => FLAG_NAMES[k]));
</script>

<a href={href('battle', game.id, 'unit', unit.uid)} class="px-plate" class:destroyed={st.destroyed} aria-label="{unitName(unit)}, {left} of {full} wounds">
  <span class="main">
    <span class="name">{unitName(unit)}</span>
    {#if gear.length}<span class="gear">{gear.join(', ')}</span>{/if}
    {#if st.destroyed || trouble.length || states.length || st.priority !== null}
      <span class="tags">
        {#if st.destroyed}<span class="bad">Destroyed</span>{:else}
          {#each trouble as t (t)}<span class="bad">{t}</span>{/each}
          {#each states as t (t)}<span>{t}</span>{/each}
          {#if st.priority !== null}<span class="gold">Priority {st.priority}</span>{/if}
        {/if}
      </span>
    {/if}
  </span>
  <span class="left" class:hurt={left < full}>
    <span class="w">{left}<small>/{full}</small></span>
    <span class="of">{st.wounds.length > 1 ? `${alive} of ${st.wounds.length} models` : 'wounds'}</span>
  </span>
  <Icon name="chevron" size={18} />
</a>

<style>
  a {
    display: grid;
    grid-template-columns: 1fr auto auto;
    align-items: center;
    gap: var(--space-3);
    margin: 0 var(--space-3);
    padding: var(--space-1) var(--space-2);
    background-color: var(--iron-2);
    color: var(--bone);
    text-decoration: none;
  }
  a:active {
    background-color: var(--iron-3);
  }
  .main {
    display: grid;
    gap: 2px;
    min-width: 0;
  }
  .name {
    font-size: var(--text-lg);
    font-weight: 800;
    line-height: 1.2;
    overflow-wrap: anywhere;
  }
  .gear {
    display: -webkit-box;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    color: var(--bone-muted);
    font-size: var(--text-sm);
    line-height: 1.35;
  }
  .tags {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-3);
    font-size: var(--text-sm);
    font-weight: 700;
  }
  .bad {
    color: var(--crimson-text);
  }
  .gold {
    color: var(--gold);
  }
  .left {
    display: grid;
    justify-items: end;
    text-align: right;
  }
  .w {
    font-size: var(--text-xl);
    font-weight: 800;
    line-height: 1.1;
  }
  .hurt .w {
    color: var(--crimson-text);
  }
  small,
  .of {
    color: var(--bone-muted);
    font-size: var(--text-xs);
  }
  .destroyed {
    background-color: var(--iron-1);
  }
  .destroyed .name,
  .destroyed .w {
    color: var(--bone-faint);
  }
</style>
