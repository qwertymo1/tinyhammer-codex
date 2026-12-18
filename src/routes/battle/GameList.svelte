<script lang="ts">
  import { phaseById } from '../../lib/domain/phases';
  import { href } from '../../lib/router';
  import { games } from '../../lib/storage/stores.svelte';
  import Header from '../../lib/ui/Header.svelte';
  import { codex } from './game.svelte';

  const list = $derived([...games.value].reverse());
</script>

<Header title="Battle" />

{#if games.error}<p class="storage">{games.error}</p>{/if}

{#if list.length}
  <h2 class="section-title">Games on this phone</h2>
  <ul class="rows">
    {#each list as g (g.id)}
      <li>
        <a href={href('battle', g.id)}>
          <span class="game">
            <span class="name">{g.army.name}</span>
            <span class="sub">
              Turn {g.turn} · {phaseById(g.phase).name}{g.missionId ? ` · ${codex.missions[g.missionId]?.name ?? ''}` : ''}
            </span>
          </span>
          <span class="vp">{g.vp} VP</span>
        </a>
      </li>
    {/each}
  </ul>
{:else}
  <div class="empty">
    <p>No games in progress.</p>
    <p class="muted">Start a game from one of your armies to track wounds, markers, Stratagem Points and victory points.</p>
  </div>
{/if}

<div class="actions">
  <a class="btn btn-primary" href={href('battle', 'new')}>New game</a>
</div>

<style>
  .storage {
    margin: var(--space-3) var(--space-4) 0;
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--crimson);
    border-radius: var(--radius);
    color: var(--crimson-text);
    font-size: var(--text-sm);
  }
  h2.section-title {
    margin: 0;
  }
  .game {
    display: grid;
  }
  .name {
    font-weight: 700;
  }
  .sub {
    color: var(--bone-muted);
    font-size: var(--text-sm);
  }
  .vp {
    color: var(--gold);
    font-weight: 800;
  }
  .empty {
    display: grid;
    gap: var(--space-2);
    padding: var(--space-6) var(--space-4) var(--space-4);
    font-size: var(--text-lg);
  }
  .muted {
    max-width: 34ch;
    color: var(--bone-muted);
    font-size: var(--text-md);
  }
  .actions {
    display: grid;
    padding: var(--space-5) var(--space-4);
  }
</style>
