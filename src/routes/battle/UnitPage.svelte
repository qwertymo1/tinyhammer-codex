<script lang="ts">
  import { STAT_KEYS } from '../../lib/data/types';
  import { resolveSheet } from '../../lib/domain/army';
  import { attackLines, gearRule, meleeBonus } from '../../lib/domain/attacks';
  import {
    adjust,
    effectiveOS,
    effectiveStats,
    modelProfiles,
    setPriority,
    setWound,
    toggle,
    turnOrder,
    type GameState,
  } from '../../lib/domain/battle';
  import { href } from '../../lib/router';
  import Badge from '../../lib/ui/Badge.svelte';
  import { signed } from '../../lib/ui/format';
  import Header from '../../lib/ui/Header.svelte';
  import RichText from '../../lib/ui/RichText.svelte';
  import StatTable from '../../lib/ui/StatTable.svelte';
  import Stepper from '../../lib/ui/Stepper.svelte';
  import { codexUi } from '../codex/state.svelte';
  import AttackList from './AttackList.svelte';
  import BattleTools from './BattleTools.svelte';
  import { codex, commit, COUNTER_NAMES, findGame, FLAG_NAMES, unitName } from './game.svelte';
  import Markers from './Markers.svelte';
  import PriorityPicker from './PriorityPicker.svelte';
  import WoundTiles from './WoundTiles.svelte';

  /** Everything needed to play one unit: what it is, what is left of it, what it does and what it rolls. */
  let { gameId, uid }: { gameId: string; uid: string } = $props();

  const game = $derived(findGame(gameId));
  const unit = $derived(game?.army.units.find((u) => u.uid === uid));
  const st = $derived(game?.units[uid]);
  const name = $derived(unit ? unitName(unit) : 'Unit not found');
  const resolved = $derived(unit ? resolveSheet(unit, codex) : undefined);

  /** Model types still alive (all of them once the unit is destroyed, so its sheet still reads). */
  const living = $derived.by(() => {
    if (!unit || !st) return [];
    const all = modelProfiles(unit);
    const alive = all.filter((_, i) => (st.wounds[i] ?? 0) > 0);
    return [...new Set(alive.length ? alive : all)];
  });
  const rows = $derived.by(() => {
    if (!unit || !st || !resolved) return [];
    return living.map((p) => {
      const stats = effectiveStats(unit, p, st, codex);
      const printed = resolved.sheet.models.find((m) => m.name === p) ?? resolved.sheet.models[0];
      return { name: p, stats, changed: STAT_KEYS.filter((k) => stats[k] !== printed[k]) };
    });
  });
  const attacks = $derived(unit && st ? attackLines(unit, st, codex, codexUi.t) : { ranged: [], melee: [], other: [] });
  const bonus = $derived(unit && st ? meleeBonus(unit, st, codex) : []);
  const bonusNote = $derived(
    bonus.length
      ? `Each model adds its A bonus to one melee weapon, never an Unwieldy one: ${bonus.map((b) => (living.length > 1 ? `${b.profile} ${signed(b.a)}` : signed(b.a))).join(', ')}.`
      : undefined,
  );
  const abilities = $derived((resolved?.sheet.abilities ?? []).filter((a) => !a.appliesTo?.length || a.appliesTo.some((p) => living.includes(p))));
  const upgrades = $derived(
    (resolved?.sheet.upgrades ?? []).filter((u) => unit?.upgrades.some((x) => x.upgradeId === u.id && x.count > 0)),
  );
  const order = $derived(unit && st ? turnOrder(unit, st, codex) : null);

  let choosing = $state(false);

  const change = (next: GameState, label: string) => {
    if (game) commit(game, next, `${label} · ${name}`);
  };
</script>

<Header title={name} back={href('battle', gameId)} />

