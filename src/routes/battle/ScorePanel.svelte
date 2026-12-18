<script lang="ts">
  import type { ScoringButton } from '../../lib/data/types';
  import { score, undoScore, type GameState } from '../../lib/domain/battle';
  import { scoreButton } from '../../lib/domain/rules';
  import { codex } from './game.svelte';

  /** Mission scoring buttons, the VP log and undo. Dice buttons ask for the rolled value. */
  let { game, onchange }: { game: GameState; onchange: (g: GameState) => void } = $props();

  const mission = $derived(game.missionId ? codex.missions[game.missionId] : undefined);
  const OTHER: ScoringButton = { id: 'other', label: 'Other VP', kind: 'fixed', value: 1 };
  const during = $derived([...(mission?.scoring.filter((b) => !b.endOfGame) ?? []), OTHER]);
  const endGame = $derived(mission?.scoring.filter((b) => b.endOfGame) ?? []);
  let rolling: ScoringButton | null = $state(null);
  const faces = (dice?: string) => Number(/d(\d+)/i.exec(dice ?? '')?.[1] ?? 6);
  const preview = (b: ScoringButton) => (b.kind === 'dice' ? (b.zeroOnTurn1 && game.turn <= 1 ? '+0' : b.dice) : `+${scoreButton(b, game.turn)}`);

  function press(b: ScoringButton) {
    if (b.kind === 'dice' && !(b.zeroOnTurn1 && game.turn <= 1)) {
      rolling = rolling?.id === b.id ? null : b;
      return;
    }
    onchange(score(game, b));
  }
</script>

{#snippet buttons(list: ScoringButton[])}
  <div class="grid">
    {#each list as b (b.id)}
      <button type="button" class="score" class:on={rolling?.id === b.id} onclick={() => press(b)}>
        <span>{b.label}</span>
        <span class="pts">{preview(b)}</span>
      </button>
      {#if rolling?.id === b.id}
        <div class="dice" role="group" aria-label="Rolled value for {b.label}">
          {#each Array.from({ length: faces(b.dice) }, (_, i) => i + 1) as n (n)}
            <button
              type="button"
              aria-label="Rolled {n}"
              onclick={() => {
                onchange(score(game, b, n));
                rolling = null;
              }}>{n}</button
            >
          {/each}
        </div>
      {/if}
    {/each}
  </div>
{/snippet}

<div class="panel">
  <p class="total"><strong data-testid="vp-total">{game.vp}</strong> VP</p>
  {#if mission}<p class="mission">{mission.name}</p>{/if}

  {@render buttons(during)}

  {#if endGame.length}
    <h3>End of game</h3>
    {@render buttons(endGame)}
  {/if}

  <div class="log-head">
    <h3>Log</h3>
    <button type="button" class="btn btn-quiet" disabled={!game.vpLog.length} onclick={() => onchange(undoScore(game))}>
      Undo last
    </button>
  </div>
  {#if game.vpLog.length}
    <ol class="log">
      {#each [...game.vpLog].reverse() as l, i (game.vpLog.length - i)}
        <li><span>Turn {l.turn} · {l.label}</span><span>+{l.pts}</span></li>
      {/each}
    </ol>
  {:else}
    <p class="muted">No VP scored yet.</p>
  {/if}
</div>

<style>
  .panel {
    display: grid;
    gap: var(--space-3);
  }
  .total {
    color: var(--bone-muted);
  }
  .total strong {
    color: var(--gold);
    font-size: 2.5rem;
    font-weight: 800;
    line-height: 1;
  }
  .mission {
    margin-top: calc(-1 * var(--space-2));
    color: var(--bone-muted);
    font-size: var(--text-sm);
  }
  .grid {
    display: grid;
    gap: var(--space-2);
  }
  .score {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    min-height: 48px;
    padding: 0 var(--space-3);
    border: 1px solid var(--iron-line);
    border-radius: var(--radius);
    background: var(--iron-3);
    color: var(--bone);
    font-weight: 700;
    text-align: left;
  }
  .score.on {
    border-color: var(--gold);
  }
  .score:active {
    background: var(--iron-4);
  }
  .pts {
    color: var(--gold);
    font-weight: 800;
    white-space: nowrap;
  }
  .dice {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .dice button {
    width: var(--tap);
    height: var(--tap);
    border: 1px solid var(--gold-dim);
    border-radius: var(--radius);
    background: var(--iron-1);
    color: var(--gold);
    font-size: var(--text-lg);
    font-weight: 800;
  }
  h3 {
    color: var(--gold);
    font-size: var(--text-xs);
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .log-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: var(--space-2);
  }
  .log {
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: var(--text-sm);
  }
  .log li {
    display: flex;
    justify-content: space-between;
    padding: var(--space-2) 0;
    border-bottom: 1px solid var(--iron-line);
  }
  .muted {
    color: var(--bone-faint);
    font-size: var(--text-sm);
  }
</style>
