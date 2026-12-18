<script lang="ts">
  import { STAT_KEYS, type Stats } from '../../lib/data/types';
  import { resolveSheet, type ArmyUnit } from '../../lib/domain/army';
  import {
    adjust,
    baseStats,
    effectiveOS,
    effectiveStats,
    modelProfiles,
    setPriority,
    setWound,
    toggle,
    type Counter,
    type Flag,
    type GameState,
  } from '../../lib/domain/battle';
  import { phaseById } from '../../lib/domain/phases';
  import Badge from '../../lib/ui/Badge.svelte';
  import Icon from '../../lib/ui/Icon.svelte';
  import StatTable from '../../lib/ui/StatTable.svelte';
  import Stepper from '../../lib/ui/Stepper.svelte';
  import { codex, unitName } from './game.svelte';

  let {
    game,
    unit,
    order,
    onchange,
  }: { game: GameState; unit: ArmyUnit; order: number | null; onchange: (g: GameState) => void } = $props();

  const st = $derived(game.units[unit.uid]);
  const sheet = $derived(resolveSheet(unit, codex).sheet);
  const phase = $derived(phaseById(game.phase));
  const profiles = $derived(modelProfiles(unit));
  const name = $derived(unitName(unit));
  let expanded = $state(false);
  let choosingPriority = $state(false);
  const showPriorityChips = $derived(game.phase === 'priority' || choosingPriority);

  /** One stat row per profile still alive; values that differ from the printed datasheet are marked. */
  const rows = $derived.by(() => {
    const alive = [...new Set(profiles.filter((_, i) => (st.wounds[i] ?? 0) > 0))];
    const list = alive.length ? alive : [...new Set(profiles)];
    return list.map((p) => {
      const stats = effectiveStats(unit, p, st, codex);
      const printed = sheet.models.find((m) => m.name === p) ?? sheet.models[0];
      const changed = STAT_KEYS.filter((k) => stats[k] !== printed[k]) as (keyof Stats)[];
      return { name: p, stats, changed };
    });
  });

  const COUNTERS: { key: Counter; label: string }[] = [
    { key: 'rattled', label: 'Rattled' },
    { key: 'broken', label: 'Broken' },
    { key: 'suppressionTokens', label: 'Supp. tokens' },
    { key: 'suppressed', label: 'Suppressed' },
  ];
  const FLAGS: { key: Flag; label: string }[] = [
    { key: 'advanced', label: 'Advanced' },
    { key: 'engaged', label: 'Engaged' },
    { key: 'regrouping', label: 'Regrouping' },
    { key: 'reserve', label: 'Reserve' },
    { key: 'embarked', label: 'Embarked' },
  ];

  // Tap a model to remove a wound; long-press (or right-click) to restore one.
  let pressTimer: ReturnType<typeof setTimeout> | null = null;
  let longPressed = false;
  const maxW = (p: string) => baseStats(unit, p, codex).w;
  function down(i: number) {
    longPressed = false;
    pressTimer = setTimeout(() => {
      longPressed = true;
      onchange(setWound(game, unit.uid, i, st.wounds[i] + 1, codex));
    }, 500);
  }
  function up() {
    if (pressTimer) clearTimeout(pressTimer);
    pressTimer = null;
  }
  function tap(i: number) {
    if (longPressed) {
      longPressed = false;
      return;
    }
    onchange(setWound(game, unit.uid, i, st.wounds[i] - 1, codex));
  }
  const roll = () => onchange(setPriority(game, unit.uid, 1 + Math.floor(Math.random() * 10)));
</script>

