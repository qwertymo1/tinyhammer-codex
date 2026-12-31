<script lang="ts">
  import './styles/tokens.css';
  import './styles/base.css';
  import { parseRoute, type Route } from './lib/router';
  import TabBar from './lib/ui/TabBar.svelte';
  import UpdateBar from './lib/ui/UpdateBar.svelte';
  import UpdateGate from './lib/ui/UpdateGate.svelte';
  import Codex from './routes/codex/Codex.svelte';
  import Muster from './routes/muster/Muster.svelte';
  import Battle from './routes/battle/Battle.svelte';
  import Settings from './routes/settings/Settings.svelte';
  import { armies, games, settings } from './lib/storage/stores.svelte';
  import { updates } from './lib/storage/updates.svelte';
  import { active } from './lib/data/active.svelte';
  import { factionFor } from './lib/domain/faction';

  /** Points the screens at the right army's codex before they render. */
  function setFaction(r: Route) {
    active.faction = factionFor(r, {
      armies: armies.value,
      games: games.value,
      codexFaction: settings.value.codexFaction ?? 'astartes',
    });
  }

  /** After an update the app waits behind What changed until it is acknowledged. */
  const locked = $derived(updates.unseen.length > 0);

  const storageError = $derived(armies.error ?? games.error ?? settings.error);
  const notices = $derived([armies.notice, games.notice].filter(Boolean));
  let dismissed = $state(false);

  const initial = parseRoute(location.hash);
  setFaction(initial);
  let route: Route = $state(initial);

  $effect(() => {
    const onHash = () => {
      const next = parseRoute(location.hash);
      setFaction(next);
      route = next;
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  });
</script>

<div class="status-scrim" aria-hidden="true"></div>
<div class="shell">
  <UpdateBar />
  {#if storageError}<p class="banner" role="alert">{storageError}</p>{/if}
  {#if notices.length && !dismissed}
    <p class="banner" role="alert">
      {notices.join(' ')} A copy is kept on this phone; ask for help if it was important.
      <button type="button" class="btn btn-quiet" onclick={() => (dismissed = true)}>OK</button>
    </p>
  {/if}
  {#if locked}
    <UpdateGate />
  {:else}
  {#key route.tab}
    <main>
      {#if route.tab === 'codex'}
        <Codex path={route.path} />
      {:else if route.tab === 'muster'}
        <Muster path={route.path} />
      {:else if route.tab === 'battle'}
        <Battle path={route.path} />
      {:else}
        <Settings path={route.path} />
      {/if}
    </main>
  {/key}
  {/if}
</div>
{#if !locked}<TabBar current={route.tab} />{/if}

<style>
  /* Behind the phone's status bar on an installed iPhone (viewport-fit=cover): scenes and
     headers start below it, and nothing scrolls under the clock. */
  .status-scrim {
    position: fixed;
    top: 0;
    inset-inline: 0;
    z-index: 30;
    height: var(--safe-top);
    background: var(--iron-1);
  }
  .shell {
    min-height: 100dvh;
    padding-top: var(--safe-top);
    padding-bottom: calc(var(--tabbar-h) + var(--safe-bottom) + var(--space-5));
  }
  .banner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    max-width: 40rem;
    margin: 0 auto;
    padding: var(--space-2) var(--space-4);
    border-bottom: 1px solid var(--crimson);
    background: var(--iron-2);
    color: var(--crimson-text);
    font-size: var(--text-sm);
    font-weight: 700;
  }
  main {
    max-width: 40rem;
    margin: 0 auto;
  }
</style>
