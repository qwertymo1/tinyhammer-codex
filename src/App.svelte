<script lang="ts">
  import './styles/tokens.css';
  import './styles/base.css';
  import { parseRoute, type Route } from './lib/router';
  import TabBar from './lib/ui/TabBar.svelte';
  import Codex from './routes/codex/Codex.svelte';
  import Muster from './routes/muster/Muster.svelte';
  import Battle from './routes/battle/Battle.svelte';
  import Settings from './routes/settings/Settings.svelte';

  let route: Route = $state(parseRoute(location.hash));

  $effect(() => {
    const onHash = () => {
      route = parseRoute(location.hash);
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  });
</script>

<div class="shell">
  {#key route.tab}
    <main>
      {#if route.tab === 'codex'}
        <Codex path={route.path} />
      {:else if route.tab === 'muster'}
        <Muster path={route.path} />
      {:else if route.tab === 'battle'}
        <Battle path={route.path} />
      {:else}
        <Settings />
      {/if}
    </main>
  {/key}
</div>
<TabBar current={route.tab} />

<style>
  .shell {
    min-height: 100dvh;
    padding-bottom: calc(var(--tabbar-h) + var(--safe-bottom) + var(--space-5));
  }
  main {
    max-width: 40rem;
    margin: 0 auto;
  }
</style>
