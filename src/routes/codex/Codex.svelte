<script lang="ts">
  import CodexHome from './CodexHome.svelte';
  import RulesChapter from './RulesChapter.svelte';
  import GlossaryChapter from './GlossaryChapter.svelte';
  import StratagemList from './StratagemList.svelte';
  import UnitList from './UnitList.svelte';
  import UnitSheet from './UnitSheet.svelte';
  import WeaponList from './WeaponList.svelte';
  import WoundChart from './WoundChart.svelte';
  import Questions from './Questions.svelte';

  let { path }: { path: string[] } = $props();
  const [page, a, b] = $derived(path);
</script>

{#key path.join('/')}
  {#if page === 'rules' && a}
    <RulesChapter file={a} target={b} />
  {:else if page === 'glossary' && a}
    <GlossaryChapter kind={a} target={b} />
  {:else if page === 'stratagems'}
    <StratagemList target={a} />
  {:else if page === 'units'}
    <UnitList />
  {:else if page === 'unit' && a}
    <UnitSheet id={a} />
  {:else if page === 'weapons'}
    <WeaponList target={a} />
  {:else if page === 'wound-chart'}
    <WoundChart />
  {:else if page === 'questions'}
    <Questions />
  {:else}
    <CodexHome />
  {/if}
{/key}
