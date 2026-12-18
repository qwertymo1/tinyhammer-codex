<script lang="ts">
  import type { Role } from '../../lib/data/types';
  import { addUnit, customSheet } from '../../lib/domain/army';
  import { ROLE_NAMES } from '../../lib/domain/forceOrg';
  import { href } from '../../lib/router';
  import { saveArmy } from '../../lib/storage/stores.svelte';
  import Header from '../../lib/ui/Header.svelte';
  import { findArmy, go } from './edit.svelte';

  /** Starts a GM-made unit; its stats, points and wargear are then set in the unit editor. */
  let { armyId }: { armyId: string } = $props();
  const army = $derived(findArmy(armyId));
  const ROLES: Role[] = ['HQ', 'CMD', 'BTL', 'SPC', 'ADV'];
  let name = $state('');
  let role: Role = $state('BTL');

  function create(e: SubmitEvent) {
    e.preventDefault();
    if (!army || !name.trim()) return;
    const next = addUnit(army, customSheet(name.trim(), role));
    saveArmy(next);
    go(army.id, 'unit', next.units[next.units.length - 1].uid);
  }
</script>

<Header title="Custom unit" back={href('muster', armyId, 'add')} />

<form class="form" onsubmit={create}>
  <p class="help">For a unit the GM allows that has no datasheet. You set its stats, points and wargear next.</p>
  <label>
    <span>Name</span>
    <input class="field" bind:value={name} required placeholder="e.g. Veteran Honour Guard" />
  </label>
  <fieldset>
    <legend>Role</legend>
    <div class="roles">
      {#each ROLES as r (r)}
        <label class="role" class:on={role === r}>
          <input type="radio" name="role" value={r} bind:group={role} />{ROLE_NAMES[r]}
        </label>
      {/each}
    </div>
  </fieldset>
  <button type="submit" class="btn btn-primary" disabled={!name.trim()}>Create unit</button>
</form>

<style>
  .form {
    display: grid;
    gap: var(--space-4);
    padding: var(--space-4);
  }
  .help {
    color: var(--bone-muted);
  }
  label > span,
  legend {
    display: block;
    margin-bottom: var(--space-2);
    color: var(--bone-muted);
    font-size: var(--text-sm);
    font-weight: 700;
  }
  fieldset {
    margin: 0;
    padding: 0;
    border: 0;
  }
  .roles {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .role {
    display: inline-flex;
    align-items: center;
    min-height: var(--tap);
    padding: 0 var(--space-4);
    border: 1px solid var(--iron-line);
    border-radius: var(--radius);
    background: var(--iron-2);
    font-weight: 700;
  }
  .role.on {
    border-color: var(--gold);
    color: var(--gold);
  }
  .role input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }
  .role:has(input:focus-visible) {
    outline: 2px solid var(--gold);
    outline-offset: 2px;
  }
</style>
