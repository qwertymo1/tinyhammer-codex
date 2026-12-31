<script lang="ts">
  import { loadCodex } from '../data/codex';
  import { resolveSheet, type ArmyUnit } from '../domain/army';
  import { affectedUnits } from '../domain/updates';
  import { href } from '../router';
  import { armies } from '../storage/stores.svelte';
  import { updates } from '../storage/updates.svelte';
  import Badge from './Badge.svelte';
  import Header from './Header.svelte';
  import UpdateEntryView from './UpdateEntryView.svelte';

  /** Shown in place of the app after an update, until the player acknowledges it. */
  const mine = $derived(
    armies.value
      .map((a) => {
        const codex = loadCodex(a.faction);
        const hit = new Set(affectedUnits(a, updates.unseen, codex.weapons));
        const notes = (u: ArmyUnit) => [...new Set(updates.report.filter((r) => r.armyId === a.id && r.uid === u.uid).flatMap((r) => r.notes))];
        const units = a.units
          .map((u) => ({
            uid: u.uid,
            name: u.label || resolveSheet(u, codex).sheet.name,
            notes: notes(u),
            ask: !!u.review?.length,
            hit: hit.has(u.uid),
          }))
          .filter((u) => u.hit || u.ask || u.notes.length);
        return { id: a.id, name: a.name, units };
      })
      .filter((a) => a.units.length),
  );
  const toFix = $derived(mine.filter((a) => a.units.some((u) => u.ask)));

  function done(goTo?: string) {
    if (goTo) location.hash = href('muster', goTo);
    updates.acknowledge();
    window.scrollTo(0, 0);
  }
</script>

<main data-testid="update-gate">
  <Header title="What changed" />

  {#if mine.length}
    <section class="mine" aria-labelledby="mine-h">
      <h2 id="mine-h" class="section-title">Your armies</h2>
      {#each mine as a (a.id)}
        <h3>{a.name}</h3>
        <ul>
          {#each a.units as u (u.uid)}
            <li>
              <span class="unit">{u.name}{#if u.ask}<Badge kind="warn" text="Needs a decision" />{/if}</span>
              {#if u.notes.length}<span class="notes">{u.notes.join('. ')}.</span>{:else if !u.ask}<span class="notes">Updated to the new rules below.</span>{/if}
            </li>
          {/each}
        </ul>
      {/each}
    </section>
  {/if}

  {#each updates.unseen as e (e.id)}<UpdateEntryView entry={e} />{/each}
</main>

<div class="bar">
  <div class="inner">
    {#if toFix.length}
      <button type="button" class="btn" onclick={() => done(toFix[0].id)}>Got it, open {toFix[0].name}</button>
    {/if}
    <button type="button" class="btn btn-primary" onclick={() => done()}>Got it</button>
  </div>
</div>

<style>
  main {
    max-width: 40rem;
    margin: 0 auto;
    padding-bottom: 5rem;
  }
  .mine {
    padding-bottom: var(--space-4);
  }
  h3 {
    padding: var(--space-2) var(--space-4) 0;
    font-size: var(--text-lg);
    font-weight: 800;
  }
  ul {
    margin: 0;
    padding: 0 var(--space-4);
    list-style: none;
  }
  li {
    display: grid;
    gap: 2px;
    padding: var(--space-2) 0;
  }
  li + li {
    border-top: 1px solid var(--iron-line);
  }
  .unit {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    font-weight: 700;
  }
  .notes {
    color: var(--bone-muted);
    font-size: var(--text-sm);
  }
  /* Stands where the tab bar is, so the way on is always under the thumb. */
  .bar {
    position: fixed;
    inset: auto 0 0;
    z-index: 20;
    padding: var(--space-3) var(--space-4) calc(var(--safe-bottom) + var(--space-3));
    border-top: 1px solid var(--iron-line);
    background: var(--iron-0);
  }
  .inner {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    max-width: 38rem;
    margin: 0 auto;
  }
  .inner .btn {
    flex: 1 1 8rem;
  }
</style>