<article class="card" class:destroyed={st.destroyed} aria-label={name}>
  <header>
    {#if phase.stat}
      <span class="order" class:none={order === null} data-testid="order" title="Activation order">{order ?? '–'}</span>
    {/if}
    <div class="title">
      <h2>{name}</h2>
      <span class="meta">OS {effectiveOS(unit, st, codex)}{#if st.priority !== null} · Priority {st.priority}{/if}</span>
    </div>
    {#if st.destroyed}
      <button type="button" class="btn btn-quiet" aria-expanded={expanded} onclick={() => (expanded = !expanded)}>
        {expanded ? 'Hide' : 'Show'}
      </button>
    {:else if game.phase !== 'priority'}
      <button type="button" class="btn small set-priority" aria-expanded={choosingPriority} onclick={() => (choosingPriority = !choosingPriority)}>
        <Icon name="dice" size={18} />Set priority
      </button>
    {/if}
  </header>

  {#if st.destroyed || st.shattered}
    <div class="badges">
      {#if st.destroyed}<Badge kind="warn" text="Destroyed" />{/if}
      {#if st.shattered}<Badge kind="warn" text="Shattered" />{/if}
    </div>
  {/if}

  {#if !st.destroyed || expanded}
    {#if showPriorityChips && !st.destroyed}
      <div class="priority" role="group" aria-label="Priority for {name}">
        {#each Array.from({ length: 10 }, (_, i) => i + 1) as n (n)}
          <button
            type="button"
            class:on={st.priority === n}
            aria-label="Priority {n}"
            aria-pressed={st.priority === n}
            onclick={() => {
              onchange(setPriority(game, unit.uid, n));
              choosingPriority = false;
            }}>{n}</button
          >
        {/each}
        <button type="button" class="roll" aria-label="Roll priority" onclick={roll}><Icon name="dice" size={20} /></button>
      </div>
    {/if}

    <StatTable {rows} />

    <div class="wounds" aria-label="Wounds">
      {#each profiles as p, i (i)}
        <button
          type="button"
          class="model"
          class:dead={st.wounds[i] === 0}
          aria-label="{p} {i + 1}: {st.wounds[i]} of {maxW(p)} wounds"
          onpointerdown={() => down(i)}
          onpointerup={up}
          onpointerleave={up}
          onpointercancel={up}
          oncontextmenu={(e) => {
            e.preventDefault();
            up();
            // Android fires contextmenu on a long press too: heal only if the hold timer has not already.
            if (longPressed) return;
            longPressed = true;
            onchange(setWound(game, unit.uid, i, st.wounds[i] + 1, codex));
          }}
          onclick={() => tap(i)}
        >
          {#each Array.from({ length: maxW(p) }, (_, w) => w) as w (w)}
            <span class="pip" class:full={w < st.wounds[i]}></span>
          {/each}
        </button>
      {/each}
    </div>

    <div class="counters">
      {#each COUNTERS as c (c.key)}
        <Stepper
          compact
          label={c.label}
          value={st[c.key]}
          tone={c.key === 'broken' || c.key === 'suppressed' ? 'warn' : 'plain'}
          onchange={(v) => onchange(adjust(game, unit.uid, c.key, v - st[c.key], codex))}
        />
      {/each}
    </div>

    <div class="flags">
      {#each FLAGS as f (f.key)}
        <button type="button" class="flag" class:on={st[f.key]} aria-pressed={st[f.key]} onclick={() => onchange(toggle(game, unit.uid, f.key))}>
          {f.label}
        </button>
      {/each}
    </div>
  {/if}
</article>

<style>
  .card {
    display: grid;
    gap: var(--space-3);
    margin: 0 var(--space-3);
    padding: var(--space-3);
    border: 1px solid var(--iron-line);
    border-radius: var(--radius);
    background: var(--iron-2);
    box-shadow: var(--shadow-plate);
  }
  .card.destroyed {
    background: var(--iron-1);
    opacity: 0.8;
  }
  header {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }
  .order {
    display: grid;
    flex: none;
    place-items: center;
    width: 48px;
    height: 48px;
    border: 1px solid var(--gold);
    border-radius: var(--radius);
    color: var(--gold);
    font-size: var(--text-xl);
    font-weight: 800;
  }
  .order.none {
    border-color: var(--iron-line);
    color: var(--bone-faint);
  }
  .title {
    flex: 1;
    min-width: 0;
  }
  h2 {
    font-family: var(--font-ui);
    font-size: var(--text-lg);
    font-weight: 800;
    line-height: 1.2;
    overflow-wrap: anywhere;
  }
  .meta {
    color: var(--bone-muted);
    font-size: var(--text-sm);
  }
  .small {
    flex: none;
    min-height: var(--tap);
    padding: 0 var(--space-3);
    font-size: var(--text-sm);
  }
  .badges {
    display: flex;
    gap: var(--space-2);
  }
  .priority {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: var(--space-1);
  }
  .priority button {
    min-height: var(--tap);
    border: 1px solid var(--iron-line);
    border-radius: var(--radius);
    background: var(--iron-1);
    color: var(--bone);
    font-size: var(--text-md);
    font-weight: 800;
  }
  .priority button.on {
    border-color: var(--gold);
    background: var(--gold);
    color: var(--iron-0);
  }
  .priority .roll {
    display: grid;
    place-items: center;
    color: var(--gold);
  }
  .wounds {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .model {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    min-width: var(--tap);
    min-height: var(--tap);
    padding: var(--space-2);
    border: 1px solid var(--iron-line);
    border-radius: var(--radius);
    background: var(--iron-1);
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }
  .model.dead {
    border-style: dashed;
  }
  .pip {
    width: 12px;
    height: 12px;
    border: 1.5px solid var(--crimson-text);
    border-radius: 50%;
  }
  .pip.full {
    background: var(--crimson);
    border-color: var(--crimson);
  }
  .counters {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: var(--space-2);
  }
  .flags {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .flag {
    min-height: var(--tap);
    padding: 0 var(--space-3);
    border: 1px solid var(--iron-line);
    border-radius: 999px;
    background: none;
    color: var(--bone-muted);
    font-size: var(--text-sm);
    font-weight: 700;
  }
  .flag.on {
    border-color: var(--gold);
    background: var(--iron-3);
    color: var(--gold);
  }
</style>
