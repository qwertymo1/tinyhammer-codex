<script lang="ts">
  import type { Datasheet, Role } from '../../lib/data/types';
  import { addUnit } from '../../lib/domain/army';
  import { effectiveRole, ROLE_NAMES } from '../../lib/domain/forceOrg';
  import { href } from '../../lib/router';
  import { saveArmy } from '../../lib/storage/stores.svelte';
  import Header from '../../lib/ui/Header.svelte';
  import JumpBar from '../codex/JumpBar.svelte';
  import { basePoints } from '../codex/units';
  import { codex, findArmy, go } from './edit.svelte';

  let { armyId }: { armyId: string } = $props();
  const army = $derived(findArmy(armyId));
  const ROLES: Role[] = ['HQ', 'CMD', 'BTL', 'SPC', 'ADV'];
  const sheets = Object.values(codex.units).sort((a, b) => a.name.localeCompare(b.name));
  const byRole = (r: Role) => sheets.filter((s) => army && effectiveRole(s, army) === r);

  function pick(sheet: Datasheet) {
    if (!army) return;
    const next = addUnit(army, sheet);
    saveArmy(next);
    go(army.id, 'unit', next.units[next.units.length - 1].uid);
  }
</script>

<Header title="Add unit" back={href('muster', armyId)} />
<JumpBar items={[...ROLES.map((r) => ({ id: 'pick-' + r, label: ROLE_NAMES[r] })), { id: 'pick-custom', label: 'Custom' }]} />

{#if army}
  {#each ROLES as r (r)}
    <h2 class="section-title" id={'pick-' + r}>{ROLE_NAMES[r]}</h2>
    <ul class="rows">
      {#each byRole(r) as s (s.id)}
        <li>
          <button type="button" onclick={() => pick(s)}>
            <span>{s.name}{#if s.limit}<span class="limit"> · limit {s.limit}</span>{/if}</span>
            <span class="row-meta">{basePoints(s)} pts</span>
          </button>
        </li>
      {/each}
    </ul>
  {/each}
  <h2 class="section-title" id="pick-custom">Not in the codex</h2>
  <ul class="rows">
    <li>
      <a href={href('muster', armyId, 'custom')}>
        <span>Custom unit<span class="limit"> · for GM-made units</span></span><span class="row-meta">Set your own</span>
      </a>
    </li>
  </ul>
{/if}

<style>
  h2.section-title {
    margin: 0;
  }
  .limit {
    color: var(--bone-faint);
    font-size: var(--text-sm);
  }
</style>
