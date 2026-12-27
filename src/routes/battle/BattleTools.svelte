<script lang="ts">
  import { undoLast, type GameState } from '../../lib/domain/battle';
  import Icon from '../../lib/ui/Icon.svelte';
  import Sheet from '../../lib/ui/Sheet.svelte';
  import WoundChartPanel from '../../lib/ui/WoundChartPanel.svelte';
  import { codexUi } from '../codex/state.svelte';
  import { battleUi, openChart, save } from './game.svelte';
  import PhaseGuide from './PhaseGuide.svelte';

  /** The bar at the thumb on every battle screen: Undo, the wound chart and the phases. */
  let { game, onundo }: { game: GameState; onundo?: () => void } = $props();
  const last = $derived(game.history.at(-1)?.label);

  let undone = $state('');
  let timer: ReturnType<typeof setTimeout> | undefined;
  $effect(() => () => clearTimeout(timer));

  function undo() {
    const r = undoLast(game);
    if (!r) return;
    save(r.game);
    onundo?.();
    undone = r.label;
    clearTimeout(timer);
    timer = setTimeout(() => (undone = ''), 2500);
  }
</script>

<div class="room"></div>
<div class="tools">
  <p class="undone" class:show={!!undone} role="status">{undone ? `Undone: ${undone}` : ''}</p>
  <button type="button" class="undo" disabled={!last} aria-label={last ? `Undo: ${last}` : 'Undo'} onclick={undo}>
    <Icon name="undo" size={22} />
    <span><strong>Undo</strong><small>{last ?? 'Nothing to undo'}</small></span>
  </button>
  <button type="button" onclick={() => openChart()}><Icon name="chart" size={22} /><span>Wound chart</span></button>
  <button type="button" onclick={() => (battleUi.phases = true)}><Icon name="list" size={22} /><span>Phases</span></button>
</div>

<Sheet open={battleUi.chart} title="Wound chart" onclose={() => (battleUi.chart = false)}>
  {#if battleUi.chart}<WoundChartPanel pick={codexUi} inSheet />{/if}
</Sheet>
<Sheet open={battleUi.phases} title="How a turn goes" onclose={() => (battleUi.phases = false)}>
  <PhaseGuide detail />
</Sheet>

<style>
  .room {
    height: 72px;
  }
  .tools {
    position: fixed;
    right: 0;
    bottom: calc(var(--tabbar-h) + var(--safe-bottom));
    left: 0;
    z-index: 9;
    display: grid;
    grid-template-columns: 1fr auto auto;
    gap: var(--space-2);
    max-width: 40rem;
    margin: 0 auto;
    padding: var(--space-2) var(--space-3);
    border-top: 1px solid var(--iron-line);
    background: var(--iron-1);
  }
  button {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-width: 0;
    min-height: 48px;
    padding: 0 var(--space-3);
    border: 1px solid var(--iron-line);
    border-radius: var(--radius);
    background: var(--iron-3);
    color: var(--bone);
    font-size: var(--text-sm);
    font-weight: 700;
    text-align: left;
  }
  button :global(svg) {
    flex: none;
  }
  button:active:not(:disabled) {
    background: var(--iron-4);
  }
  button:disabled {
    background: none;
    color: var(--bone-faint);
  }
  .undo span {
    display: grid;
    min-width: 0;
    line-height: 1.2;
  }
  small {
    overflow: hidden;
    color: var(--bone-muted);
    font-size: var(--text-xs);
    font-weight: 500;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .undone {
    position: absolute;
    right: var(--space-3);
    bottom: calc(100% + var(--space-2));
    left: var(--space-3);
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--gold-dim);
    border-radius: var(--radius);
    background: var(--iron-3);
    font-size: var(--text-sm);
    font-weight: 700;
    visibility: hidden;
  }
  .undone.show {
    visibility: visible;
  }
  @media (max-width: 374px) {
    button:not(.undo) span {
      font-size: var(--text-xs);
      line-height: 1.1;
    }
    button:not(.undo) {
      padding: 0 var(--space-2);
    }
  }
</style>
