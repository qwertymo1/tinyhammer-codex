<script lang="ts">
  import type { Datasheet } from '../../lib/data/types';
  import { resolveWeapon } from '../../lib/data/weapons';
  import { addItem, doubledPick, originOf, removeItem, swapItem, type ArmyUnit } from '../../lib/domain/army';
  import { isPairedList, pricedOptions } from '../../lib/domain/options';
  import { unitPoints, weaponCost } from '../../lib/domain/points';
  import Icon from '../../lib/ui/Icon.svelte';
  import Sheet from '../../lib/ui/Sheet.svelte';
  import WeaponSheet from '../../lib/ui/WeaponSheet.svelte';
  import { codex } from './edit.svelte';

  /**
   * One model group's wargear. The sheet's priced option lines come first (each choice costs its
   * premium on top, GM), then its named lists, then every weapon; option conditions are shown as
   * guidance, never enforced. "A & B" entries give both items. Sponson lists add a paired set.
   */
  let { unit, idx, sheet, onchange }: { unit: ArmyUnit; idx: number; sheet: Datasheet; onchange: (u: ArmyUnit) => void } =
    $props();

  /** `at` is the swapped entry's position: a model can carry two entries of one name (one per slot). */
  let picker = $state<{ mode: 'swap' | 'add'; from?: string; at?: number } | null>(null);
  const group = $derived(unit.groups[idx]);
  /** The original item of the slot being swapped (option lines and x2 marks name that item). */
  const origin = $derived.by(() => {
    const it = picker?.at !== undefined ? group.loadout[picker.at] : undefined;
    return it ? originOf(it) : picker?.from;
  });
  /** Priced option lines for this pick: adds for "Add wargear", exchanges of this slot's item for a swap. */
  const priced = $derived(
    !picker
      ? []
      : pricedOptions(sheet, group.profile).filter((o) =>
          picker?.mode === 'add' ? o.mode === 'add' : o.mode === 'swap' && o.from?.toLowerCase() === origin?.toLowerCase(),
        ),
  );
  const options = $derived(
    sheet.options.filter(
      (o) => (!o.appliesTo?.length || o.appliesTo.includes(group.profile)) && !priced.some((p) => p.text === o.text),
    ),
  );
  /** Option lines that mention the item being swapped come first; the rest fold away. */
  const relevant = $derived(
    origin ? options.filter((o) => o.text.toLowerCase().includes((origin ?? '').toLowerCase())) : [],
  );
  const others = $derived(options.filter((o) => !relevant.includes(o)));
  const allWeapons = [...codex.weapons].sort((a, b) => a.name.localeCompare(b.name));

  let filter = $state('');
  let viewing: string | null = $state(null);

  const cost = (entry: string) => {
    const parts = entry.split(' & ').map((p) => weaponCost(p, codex));
    return parts.some((c) => c === null) ? null : parts.reduce((s: number, c) => s + (c as number), 0);
  };
  /** A pick from `list` that the datasheet marks x2 (only swaps can be). */
  const isDoubled = (list?: string) =>
    picker?.mode === 'swap' && !!origin && doubledPick(sheet, group.profile, origin, list);
  /** Whether the pick would carry the x2 mark (the slot's own original item never does). */
  const marked = (entry: string, list?: string) => isDoubled(list) && entry.split(' & ')[0] !== origin;

  /** An added pick from a sponsons list is a paired set (Armory); a swap keeps the slot's count. */
  const pairs = (list?: string, paired?: boolean) => picker?.mode === 'add' && (!!paired || (!!list && isPairedList(list)));

  /** The unit after picking `entry` (from sheet list `list`, if any). */
  function apply(entry: string, list?: string, premium?: number, paired?: boolean): ArmyUnit {
    const [first, ...rest] = entry.split(' & ');
    let next =
      picker?.mode === 'swap' && picker.at !== undefined
        ? swapItem(unit, idx, picker.at, first, { doubled: isDoubled(list), premium })
        : addItem(unit, idx, first, { premium, paired: pairs(list, paired) });
    for (const r of rest) next = addItem(next, idx, r);
    return next;
  }
  /** What the pick does to the unit's points, worked out exactly as the total is. */
  const delta = (entry: string, list?: string, premium?: number, paired?: boolean) => {
    if (cost(entry) === null && !premium) return '';
    const d = unitPoints(apply(entry, list, premium, paired), codex).computed - unitPoints(unit, codex).computed;
    return d > 0 ? `+${d}` : d < 0 ? `−${-d}` : '±0';
  };
  const filtered = $derived(
    filter.trim() ? allWeapons.filter((w) => w.name.toLowerCase().includes(filter.trim().toLowerCase())) : allWeapons,
  );

  function choose(entry: string, list?: string, premium?: number, paired?: boolean) {
    if (!picker) return;
    onchange(apply(entry, list, premium, paired));
    picker = null;
  }

  function open(mode: 'swap' | 'add', from?: string, at?: number) {
    filter = '';
    picker = { mode, from, at };
  }
</script>

