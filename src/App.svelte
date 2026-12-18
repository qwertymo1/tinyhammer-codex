<script lang="ts">
  import './styles/tokens.css';
  import './styles/base.css';
  import { parseRoute, type Route } from './lib/router';
  import Header from './lib/ui/Header.svelte';
  import TabBar from './lib/ui/TabBar.svelte';
  import Codex from './routes/codex/Codex.svelte';
  import Muster from './routes/muster/Muster.svelte';
  import Battle from './routes/battle/Battle.svelte';

  let route: Route = $state(parseRoute(location.hash));

  $effect(() => {
    const onHash = () => {
      route = parseRoute(location.hash);
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  });

  const TITLES = { codex: 'Codex', muster: 'Muster', battle: 'Battle', settings: 'Settings' } as const;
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
        <Header title={TITLES[route.tab]} />
        <p class="pending">{TITLES[route.tab]} is being built.</p>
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
  .pending {
    padding: var(--space-6) var(--space-4);
    color: var(--bone-muted);
  }
</style>
