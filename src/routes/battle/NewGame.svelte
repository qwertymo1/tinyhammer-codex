<script lang="ts">
  import type { Army } from '../../lib/domain/army';
  import { newGame } from '../../lib/domain/battle';
  import { armyPoints } from '../../lib/domain/points';
  import { href } from '../../lib/router';
  import { armies, settings } from '../../lib/storage/stores.svelte';
  import Header from '../../lib/ui/Header.svelte';
  import { loadCodex } from '../../lib/data/codex';
  import { codex, go, save } from './game.svelte';
  import PhaseGuide from './PhaseGuide.svelte';

  const list = $derived([...armies.value].sort((a, b) => b.updatedAt - a.updatedAt));
  let armyId = $state(settings.value.lastArmyId ?? '');
  let missionId = $state<string>(Object.keys(codex.missions)[0] ?? '');
  const missions = Object.values(codex.missions);
  const chosen = $derived(list.find((a) => a.id === armyId) ?? list[0]);

  function start() {
    if (!chosen) return;
    const army = $state.snapshot(chosen) as Army;
    const game = newGame(army, loadCodex(army.faction), missionId || null);
    save(game);
    go(game.id);
  }
</script>

<Header title="New game" back={href('battle')} />

{#if list.length}
  <div class="form">
    <fieldset>
      <legend>Army</legend>
      {#each list as a (a.id)}
        <label class="choice" class:on={chosen?.id === a.id}>
          <input type="radio" name="army" value={a.id} checked={chosen?.id === a.id} onchange={() => (armyId = a.id)} />
          <span class="name">{a.name}</span>
          <span class="meta">{armyPoints(a, loadCodex(a.faction))} pts · {a.units.length} units</span>
        </label>
      {/each}
    </fieldset>

    <fieldset>
      <legend>Mission</legend>
      {#each missions as m (m.id)}
        <label class="choice" class:on={missionId === m.id}>
          <input type="radio" name="mission" value={m.id} bind:group={missionId} />
          <span class="name">{m.name}</span>
        </label>
      {/each}
      <label class="choice" class:on={missionId === ''}>
        <input type="radio" name="mission" value="" bind:group={missionId} />
        <span class="name">No mission scoring</span>
      </label>
    </fieldset>

    <section>
      <h2>How a turn goes</h2>
      <PhaseGuide />
      <p class="note">You can open this again during the game with the Phases button.</p>
    </section>

    <p class="note">The game keeps a copy of the army as it is now. Later changes in Muster do not affect this game.</p>
    <button type="button" class="btn btn-primary" onclick={start}>Start game</button>
  </div>
{:else}
  <div class="form">
    <p>You need an army first.</p>
    <a class="btn btn-primary" href={href('muster')}>Go to Muster</a>
  </div>
{/if}

<style>
  .form {
    display: grid;
    gap: var(--space-5);
    padding: var(--space-4);
  }
  fieldset {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    border: 0;
  }
  section {
    display: grid;
    gap: var(--space-2);
  }
  legend,
  h2 {
    margin-bottom: var(--space-2);
    color: var(--gold);
    font-size: var(--text-xs);
    font-weight: 800;
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }
  .choice {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: 52px;
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--iron-line);
    border-radius: var(--radius);
    background: var(--iron-2);
  }
  .choice.on {
    border-color: var(--gold);
  }
  .choice input {
    width: 20px;
    height: 20px;
    accent-color: var(--gold);
  }
  .name {
    flex: 1;
    font-weight: 700;
  }
  .meta {
    color: var(--bone-muted);
    font-size: var(--text-sm);
  }
  .note {
    color: var(--bone-muted);
    font-size: var(--text-sm);
  }
</style>