<ul class="items">
  {#each group.loadout as it, i (i)}
    <li>
      <button type="button" class="name" onclick={() => (viewing = it.name)}>
        {it.count > 1 ? `${it.count}× ` : ''}{it.name}
        {#if it.doubled}<span class="x2" title="Taken through an x2 option: costs double">x2</span>{/if}
        {#if it.paired}<span class="x2" title="A paired set of sponsons">pair</span>{/if}
        {#if it.premium}<span class="x2" title="Taken through a datasheet option: +{it.premium} pts {it.paired ? 'per pair' : 'each'} on top of its cost">+{it.premium}</span>{/if}
        {#if !resolveWeapon(it.name, codex.weapons)}<span class="nocost">no profile</span>{/if}
      </button>
      <button type="button" class="btn btn-quiet small" aria-label="Swap {it.name}" onclick={() => open('swap', it.name, i)}>Swap</button>
      <button
        type="button"
        class="btn btn-quiet small icon"
        aria-label="Remove {it.name}"
        onclick={() => onchange(removeItem(unit, idx, i))}><Icon name="close" size={18} /></button
      >
    </li>
  {:else}
    <li class="none">No wargear</li>
  {/each}
</ul>
<button type="button" class="btn btn-quiet add" onclick={() => open('add')}><Icon name="plus" size={18} />Add wargear</button>

<Sheet
  open={!!picker}
  title={picker?.mode === 'swap' ? `Swap ${picker.from}` : `Add wargear`}
  onclose={() => (picker = null)}
>
  {#if options.length}
    <div class="guide">
      {#if relevant.length}
        <h3>The datasheet says</h3>
        <ul>
          {#each relevant as o, i (i)}<li>{o.text}</li>{/each}
        </ul>
      {/if}
      {#if others.length}
        <details>
          <summary>{relevant.length ? 'Other options' : 'Datasheet options'} ({others.length})</summary>
          <ul>
            {#each others as o, i (i)}<li>{o.text}</li>{/each}
          </ul>
        </details>
      {/if}
    </div>
  {/if}

  {#each priced as o, oi (oi)}
    <div class="priced">
      <h3>Datasheet option · +{o.premium} pts {o.paired && picker?.mode === 'add' ? 'per pair' : 'each'}</h3>
      <p class="opt-text">{o.text}</p>
      {#if o.paired && picker?.mode === 'add'}<p class="opt-text">Sponsons come as a pair: each choice adds two.</p>{/if}
      <ul class="choices">
        {#each o.items as n (n)}
          <li>
            <button type="button" onclick={() => choose(n, undefined, o.premium, o.paired)}
              ><span>{o.paired && picker?.mode === 'add' ? `2× ${n}` : n}<span class="x2">+{o.premium}</span></span><span class="delta"
                >{delta(n, undefined, o.premium, o.paired)}</span
              ></button
            >
          </li>
        {/each}
      </ul>
    </div>
  {/each}

  {#each Object.entries(sheet.lists) as [list, names] (list)}
    {#if names.length}
      <h3>{list}{pairs(list) ? ' · pairs' : ''}</h3>
      <ul class="choices">
        {#each names as n (n)}
          <li>
            <button type="button" onclick={() => choose(n, list)}
              ><span>{pairs(list) ? `2× ${n}` : n}{#if marked(n, list)}<span class="x2">x2</span>{/if}</span><span class="delta"
                >{delta(n, list)}</span
              ></button
            >
          </li>
        {/each}
      </ul>
    {/if}
  {/each}

  <h3>All weapons</h3>
  <input class="field filter" type="search" placeholder="Filter weapons" bind:value={filter} aria-label="Filter weapons" />
  <ul class="choices">
    {#each filtered as w (w.id)}
      <li>
        <button type="button" onclick={() => choose(w.name)}><span>{w.name}</span><span class="delta">{delta(w.name)}</span></button>
      </li>
    {/each}
  </ul>
</Sheet>

<WeaponSheet name={viewing} onclose={() => (viewing = null)} />

<style>
  .items {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .items li {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    border-top: 1px solid var(--iron-line);
  }
  .name {
    flex: 1;
    min-height: var(--tap);
    padding: 0;
    border: 0;
    background: none;
    color: var(--bone);
    font-weight: 700;
    text-align: left;
  }
  .x2 {
    margin-left: var(--space-2);
    padding: 0 var(--space-1);
    border: 1px solid var(--gold);
    border-radius: 3px;
    color: var(--gold);
    font-size: var(--text-xs);
    font-weight: 800;
  }
  .nocost {
    margin-left: var(--space-2);
    color: var(--bone-faint);
    font-size: var(--text-xs);
    font-weight: 500;
  }
  .small {
    min-height: var(--tap);
    padding: 0 var(--space-3);
  }
  .icon {
    width: var(--tap);
    padding: 0;
  }
  .none {
    min-height: var(--tap);
    color: var(--bone-faint);
    line-height: var(--tap);
  }
  .add {
    padding-left: 0;
    color: var(--gold);
  }
  .guide {
    margin-bottom: var(--space-4);
    padding: var(--space-3);
    border: 1px solid var(--parchment-line);
    border-radius: var(--radius);
    background: var(--parchment);
    color: var(--ink);
  }
  .guide h3 {
    margin-top: 0;
    color: var(--ink-gold);
  }
  .guide summary {
    min-height: var(--tap);
    color: var(--ink-gold);
    font-size: var(--text-sm);
    font-weight: 800;
    cursor: pointer;
  }
  .guide h3 + ul {
    margin-bottom: var(--space-2);
  }
  .guide ul {
    margin: 0;
    padding-left: 1.1em;
    font-family: var(--font-prose);
    font-size: var(--text-sm);
    line-height: 1.5;
  }
  h3 {
    margin: var(--space-4) 0 var(--space-2);
    color: var(--gold);
    font-size: var(--text-xs);
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .opt-text {
    margin: 0 0 var(--space-2);
    color: var(--bone-faint);
    font-size: var(--text-sm);
  }
  .choices {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .choices button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    width: 100%;
    min-height: var(--tap);
    padding: 0;
    border: 0;
    border-bottom: 1px solid var(--iron-line);
    background: none;
    color: var(--bone);
    text-align: left;
  }
  .delta {
    color: var(--gold);
    font-weight: 800;
    white-space: nowrap;
  }
  .filter {
    margin-bottom: var(--space-2);
  }
</style>
