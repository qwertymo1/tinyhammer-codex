<script lang="ts">
  import { activeCodex } from '../../lib/data/active.svelte';
  import type { Datasheet, Role } from '../../lib/data/types';
  import { ROLE_NAMES } from '../../lib/domain/forceOrg';
  import { href } from '../../lib/router';
  import Header from '../../lib/ui/Header.svelte';
  import { basePoints } from './units';
  import JumpBar from './JumpBar.svelte';

  const ROLES: Role[] = ['HQ', 'CMD', 'BTL', 'SPC', 'ADV'];
  const units = Object.values(activeCodex().units).sort((a, b) => a.name.localeCompare(b.name));
  const byRole = (r: Role): Datasheet[] => units.filter((u) => u.role === r);
</script>

<Header title="Units" back={href('codex')} />
<JumpBar items={ROLES.map((r) => ({ id: 'role-' + r, label: ROLE_NAMES[r] }))} />

{#each ROLES as r (r)}
  <h2 class="section-title" id={'role-' + r}>{ROLE_NAMES[r]}</h2>
  <ul class="rows">
    {#each byRole(r) as u (u.id)}
      <li><a href={href('codex', 'unit', u.id)}>{u.name}<span class="row-meta">{basePoints(u)} pts</span></a></li>
    {/each}
  </ul>
{/each}

<style>
  h2.section-title {
    margin: 0;
  }
</style>
