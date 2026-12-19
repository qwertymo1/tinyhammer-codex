<script lang="ts">
  import { href, type Tab } from '../router';
  import Icon from './Icon.svelte';

  let { current }: { current: Tab } = $props();
  const tabs: { id: Tab; label: string }[] = [
    { id: 'codex', label: 'Codex' },
    { id: 'muster', label: 'Muster' },
    { id: 'battle', label: 'Battle' },
    { id: 'settings', label: 'Settings' },
  ];
</script>

<nav aria-label="Sections">
  {#each tabs as t (t.id)}
    <a href={href(t.id)} aria-current={current === t.id ? 'page' : undefined}>
      <Icon name={t.id} />
      <span>{t.label}</span>
    </a>
  {/each}
</nav>

<style>
  nav {
    position: fixed;
    inset: auto 0 0 0;
    z-index: 20;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    height: calc(var(--tabbar-h) + var(--safe-bottom));
    padding-bottom: var(--safe-bottom);
    border-top: 1px solid var(--iron-line);
    background: var(--iron-0);
  }
  a {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    color: var(--bone-faint);
    font-size: var(--text-xs);
    font-weight: 700;
    letter-spacing: 0.04em;
    text-decoration: none;
    transition: color 150ms var(--ease-out);
  }
  a[aria-current='page'] {
    color: var(--gold);
  }
  a[aria-current='page']::before {
    content: '';
    position: absolute;
    top: -2px;
    left: calc(50% - 22px);
    width: 44px;
    height: 4px;
    background: var(--px-tab) center / 44px 4px no-repeat;
    image-rendering: pixelated;
  }
</style>
