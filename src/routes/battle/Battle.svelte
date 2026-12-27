<script lang="ts">
  import GameList from './GameList.svelte';
  import NewGame from './NewGame.svelte';
  import BattleBoard from './BattleBoard.svelte';
  import UnitPage from './UnitPage.svelte';

  let { path }: { path: string[] } = $props();
  const [page, section, uid] = $derived(path);
</script>

{#key path.join('/')}
  {#if !page}
    <GameList />
  {:else if page === 'new'}
    <NewGame />
  {:else if section === 'unit' && uid}
    <UnitPage gameId={page} {uid} />
  {:else}
    <BattleBoard gameId={page} />
  {/if}
{/key}
