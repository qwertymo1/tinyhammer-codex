<script lang="ts">
  import { activeCodex } from '../data/active.svelte';
  import { resolveWeapon } from '../data/weapons';
  import Badge from './Badge.svelte';
  import Sheet from './Sheet.svelte';
  import WeaponCard from './WeaponCard.svelte';

  /** Opens the profile for a weapon name as written on a datasheet; null keeps it closed. */
  let { name, onclose }: { name: string | null; onclose: () => void } = $props();
  const found = $derived(name ? resolveWeapon(name, activeCodex().weapons) : undefined);
</script>

<Sheet open={!!name} title={name ?? ''} {onclose}>
  {#if found}
    <WeaponCard weapon={found.weapon} twinLinked={found.twinLinked} twin={found.twin} quad={found.quad} />
  {:else if name}
    <p class="none">This item has no profile or cost in the rules. <Badge /></p>
  {/if}
</Sheet>

<style>
  .none {
    color: var(--bone-muted);
  }
</style>
