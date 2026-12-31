<script lang="ts">
  import { newArmy } from '../../lib/domain/army';
  import { armyPoints } from '../../lib/domain/points';
  import { href } from '../../lib/router';
  import { importArmy } from '../../lib/storage/share';
  import { armies, deleteArmy, saveArmy } from '../../lib/storage/stores.svelte';
  import type { Army } from '../../lib/domain/army';
  import { refreshArmies } from '../../lib/storage/updates.svelte';
  import Badge from '../../lib/ui/Badge.svelte';
  import Icon from '../../lib/ui/Icon.svelte';
  import Frame from '../../lib/ui/Frame.svelte';
  import Header from '../../lib/ui/Header.svelte';
  import Scene from '../../lib/ui/Scene.svelte';
  import Sheet from '../../lib/ui/Sheet.svelte';
  import { loadCodex, loadFactions } from '../../lib/data/codex';
  import { go } from './edit.svelte';

  const list = $derived([...armies.value].sort((a, b) => b.updatedAt - a.updatedAt));
  let importing = $state(false);
  /** The army waiting on a delete confirm. */
  let deleting = $state<Army | null>(null);
  let code = $state('');
  let error = $state('');

  const factions = loadFactions();
  let choosing = $state(false);

  /** One army type: create straight away; several: ask which codex first. */
  function startNew() {
    if (factions.length > 1) choosing = true;
    else create(factions[0]?.id ?? 'astartes');
  }

  function create(faction: string) {
    choosing = false;
    const army = newArmy('New army', faction);
    saveArmy(army);
    go(army.id);
  }

  function doImport() {
    const r = importArmy(code);
    if (!r.ok) {
      error = r.error;
      return;
    }
    saveArmy(r.army);
    refreshArmies();
    importing = false;
    go(r.army.id);
  }
</script>

<Scene kind="armoury" />
<Header title="Muster" />

{#if list.length}
  <Frame label="Your armies">
    <h2 class="section-title">Your armies</h2>
    <ul class="rows">
      {#each list as a (a.id)}
        <li class="army">
          <a href={href('muster', a.id)}>
            <span class="name">{a.name}<span class="sub">{a.units.length} {a.units.length === 1 ? 'unit' : 'units'}</span>{#if a.units.some((u) => u.review?.length)}<span><Badge kind="warn" text="Needs a decision" /></span>{/if}</span>
            <span class="pts">{armyPoints(a, loadCodex(a.faction))} pts</span>
          </a>
          <button type="button" class="delete" aria-label="Delete {a.name}" onclick={() => (deleting = a)}>
            <Icon name="trash" size={20} />
          </button>
        </li>
      {/each}
    </ul>
  </Frame>
{:else}
  <div class="empty">
    <p>No armies yet.</p>
    <p class="muted">Pick units from the Astartes datasheets. Points and the force organization chart are checked as you build.</p>
  </div>
{/if}

<div class="actions">
  <button type="button" class="btn btn-primary" onclick={startNew}>New army</button>
  <button type="button" class="btn" onclick={() => ((importing = true), (code = ''), (error = ''))}>Import army code</button>
</div>

<Sheet open={choosing} title="Which army?" onclose={() => (choosing = false)}>
  <ul class="rows">
    {#each factions as f (f.id)}
      <li><button type="button" onclick={() => create(f.id)}>{f.name}</button></li>
    {/each}
  </ul>
</Sheet>

<Sheet open={!!deleting} title="Delete army" onclose={() => (deleting = null)}>
  {#if deleting}
    <p class="confirm">
      Delete “{deleting.name}”? It has {deleting.units.length} {deleting.units.length === 1 ? 'unit' : 'units'}. This cannot be undone.
    </p>
    <div class="confirm-actions">
      <button
        type="button"
        class="btn btn-danger"
        onclick={() => {
          if (deleting) deleteArmy(deleting.id);
          deleting = null;
        }}><Icon name="trash" size={20} />Delete army</button
      >
      <button type="button" class="btn btn-quiet" onclick={() => (deleting = null)}>Keep it</button>
    </div>
  {/if}
</Sheet>

<Sheet open={importing} title="Import army" onclose={() => (importing = false)}>
  <label class="label" for="import-code">Paste the code a friend shared with you</label>
  <textarea id="import-code" class="field code" rows="5" bind:value={code} placeholder="THC1:…"></textarea>
  {#if error}<p class="error" role="alert">{error}</p>{/if}
  <button type="button" class="btn btn-primary wide" disabled={!code.trim()} onclick={doImport}>Import</button>
</Sheet>

<style>
  .army {
    display: flex;
  }
  .army > a {
    flex: 1;
    min-width: 0;
  }
  .delete {
    display: grid;
    place-items: center;
    width: var(--tap);
    border: 0;
    border-bottom: 1px solid var(--iron-line);
    background: none;
    color: var(--bone-muted);
  }
  .delete:active {
    background: var(--iron-3);
    color: var(--crimson-text);
  }
  .confirm {
    margin-bottom: var(--space-3);
  }
  .confirm-actions {
    display: grid;
    gap: var(--space-2);
  }
  .name {
    display: grid;
    font-weight: 700;
  }
  .sub {
    color: var(--bone-muted);
    font-size: var(--text-sm);
    font-weight: 500;
  }
  .pts {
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
    max-width: 32ch;
    color: var(--bone-muted);
    font-size: var(--text-md);
  }
  .actions {
    display: grid;
    gap: var(--space-2);
    padding: var(--space-5) var(--space-4);
  }
  .label {
    display: block;
    margin-bottom: var(--space-2);
    color: var(--bone-muted);
    font-size: var(--text-sm);
  }
  .code {
    padding: var(--space-3);
    font-family: ui-monospace, monospace;
    font-size: var(--text-sm);
    resize: vertical;
  }
  .error {
    margin-top: var(--space-2);
    color: var(--crimson-text);
  }
  .wide {
    width: 100%;
    margin-top: var(--space-3);
  }
</style>
