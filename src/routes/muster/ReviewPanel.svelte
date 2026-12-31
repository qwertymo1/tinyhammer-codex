<script lang="ts">
  import type { ArmyUnit } from '../../lib/domain/army';
  import { applyReview } from '../../lib/domain/migrate';
  import { unitPoints } from '../../lib/domain/points';
  import type { Review, ReviewAction } from '../../lib/domain/review';
  import { codex } from './edit.svelte';

  /** The questions a rules update left on a unit. Each choice shows what it does to the unit's points. */
  let { unit, onchange }: { unit: ArmyUnit; onchange: (u: ArmyUnit) => void } = $props();

  function delta(r: Review, a: ReviewAction): string {
    const d = unitPoints(applyReview(unit, r, a, codex), codex).total - unitPoints(unit, codex).total;
    return d > 0 ? `+${d}` : d < 0 ? `−${-d}` : '±0';
  }
</script>

{#if unit.review?.length}
  <section class="review" aria-labelledby="review-h">
    <h2 id="review-h">Needs a decision</h2>
    <p class="why">The rules changed and clash with how you built this unit. Until you choose, it stays as you built it.</p>
    {#each unit.review as r (r.id)}
      <div class="ask">
        <p>{r.text}</p>
        <ul>
          {#each r.choices as c, i (i)}
            <li>
              <button type="button" class="btn" onclick={() => onchange(applyReview(unit, r, c.action, codex))}>
                <span>{c.label}</span><span class="delta">{delta(r, c.action)}</span>
              </button>
            </li>
          {/each}
        </ul>
      </div>
    {/each}
  </section>
{/if}

<style>
  .review {
    display: grid;
    gap: var(--space-3);
    padding: var(--space-3);
    border: 1px solid var(--crimson);
    border-radius: var(--radius);
    background: var(--iron-2);
  }
  h2 {
    color: var(--crimson-text);
    font-size: var(--text-lg);
    font-weight: 800;
  }
  .why {
    color: var(--bone-muted);
    font-size: var(--text-sm);
  }
  .ask {
    display: grid;
    gap: var(--space-2);
    padding-top: var(--space-3);
    border-top: 1px solid var(--iron-line);
  }
  .ask p {
    font-weight: 700;
  }
  ul {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .btn {
    justify-content: space-between;
    width: 100%;
    padding-block: var(--space-2);
    text-align: left;
  }
  .delta {
    color: var(--gold);
    white-space: nowrap;
  }
</style>
