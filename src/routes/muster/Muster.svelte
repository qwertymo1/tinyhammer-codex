<script lang="ts">
  import ArmyList from './ArmyList.svelte';
  import ArmyEditor from './ArmyEditor.svelte';
  import UnitPicker from './UnitPicker.svelte';
  import UnitEditor from './UnitEditor.svelte';
  import CustomUnitForm from './CustomUnitForm.svelte';

  let { path }: { path: string[] } = $props();
  const [armyId, page, uid] = $derived(path);
</script>

{#key path.join('/')}
  {#if !armyId}
    <ArmyList />
  {:else if page === 'add'}
    <UnitPicker {armyId} />
  {:else if page === 'custom'}
    <CustomUnitForm {armyId} />
  {:else if page === 'unit' && uid}
    <UnitEditor {armyId} {uid} />
  {:else}
    <ArmyEditor {armyId} />
  {/if}
{/key}
