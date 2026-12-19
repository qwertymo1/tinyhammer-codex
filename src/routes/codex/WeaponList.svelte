<script lang="ts">
  import { onMount } from 'svelte';
  import { activeCodex } from '../../lib/data/active.svelte';
  import type { WeaponType } from '../../lib/data/types';
  import { href } from '../../lib/router';
  import Header from '../../lib/ui/Header.svelte';
  import WeaponSheet from '../../lib/ui/WeaponSheet.svelte';
  import { scrollToId } from './state.svelte';
  import JumpBar from './JumpBar.svelte';

  let { target }: { target?: string } = $props();
  const weapons = activeCodex().weapons;
  const TYPES: WeaponType[] = ['Pistol', 'Rifle', 'Heavy', 'Ordnance', 'Grenade', 'Melee'];
  const LABEL: Record<WeaponType, string> = {
    Pistol: 'Pistols',
    Rifle: 'Rifles',
    Heavy: 'Heavy weapons',
    Ordnance: 'Ordnance',
    Grenade: 'Grenades',
    Melee: 'Melee weapons',
  };
  const ofType = (t: WeaponType) =>
    weapons.filter((w) => w.profiles[0]?.type === t).sort((a, b) => a.name.localeCompare(b.name));
  const groups = TYPES.map((t) => ({ type: t, items: ofType(t) })).filter((g) => g.items.length);

  let open: string | null = $state(null);
  onMount(() => {
    const w = target && weapons.find((x) => x.id === target);
    if (w) {
      scrollToId(w.id);
      open = w.name;
    }
  });
</script>

<Header title="Weapons" back={href('codex')} />
<JumpBar items={groups.map((g) => ({ id: 'type-' + g.type, label: LABEL[g.type] }))} />

{#each groups as g (g.type)}
  <h2 class="section-title" id={'type-' + g.type}>{LABEL[g.type]}</h2>
  <ul class="rows">
    {#each g.items as w (w.id)}
      <li id={w.id}>
        <button type="button" onclick={() => (open = w.name)}>
          <span>{w.name}{#if w.profiles.length > 1}<span class="multi"> · {w.profiles.length} profiles</span>{/if}</span>
          <span class="row-meta">{w.cost === null ? '—' : `${w.cost} pts`}</span>
        </button>
      </li>
    {/each}
  </ul>
{/each}

<WeaponSheet name={open} onclose={() => (open = null)} />

<style>
  h2.section-title {
    margin: 0;
  }
  .multi {
    color: var(--bone-faint);
    font-size: var(--text-sm);
  }
</style>
