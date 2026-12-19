<script lang="ts">
  import { adjustSp, adjustWarp, advancePhase, battleOrder, type GameState } from '../../lib/domain/battle';
  import { phaseById } from '../../lib/domain/phases';
  import { href } from '../../lib/router';
  import { deleteGame } from '../../lib/storage/stores.svelte';
  import Header from '../../lib/ui/Header.svelte';
  import Icon from '../../lib/ui/Icon.svelte';
  import Sheet from '../../lib/ui/Sheet.svelte';
  import Stepper from '../../lib/ui/Stepper.svelte';
  import { codex, findGame, go, save } from './game.svelte';
  import PhaseBar from './PhaseBar.svelte';
  import ScorePanel from './ScorePanel.svelte';
  import UnitCard from './UnitCard.svelte';

  let { gameId }: { gameId: string } = $props();
  const game = $derived(findGame(gameId));
  const order = $derived(game ? battleOrder(game, codex) : []);
  const unitOf = (uid: string) => game?.army.units.find((u) => u.uid === uid);

  let scoring = $state(false);
  let confirmEnd = $state(false);
  let notes: string[] = $state([]);

  /** The game as it was before the last Next phase, until anything else changes. */
  let undo: GameState | null = $state(null);

  const change = (g: GameState) => {
    undo = null;
    save(g);
  };

  function next() {
    if (!game) return;
    const r = advancePhase(game, codex);
    undo = game;
    save(r.game);
    notes = r.notes.length ? r.notes : [`${phaseById(r.game.phase).name} Phase.`];
    window.scrollTo({ top: 0 });
  }
</script>

{#snippet actions()}
  <button type="button" class="btn btn-quiet" aria-label="End game" onclick={() => (confirmEnd = true)}>
    <Icon name="trash" />
  </button>
{/snippet}

<Header title={game?.army.name ?? 'Game not found'} back={href('battle')} actions={game ? actions : undefined} />

{#if game}
  <PhaseBar turn={game.turn} phase={game.phase} onnext={next} />

  {#if notes.length}
    <div class="notes" role="status" aria-live="polite" data-testid="phase-notes">
      <div>{#each notes as n, i (i)}<p>{n}</p>{/each}</div>
      <div class="note-actions">
        {#if undo}
          <button
            type="button"
            class="btn btn-quiet"
            onclick={() => {
              if (undo) save(undo);
              undo = null;
              notes = [];
            }}>Undo</button
          >
        {/if}
        <button type="button" class="btn btn-quiet" aria-label="Dismiss" onclick={() => ((notes = []), (undo = null))}><Icon name="close" size={20} /></button>
      </div>
    </div>
  {/if}

  <div class="resources px-plate">
    <Stepper compact label="Strat. Pts" value={game.sp} onchange={(v) => change(adjustSp(game, v - game.sp))} />
    <Stepper compact label="Warp" value={game.warp} onchange={(v) => change(adjustWarp(game, v - game.warp))} />
    <button type="button" class="vp" onclick={() => (scoring = true)}>
      <span class="vp-label">VP</span>
      <span class="vp-value" data-testid="vp">{game.vp}</span>
    </button>
  </div>
  {#if game.spSpent}<p class="spent">{game.spSpent} Stratagem {game.spSpent === 1 ? 'Point' : 'Points'} spent</p>{/if}

  <p class="legend">
    Gold values are changed by markers or the GM. Broken and Suppressed make SR and CR worse (4+ becomes 5+).
  </p>

  <div class="units">
    {#each order as r (r.uid)}
      {@const u = unitOf(r.uid)}
      {#if u}<UnitCard {game} unit={u} order={r.order} onchange={change} />{/if}
    {/each}
  </div>


  <Sheet open={scoring} title="Victory points" onclose={() => (scoring = false)}>
    <ScorePanel {game} onchange={change} />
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
  .resources {
    display: grid;
    grid-template-columns: 1fr 1fr 0.8fr;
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
    padding: var(--space-1) var(--space-4) 0;
    color: var(--bone-faint);
    font-size: var(--text-xs);
  }
  .legend {
    padding: var(--space-3) var(--space-4);
    color: var(--bone-faint);
    font-size: var(--text-xs);
    line-height: 1.5;
  }
  .units {
    display: grid;
    gap: var(--space-3);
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
  .notes > div:first-child {
    padding-top: var(--space-2);
  }
  .note-actions {
    display: flex;
    flex: none;
  }
  .confirm {
    margin-bottom: var(--space-4);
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
