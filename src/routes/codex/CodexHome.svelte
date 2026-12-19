<script lang="ts">
  import { active, codex } from '../../lib/data/active.svelte';
  import { settings } from '../../lib/storage/stores.svelte';
  import { href } from '../../lib/router';
  import { GLOSSARY_CHAPTERS, search, type HitKind } from '../../lib/domain/search';
  import Frame from '../../lib/ui/Frame.svelte';
  import Header from '../../lib/ui/Header.svelte';
  import Scene from '../../lib/ui/Scene.svelte';
  import Icon from '../../lib/ui/Icon.svelte';
  import { chapters, codexUi, searchIndex } from './state.svelte';

  const hits = $derived(search(searchIndex(), codexUi.query));
  const searching = $derived(codexUi.query.trim().length > 0);
  const KIND: Record<HitKind, string> = {
    rule: 'Rule',
    glossary: 'Glossary',
    unit: 'Unit',
    weapon: 'Weapon',
    stratagem: 'Stratagem',
  };
  const glossaryKinds = $derived(
    (Object.keys(GLOSSARY_CHAPTERS) as (keyof typeof GLOSSARY_CHAPTERS)[])
      .map((k) => ({ kind: k, title: GLOSSARY_CHAPTERS[k], count: codex.glossary.filter((g) => g.kind === k).length }))
      .filter((g) => g.count > 0),
  );
  const questionCount = $derived((codex.questions.match(/^\d+\.\s/gm) ?? []).length);

  /** Shows another army's codex; remembered for next time. */
  function pickFaction(id: string) {
    settings.value = { ...settings.value, codexFaction: id };
    active.faction = id;
  }
</script>

<Scene kind="cathedral" />
<Header title="Codex" />

<div class="search">
  <label class="box">
    <span class="sr-only">Search the Codex</span>
    <Icon name="search" size={20} />
    <input
      type="search"
      bind:value={codexUi.query}
      placeholder="Search rules, units, weapons"
      enterkeyhint="search"
      autocomplete="off"
      spellcheck="false"
    />
    {#if searching}
      <button type="button" class="clear" aria-label="Clear search" onclick={() => (codexUi.query = '')}>
        <Icon name="close" size={18} />
      </button>
    {/if}
  </label>
</div>

{#if codex.factions.length > 1}
  <div class="factions" role="group" aria-label="Army codex">
    {#each codex.factions as f (f.id)}
      <button type="button" class:on={f.id === codex.faction.id} aria-pressed={f.id === codex.faction.id} onclick={() => pickFaction(f.id)}>
        {f.name}
      </button>
    {/each}
  </div>
{/if}

{#if searching}
  {#if hits.length}
    <ul class="rows hits" aria-label="Search results">
      {#each hits as h (h.kind + h.id)}
        <li>
          <a href={h.href}>
            <span class="hit">
              <span class="title">{h.title}<span class="kind">{KIND[h.kind]}</span></span>
              {#if h.snippet}<span class="snippet">{h.snippet}</span>{/if}
            </span>
          </a>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="empty">Nothing in the Codex matches “{codexUi.query.trim()}”. Try one word, such as a weapon or rule name.</p>
  {/if}
{:else}
  <Frame label="At the table">
    <h2 class="section-title">At the table</h2>
    <ul class="rows quick">
      <li><a href={href('codex', 'wound-chart')}>Wound Chart<span class="row-meta">S × T</span></a></li>
      <li>
        <a href={href('codex', 'units')}>Units by role<span class="row-meta">{Object.keys(codex.units).length}</span></a>
      </li>
      <li><a href={href('codex', 'weapons')}>Weapons<span class="row-meta">{codex.weapons.length}</span></a></li>
      <li>
        <a href={href('codex', 'stratagems')}>Stratagems<span class="row-meta">{codex.stratagems.length}</span></a>
      </li>
    </ul>
  </Frame>

  <h2 class="section-title">Rules</h2>
  <ul class="rows">
    {#each chapters() as ch (ch.file)}
      <li>
        <a href={href('codex', 'rules', ch.file)}>{ch.title}<span class="row-meta">{ch.sections.length}</span></a>
      </li>
    {/each}
  </ul>

  <h2 class="section-title">Reference</h2>
  <ul class="rows">
    {#each glossaryKinds as g (g.kind)}
      <li><a href={href('codex', 'glossary', g.kind)}>{g.title}<span class="row-meta">{g.count}</span></a></li>
    {/each}
  </ul>

  {#if questionCount > 0}
    <h2 class="section-title">Open questions</h2>
    <ul class="rows">
      <li>
        <a href={href('codex', 'questions')}>Questions for the GM<span class="row-meta">{questionCount} open</span></a>
      </li>
    </ul>
  {/if}
{/if}

<style>
  .factions {
    display: flex;
    gap: var(--space-2);
    overflow-x: auto;
    padding: 0 var(--space-4) var(--space-3);
  }
  .factions button {
    flex: none;
    min-height: var(--tap);
    padding: 0 var(--space-4);
    border: 1px solid var(--iron-line);
    border-radius: 999px;
    background: none;
    color: var(--bone-muted);
    font-weight: 700;
  }
  .factions button.on {
    border-color: var(--gold);
    color: var(--gold);
  }
  /* The table-side lookups sit between hairline parchment rules. */
  .quick {
    border-top: 1px solid var(--iron-line);
  }
  :global(.frame) > .section-title {
    padding-top: var(--space-3);
  }
  .quick > li:last-child > a {
    border-bottom: 0;
  }
  .search {
    position: sticky;
    top: calc(var(--header-h) + var(--safe-top));
    z-index: 5;
    padding: var(--space-3) var(--space-4);
    background: var(--iron-1);
  }
  .box {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-height: 48px;
    padding: 0 var(--space-1) 0 var(--space-3);
    border: 1px solid var(--iron-line);
    border-radius: var(--radius);
    background: var(--iron-0);
    color: var(--bone-faint);
  }
  .box:focus-within {
    border-color: var(--gold);
    color: var(--gold);
  }
  input {
    flex: 1;
    min-width: 0;
    height: 46px;
    border: 0;
    background: none;
    color: var(--bone);
    font-size: var(--text-md);
    outline: none;
  }
  input::placeholder {
    color: var(--bone-faint);
  }
  input::-webkit-search-cancel-button {
    display: none;
  }
  .clear {
    display: grid;
    place-items: center;
    width: var(--tap);
    height: var(--tap);
    border: 0;
    background: none;
    color: var(--bone-muted);
  }
  .hit {
    flex: 1;
    display: grid;
    gap: 2px;
    min-width: 0;
    padding: var(--space-1) 0;
  }
  .title {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-3);
    font-weight: 700;
  }
  .kind {
    color: var(--gold);
    font-size: var(--text-xs);
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    white-space: nowrap;
  }
  .snippet {
    overflow: hidden;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    color: var(--bone-muted);
    font-size: var(--text-sm);
    line-height: 1.4;
  }
  .empty {
    padding: var(--space-5) var(--space-4);
    color: var(--bone-muted);
  }
  h2.section-title {
    margin: 0;
  }
</style>
