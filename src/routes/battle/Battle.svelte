<script lang="ts">
  import GameList from './GameList.svelte';
  import NewGame from './NewGame.svelte';
  import BattleBoard from './BattleBoard.svelte';

  let { path }: { path: string[] } = $props();
  const [page] = $derived(path);
</script>

{#key path.join('/')}
  {#if !page}
    <GameList />
  {:else if page === 'new'}
    <NewGame />
  {:else}
    <BattleBoard gameId={page} />
  {/if}
{/key}
