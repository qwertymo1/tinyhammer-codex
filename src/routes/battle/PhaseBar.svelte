<script lang="ts">
  import { phaseById } from '../../lib/domain/phases';

  /** Turn, phase and the Next Phase button, pinned under the header. */
  let { turn, phase, onnext }: { turn: number; phase: Parameters<typeof phaseById>[0]; onnext: () => void } = $props();
  const p = $derived(phaseById(phase));
  let open = $state(false);
</script>

<div class="bar">
  <button type="button" class="where" aria-expanded={open} onclick={() => (open = !open)}>
    <span class="turn">Turn {turn}</span>
    <span class="phase">{p.name} Phase</span>
  </button>
  <button type="button" class="btn btn-primary next" onclick={onnext}>Next phase</button>
</div>
<p class="summary" class:open>
  {p.summary}
  {#if p.stat}<span class="dir">Order: {p.stat.toUpperCase()} + Priority, {p.order === 'asc' ? 'lowest' : 'highest'} first.</span>{/if}
</p>

<style>
  .bar {
    position: sticky;
    top: calc(var(--header-h) + var(--safe-top));
    z-index: 6;
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-2) var(--space-4);
    border-bottom: 1px solid var(--iron-line);
    background: var(--iron-0);
  }
  .where {
    display: grid;
    flex: 1;
    min-width: 0;
    min-height: var(--tap);
    padding: 0;
    border: 0;
    background: none;
    color: var(--bone);
    text-align: left;
  }
  .turn {
    color: var(--gold);
    font-size: var(--text-xs);
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .phase {
    overflow: hidden;
    font-family: var(--font-display);
    font-size: var(--text-xl);
    font-weight: 700;
    line-height: 1.1;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .next {
    flex: none;
  }
  .summary {
    overflow: hidden;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    padding: var(--space-2) var(--space-4) 0;
    color: var(--bone-muted);
    font-size: var(--text-sm);
    line-height: 1.4;
  }
  .summary.open {
    display: block;
  }
  .dir {
    display: block;
    color: var(--bone);
    font-weight: 700;
  }
</style>
