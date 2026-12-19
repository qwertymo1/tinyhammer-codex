<script lang="ts">
  import { codex } from '../../lib/data/active.svelte';
  import { resolveWeapon } from '../../lib/data/weapons';
  import { ROLE_NAMES } from '../../lib/domain/forceOrg';
  import { upgradeCost } from '../../lib/domain/options';
  import { href } from '../../lib/router';
  import Badge from '../../lib/ui/Badge.svelte';
  import Header from '../../lib/ui/Header.svelte';
  import RichText from '../../lib/ui/RichText.svelte';
  import StatTable from '../../lib/ui/StatTable.svelte';
  import WeaponSheet from '../../lib/ui/WeaponSheet.svelte';
  import { basePoints } from './units';

  let { id }: { id: string } = $props();
  const unit = $derived(codex.units[id]);
  let weapon: string | null = $state(null);

  const isWeapon = (name: string) => !!resolveWeapon(name, codex.weapons);
  const transports = $derived((unit?.dedicatedTransports ?? []).map((t) => codex.units[t]).filter(Boolean));
</script>

<Header title={unit?.name ?? 'Unit not found'} back={href('codex', 'units')} />

{#snippet item(name: string, count = 1)}
  {#if isWeapon(name)}
    <button type="button" class="wpn" onclick={() => (weapon = name)}>{count > 1 ? `${count}× ` : ''}{name}</button>
  {:else}
    <span class="plain">{count > 1 ? `${count}× ` : ''}{name}</span>
  {/if}
{/snippet}

{#if unit}
  <div class="page">
    <div class="summary">
      <p class="pts"><strong>{basePoints(unit)}</strong> pts</p>
      <dl class="facts">
        <div><dt>Role</dt><dd>{ROLE_NAMES[unit.role]}</dd></div>
        <div><dt>OS</dt><dd>{unit.os}</dd></div>
        {#if unit.limit}<div><dt>Limit</dt><dd>{unit.limit} per army</dd></div>{/if}
      </dl>
    </div>
    <p class="composition">{unit.composition}</p>

    {#each unit.unclear ?? [] as note (note)}
      <p class="unclear">{note} <Badge /></p>
    {/each}

    <StatTable
      rows={unit.models.map((m) => ({
        name: m.name,
        stats: m,
        note: `${m.min === m.max ? m.min : `${m.min}–${m.max}`} · ${m.pts} pts${m.base ? ` · ${m.base}` : ''}`,
      }))}
    />

    <h2>Wargear</h2>
    {#each Object.entries(unit.equipment) as [profile, items] (profile)}
      <div class="group">
        <h3>{profile}</h3>
        <div class="items">
          {#each items as it (it.name)}{@render item(it.name, it.count)}{/each}
        </div>
      </div>
    {/each}

    {#if unit.options.length}
      <h2>Options</h2>
      <ul class="options">
        {#each unit.options as o, i (i)}
          <li>
            {o.text}
            {#if o.costNote}<span class="cost-note">{o.costNote}</span>{/if}
            {#if o.appliesTo?.length}<span class="applies">{o.appliesTo.join(', ')}</span>{/if}
          </li>
        {/each}
      </ul>
    {/if}

    {#each Object.entries(unit.lists) as [list, names] (list)}
      <div class="group">
        <h3>{list}</h3>
        <div class="items">
          {#each names as n (n)}
            {#each n.split(' & ') as part, j (j)}{#if j > 0}<span class="amp">&amp;</span>{/if}{@render item(part)}{/each}
          {:else}
            <span class="plain">None listed</span>
          {/each}
        </div>
      </div>
    {/each}

    {#if unit.upgrades.length}
      <h2>Upgrades</h2>
      <ul class="defs">
        {#each unit.upgrades as u (u.id)}
          <li>
            <div class="def-head"><strong>{u.name}</strong><span class="def-cost"
                >{upgradeCost(unit, u)} pts / {u.per}{upgradeCost(unit, u) !== u.cost ? ` (${u.cost} + ${upgradeCost(unit, u) - u.cost} option)` : ''}</span
              ></div>
            {#if u.text}<RichText md={u.text} />{/if}
            {#if u.appliesTo?.length}<span class="applies">{u.appliesTo.join(', ')}</span>{/if}
          </li>
        {/each}
      </ul>
    {/if}

    {#if unit.abilities.length}
      <h2>Abilities</h2>
      <ul class="defs">
        <!-- Keyed by position: an ability can repeat for different profiles (Captain, Terminator Captain). -->
        {#each unit.abilities as a, i (i)}
          <li>
            <div class="def-head"><strong>{a.name}</strong></div>
            <RichText md={a.text} />
            {#if a.appliesTo?.length}<span class="applies">{a.appliesTo.join(', ')}</span>{/if}
          </li>
        {/each}
      </ul>
    {/if}

    {#if transports.length}
      <h2>Dedicated transports</h2>
      <ul class="rows inset">
        {#each transports as t (t.id)}
          <li><a href={href('codex', 'unit', t.id)}>{t.name}<span class="row-meta">{basePoints(t)} pts</span></a></li>
        {/each}
      </ul>
    {/if}

    <h2>Keywords</h2>
    <p class="keywords">{unit.keywords.join(' · ')}</p>
    {#if unit.factionKeywords.length}<p class="keywords faction">{unit.factionKeywords.join(' · ')}</p>{/if}
  </div>
{:else}
  <p class="page">That unit is not in the Codex. <a href={href('codex', 'units')}>All units</a></p>
{/if}

<WeaponSheet name={weapon} onclose={() => (weapon = null)} />

<style>
  .page {
    display: grid;
    gap: var(--space-3);
    max-width: 40rem;
    margin: 0 auto;
    padding: var(--space-4);
  }
  .summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-4);
  }
  .pts {
    color: var(--bone-muted);
    font-size: var(--text-md);
  }
  .pts strong {
    color: var(--gold);
    font-size: var(--text-2xl);
    font-weight: 800;
  }
  .facts {
    display: flex;
    gap: var(--space-4);
    margin: 0;
  }
  .facts dt {
    color: var(--bone-faint);
    font-size: var(--text-xs);
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }
  .facts dd {
    margin: 0;
    font-weight: 700;
  }
  .composition {
    color: var(--bone-muted);
  }
  .unclear {
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--crimson);
    border-radius: var(--radius);
    font-size: var(--text-sm);
  }
  h2 {
    margin-top: var(--space-4);
    color: var(--bone);
    font-family: var(--font-display);
    font-size: var(--text-xl);
    font-weight: 700;
  }
  h3 {
    margin-bottom: var(--space-2);
    color: var(--gold);
    font-size: var(--text-xs);
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .items {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
  }
  .wpn,
  .plain {
    display: inline-flex;
    align-items: center;
    min-height: var(--tap);
    padding: 0 var(--space-3);
    border-radius: var(--radius);
    font-size: var(--text-sm);
    font-weight: 700;
  }
  .wpn {
    border: 1px solid var(--iron-line);
    background: var(--iron-3);
    color: var(--bone);
  }
  .wpn:active {
    background: var(--iron-4);
  }
  .plain {
    border: 1px dashed var(--iron-line);
    color: var(--bone-muted);
  }
  .amp {
    margin: 0 -2px;
    color: var(--bone-faint);
  }
  .options,
  .defs {
    display: grid;
    gap: var(--space-3);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .options li {
    padding-left: var(--space-3);
    border-left: 0;
    font-family: var(--font-prose);
    line-height: 1.5;
  }
  .options li::before {
    content: '';
    display: inline-block;
    width: 5px;
    height: 5px;
    margin: 0 var(--space-2) 2px calc(-1 * var(--space-3));
    background: var(--gold-dim);
    transform: rotate(45deg);
  }
  .defs li {
    display: grid;
    gap: var(--space-1);
    padding: var(--space-3);
    border: 1px solid var(--iron-line);
    border-radius: var(--radius);
    background: var(--iron-2);
  }
  .def-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-3);
  }
  .def-cost,
  .cost-note {
    color: var(--gold);
    font-family: var(--font-ui);
    font-size: var(--text-sm);
    font-weight: 700;
    white-space: nowrap;
  }
  .applies {
    display: block;
    color: var(--bone-faint);
    font-family: var(--font-ui);
    font-size: var(--text-xs);
  }
  .keywords {
    color: var(--bone-muted);
    font-size: var(--text-sm);
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  .faction {
    color: var(--gold);
  }
  .inset {
    margin: 0 calc(-1 * var(--space-4));
  }
</style>
