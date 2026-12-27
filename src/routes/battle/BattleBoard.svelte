<script lang="ts">
  import { adjustSp, adjustWarp, mastery, newTurn, unitsInPlay, untested, type GameState } from '../../lib/domain/battle';
  import { href } from '../../lib/router';
  import { deleteGame } from '../../lib/storage/stores.svelte';
  import { signed } from '../../lib/ui/format';
  import Header from '../../lib/ui/Header.svelte';
  import Icon from '../../lib/ui/Icon.svelte';
  import Sheet from '../../lib/ui/Sheet.svelte';
  import Stepper from '../../lib/ui/Stepper.svelte';
  import BattleTools from './BattleTools.svelte';
  import { codex, commit, findGame, go } from './game.svelte';
  import ScorePanel from './ScorePanel.svelte';
  import UnitRow from './UnitRow.svelte';

  /** The whole army at a glance: the turn, the points, and one row per unit. */
  let { gameId }: { gameId: string } = $props();
  const game = $derived(findGame(gameId));

  let scoring = $state(false);
  let confirmEnd = $state(false);
  /** What New turn just did, until dismissed or undone. */
  let notes: string[] = $state([]);

  /** Tokens are tested before markers clear, so New turn asks about any that are left. */
  let asking = $state(false);
  const left = $derived(game ? untested(game, codex) : []);

  function startTurn() {
    if (!game) return;
    asking = false;
    const r = newTurn(game, codex);
    commit(game, r.game, `Turn ${r.game.turn} started`);
    notes = r.notes;
    window.scrollTo({ top: 0 });
  }

  function scored(g: GameState) {
    if (!game) return;
    commit(game, g, g.vpLog.length > game.vpLog.length ? `${signed(g.vp - game.vp)} VP` : 'VP taken back');
  }
</script>

{#snippet actions()}
  <button type="button" class="btn btn-quiet" aria-label="End game" onclick={() => (confirmEnd = true)}>
    <Icon name="trash" />
  </button>
{/snippet}

<Header title={game?.army.name ?? 'Game not found'} back={href('battle')} actions={game ? actions : undefined} />

{#if game}
  <div class="turn">
    <h2>Turn {game.turn}</h2>
    <button type="button" class="btn btn-primary" onclick={() => (left.length ? (asking = true) : startTurn())}>New turn</button>
  </div>

  {#if notes.length}
    <div class="notes" role="status" data-testid="turn-notes">
      <ul>{#each notes as n, i (i)}<li>{n}</li>{/each}</ul>
      <button type="button" class="btn btn-quiet" aria-label="Dismiss" onclick={() => (notes = [])}><Icon name="close" size={20} /></button>
    </div>
  {/if}

  <div class="resources px-plate">
    <Stepper compact label="Strat. Pts" value={game.sp} onchange={(v) => commit(game, adjustSp(game, v - game.sp), `${signed(v - game.sp)} Stratagem Point`)} />
    <Stepper compact label="Warp" value={game.warp} onchange={(v) => commit(game, adjustWarp(game, v - game.warp), `${signed(v - game.warp)} Warp Charge`)} />
    <button type="button" class="vp" onclick={() => (scoring = true)}>
      <span class="vp-label">VP</span>
      <span class="vp-value" data-testid="vp">{game.vp}</span>
    </button>
  </div>
  {#if game.turn === 1 && game.army.units.some((u) => mastery(u, codex) > 0)}
    <p class="spent">Psykers also start with 1D6 Warp Charges per Mastery Level. Roll them and add them with Warp +.</p>
  {/if}
  {#if game.spSpent}<p class="spent">{game.spSpent} Stratagem {game.spSpent === 1 ? 'Point' : 'Points'} spent</p>{/if}

  <ul class="units" aria-label="Units">
    {#each unitsInPlay(game) as u (u.uid)}<li><UnitRow {game} unit={u} /></li>{/each}
  </ul>

  <BattleTools {game} onundo={() => (notes = [])} />

  <Sheet open={asking} title="Test these tokens first" onclose={() => (asking = false)}>
    <p class="confirm">Markers clear after these tests. Roll them, then take the tokens off on the unit's page.</p>
    <ul class="rows">
      {#each left as u (u.uid)}
        <li><a href={href('battle', game.id, 'unit', u.uid)}>{u.name}<span class="row-meta">{u.tokens}</span></a></li>
      {/each}
    </ul>
    <div class="confirm-actions asking">
      <button type="button" class="btn btn-primary" onclick={startTurn}>Start turn {game.turn + 1} anyway</button>
      <button type="button" class="btn btn-quiet" onclick={() => (asking = false)}>Go back</button>
    </div>
  </Sheet>

  <Sheet open={scoring} title="Victory points" onclose={() => (scoring = false)}>
    <ScorePanel {game} onchange={scored} />
  </Sheet>

  <Sheet open={confirmEnd} title="End game" onclose={() => (confirmEnd = false)}>
    <p class="confirm">Delete this game? The army in Muster is not affected.</p>
    <div class="confirm-actions">
      <button
        type="button"
        class="btn btn-primary"
        onclick={() => {
          deleteGame(game.id);
          confirmEnd = false;
          go();
        }}>Delete game</button
      >
      <button type="button" class="btn btn-quiet" onclick={() => (confirmEnd = false)}>Keep playing</button>
    </div>
  </Sheet>
{:else}
  <p class="missing">This game is not on this phone. <a href={href('battle')}>All games</a></p>
{/if}

<style>
  .turn {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--space-3) var(--space-4) 0;
  }
  .turn h2 {
    font-family: var(--font-display);
    font-size: var(--text-2xl);
    font-weight: 700;
    line-height: 1;
  }
  .resources {
    display: grid;
    grid-template-columns: 1fr 1fr minmax(var(--tap), 0.8fr);
    gap: var(--space-2);
    margin: var(--space-3) var(--space-3) 0;
    padding: var(--space-2);
    background-color: var(--iron-2);
  }
  .vp {
    display: grid;
    place-content: center;
    gap: 0;
    border: 1px solid var(--gold-dim);
    border-radius: var(--radius);
    background: var(--iron-2);
    color: var(--gold);
  }
  .vp-label {
    font-size: var(--text-xs);
    font-weight: 800;
    letter-spacing: 0.06em;
  }
  .vp-value {
    font-size: var(--text-xl);
    font-weight: 800;
    line-height: 1.1;
  }
  .spent {
    padding: var(--space-2) var(--space-4) 0;
    color: var(--bone-muted);
    font-size: var(--text-sm);
    line-height: 1.4;
  }
  .units {
    display: grid;
    gap: var(--space-2);
    margin: var(--space-3) 0 0;
    padding: 0;
    list-style: none;
  }
  .notes {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--space-2);
    margin: var(--space-3) var(--space-4) 0;
    padding: var(--space-2) var(--space-2) var(--space-2) var(--space-4);
    border: 1px solid var(--gold-dim);
    border-radius: var(--radius);
    background: var(--iron-3);
    font-size: var(--text-sm);
    font-weight: 700;
    line-height: 1.5;
  }
  .notes ul {
    display: grid;
    gap: var(--space-1);
    margin: 0;
    padding: var(--space-2) 0;
    list-style: none;
  }
  .confirm {
    margin-bottom: var(--space-4);
  }
  .asking {
    margin-top: var(--space-4);
  }
  .confirm-actions {
    display: grid;
    gap: var(--space-2);
  }
  .missing {
    padding: var(--space-5) var(--space-4);
    color: var(--bone-muted);
  }
</style>
