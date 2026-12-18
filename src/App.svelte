<script lang="ts">
  import { href, parseRoute, TABS, type Route } from './lib/router';

  let route: Route = $state(parseRoute(location.hash));

  $effect(() => {
    const onHash = () => (route = parseRoute(location.hash));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  });
</script>

<main>
  <h1>{route.tab}</h1>
</main>

<nav>
  {#each TABS as tab (tab)}
    <a href={href(tab)} aria-current={route.tab === tab ? 'page' : undefined}>{tab}</a>
  {/each}
</nav>