{#if game && unit && st && resolved}
  <article class="page" aria-label={name}>
    {#if st.destroyed}<p class="destroyed">Destroyed. Give a wound back, or use Undo, to return it to the fight.</p>{/if}
    {#if st.shattered}
      <div class="destroyed shattered">
        <p>Shattered. It can only Regroup, and counts one extra Broken marker for the rest of the game.</p>
        <button type="button" class="btn" onclick={() => change(toggle(game, uid, 'shattered'), 'Not Shattered')}>Not Shattered</button>
      </div>
    {/if}

    <StatTable {rows} />
    <p class="facts"><span>OS {effectiveOS(unit, st, codex)}</span><span class="hint">Gold values are changed by markers or the GM.</span></p>

    <details class="order" bind:open={choosing}>
      <summary>
        {#if order}
          <span>Priority {st.priority}</span>
          <span class="numbers" data-testid="order">Move {order.move} · Shoot {order.shoot} · Fight {order.charge}</span>
        {:else}
          <span>Priority</span><span class="hint">Not rolled this turn</span>
        {/if}
      </summary>
      <div class="picker">
        <PriorityPicker {name} value={st.priority} onpick={(v) => {
            change(setPriority(game, uid, v), v === null ? 'Priority cleared' : `Priority ${v}`);
            choosing = v === null;
          }} />
        <p class="hint">Move is also the Leader number, Shoot the Command number and Fight the Charge number.</p>
      </div>
    </details>

    <section>
      <h2>Wounds</h2>
      <WoundTiles {unit} {st} onset={(i, w, delta) => change(setWound(game, uid, i, w, codex), `${signed(delta)} wound`)} />
    </section>

    {#if attacks.ranged.length || attacks.melee.length}
      <section class="target">
        <Stepper label="Target Toughness" value={codexUi.t} min={1} max={20} onchange={(v) => (codexUi.t = v)} />
        <p class="hint">Hit counts this unit's Broken and Suppressed markers. Add cover, range, Advancing and weapon rules yourself.</p>
      </section>
      {#if attacks.ranged.length}<AttackList title="Shooting" lines={attacks.ranged} />{/if}
      {#if attacks.melee.length}<AttackList title="Melee" lines={attacks.melee} note={bonusNote} />{/if}
    {/if}

    {#if attacks.other.length}
      <section>
        <h2>Other gear</h2>
        <ul class="defs">
          {#each attacks.other as g (g)}
            {@const rule = gearRule(g, codex)}
            <li><strong>{g}</strong>{#if rule}<RichText md={rule} />{:else}<p class="hint">Not defined in the rules. <Badge /></p>{/if}</li>
          {/each}
        </ul>
      </section>
    {/if}

    {#if abilities.length || upgrades.length}
      <section>
        <h2>Abilities</h2>
        <ul class="defs">
          {#each upgrades as u (u.id)}
            <li><strong>{u.name}</strong>{#if u.text}<RichText md={u.text} />{/if}</li>
          {/each}
          <!-- Keyed by position: an ability can repeat for different profiles. -->
          {#each abilities as a, i (i)}
            <li>
              <strong>{a.name}</strong>
              <RichText md={a.text} />
              {#if a.appliesTo?.length && living.length > 1}<p class="hint">{a.appliesTo.join(', ')}</p>{/if}
            </li>
          {/each}
        </ul>
      </section>
    {/if}

    <section>
      <h2>Markers</h2>
      <Markers
        {st}
        onadjust={(c, d) => change(adjust(game, uid, c, d, codex), `${signed(d)} ${COUNTER_NAMES[c]}`)}
        ontoggle={(f) => change(toggle(game, uid, f), `${FLAG_NAMES[f as keyof typeof FLAG_NAMES]} ${st[f] ? 'off' : 'on'}`)}
      />
    </section>
  </article>

  <BattleTools {game} />
{:else}
  <p class="missing">This unit is not in the game. <a href={href('battle')}>All games</a></p>
{/if}

<style>
  .page {
    display: grid;
    gap: var(--space-4);
    padding: var(--space-3) var(--space-3) var(--space-4);
  }
  section {
    display: grid;
    gap: var(--space-2);
  }
  h2 {
    padding-bottom: var(--space-1);
    border-bottom: 1px solid var(--gold-dim);
    color: var(--gold);
    font-size: var(--text-xs);
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }
  .destroyed {
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--crimson);
    border-radius: var(--radius);
    background: var(--iron-2);
    color: var(--crimson-text);
    font-weight: 700;
  }
  .shattered {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
  }
  .shattered .btn {
    flex: none;
  }
  .facts {
    display: flex;
    justify-content: space-between;
    gap: var(--space-3);
    margin-top: calc(-1 * var(--space-2));
    padding: 0 var(--space-1);
    font-size: var(--text-sm);
    font-weight: 700;
  }
  .hint {
    color: var(--bone-muted);
    font-size: var(--text-sm);
    font-weight: 500;
    line-height: 1.4;
  }
  summary {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0 var(--space-3);
    min-height: var(--tap);
    padding: var(--space-1) var(--space-3);
    border: 1px solid var(--iron-line);
    border-radius: var(--radius);
    background: var(--iron-2);
    font-weight: 800;
    cursor: pointer;
  }
  .numbers {
    color: var(--gold);
  }
  .picker {
    display: grid;
    gap: var(--space-2);
    padding-top: var(--space-2);
  }
  .defs {
    display: grid;
    gap: var(--space-3);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .missing {
    padding: var(--space-5) var(--space-4);
    color: var(--bone-muted);
  }
</style>
