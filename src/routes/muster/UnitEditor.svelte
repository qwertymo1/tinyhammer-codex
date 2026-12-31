<script lang="ts">
  import { readNumber } from '../../lib/ui/format';
  import { STAT_KEYS, type Datasheet, type Role, type Stats } from '../../lib/data/types';
  import {
    addGroup,
    attachTransport,
    changeProfile,
    profileCounts,
    removeUnit,
    setGroupCount,
    setUpgrade,
    splitGroup,
    type ArmyUnit,
  } from '../../lib/domain/army';
  import { effectiveRole, ROLE_NAMES } from '../../lib/domain/forceOrg';
  import { upgradeCost } from '../../lib/domain/options';
  import { armyPoints, unitPoints } from '../../lib/domain/points';
  import { href } from '../../lib/router';
  import { saveArmy } from '../../lib/storage/stores.svelte';
  import Badge from '../../lib/ui/Badge.svelte';
  import Header from '../../lib/ui/Header.svelte';
  import Icon from '../../lib/ui/Icon.svelte';
  import Sheet from '../../lib/ui/Sheet.svelte';
  import Stepper from '../../lib/ui/Stepper.svelte';
  import { codex, findArmy, go, isCustom, saveUnit, sheetOf, unitName } from './edit.svelte';
  import LoadoutEditor from './LoadoutEditor.svelte';
  import OverridesEditor from './OverridesEditor.svelte';
  import ReviewPanel from './ReviewPanel.svelte';

  let { armyId, uid }: { armyId: string; uid: string } = $props();
  const army = $derived(findArmy(armyId));
  const unit = $derived(army?.units.find((u) => u.uid === uid));
  const resolved = $derived(unit ? sheetOf(unit) : undefined);
  const sheet = $derived(resolved?.sheet);
  const pts = $derived(unit ? unitPoints(unit, codex) : undefined);
  const counts = $derived(unit ? profileCounts(unit) : {});
  const owner = $derived(unit?.dedicatedTo ? army?.units.find((u) => u.uid === unit.dedicatedTo) : undefined);
  const transports = $derived(army?.units.filter((u) => u.dedicatedTo === uid) ?? []);
  const modelTotal = $derived(unit ? unit.groups.reduce((s, g) => s + g.count, 0) : 0);
  const transportSheets = $derived((sheet?.dedicatedTransports ?? []).map((id) => codex.units[id]).filter(Boolean));
  const ROLES: Role[] = ['HQ', 'CMD', 'BTL', 'SPC', 'ADV'];

  let addingModel = $state(false);
  let confirmDelete = $state(false);

  const update = (next: ArmyUnit) => army && saveUnit(army, next);

  const variantsOf = (s: Datasheet, profile: string) => {
    const p = s.models.find((m) => m.name === profile);
    const root = p?.variantOf ?? profile;
    return s.models.filter((m) => m.name === root || m.variantOf === root);
  };
  const range = (s: Datasheet, profile: string) => {
    const p = s.models.find((m) => m.name === profile);
    return p ? { min: p.min, max: p.max } : undefined;
  };
  const upgradeCount = (id: string) => unit?.upgrades.find((u) => u.upgradeId === id)?.count ?? 0;
  const totalModels = $derived(unit?.groups.reduce((s, g) => s + g.count, 0) ?? 0);

  /** Custom units edit their own datasheet directly. */
  function patchSheet(fn: (s: Datasheet) => void) {
    if (!unit) return;
    const s = structuredClone(unit.sheetSnapshot);
    fn(s);
    update({ ...unit, sheetSnapshot: s });
  }
  const LABEL: Record<keyof Stats, string> = {
    m: 'M', adv: 'Adv', sr: 'SR', cr: 'CR', sv: 'Sv', a: 'A', s: 'S', t: 'T', w: 'W', ld: 'Ld', cmd: 'Cmd', int: 'Int',
  };
  /** Applies a typed number to the custom sheet; empty or absurd input is ignored. */
  function setNum(e: Event, apply: (s: Datasheet, v: number) => void) {
    const v = readNumber((e.target as HTMLInputElement).value);
    if (v !== null) patchSheet((s) => apply(s, v));
  }
</script>

{#snippet actions()}
  <button type="button" class="btn btn-quiet" aria-label="Remove unit" onclick={() => (confirmDelete = true)}>
    <Icon name="trash" />
  </button>
{/snippet}

<Header title={unit ? unitName(unit) : 'Unit not found'} back={href('muster', armyId)} actions={unit ? actions : undefined} />

{#if army && unit && sheet && pts}
  <div class="page">
    <div class="summary">
      <p class="unit-pts"><strong data-testid="unit-points">{pts.total}</strong> pts</p>
      <p class="army-pts">Army <strong data-testid="army-total">{armyPoints(army, codex)}</strong> pts</p>
    </div>
    <ul class="lines">
      {#each pts.lines as l, i (i)}<li><span>{l.label}</span><span>{l.pts}</span></li>{/each}
      {#if unit.pointsOverride !== null}<li class="gmline"><span>GM points override</span><span>{unit.pointsOverride}</span></li>{/if}
    </ul>
    <ReviewPanel {unit} onchange={update} />
    {#if pts.unresolved.length}
      <p class="note">No points cost found for {pts.unresolved.join(', ')} (missing from the rules, or renamed in the weapons list); counted as 0. <Badge /></p>
    {/if}
    {#if resolved?.missing}
      <p class="note"><Badge kind="warn" text="No longer in the codex" /> This unit uses the datasheet saved when it was added.</p>
    {/if}
    {#if owner}
      <p class="note">
        Dedicated transport for <a href={href('muster', armyId, 'unit', owner.uid)}>{unitName(owner)}</a>. It counts as its own
        {ROLE_NAMES[effectiveRole(sheet, army)]} unit for force organization.
      </p>
    {/if}

    <label class="field-label">
      <span>Unit name (optional)</span>
      <input
        class="field"
        value={unit.label ?? ''}
        placeholder={sheet.name}
        onchange={(e) => update({ ...unit, label: (e.target as HTMLInputElement).value.trim() || undefined })}
      />
    </label>

    {#if isCustom(unit)}
      <h2>Datasheet</h2>
      <div class="custom">
        <div class="roles">
          {#each ROLES as r (r)}
            <button type="button" class="chip" class:on={sheet.role === r} onclick={() => patchSheet((s) => (s.role = r))}>{ROLE_NAMES[r]}</button>
          {/each}
        </div>
        <div class="grid3">
          <label class="cell"><span>OS</span><input type="number" inputmode="numeric" value={sheet.os} onchange={(e) => setNum(e, (s, v) => (s.os = v))} /></label>
          <label class="cell"><span>Pts / model</span><input type="number" inputmode="numeric" value={sheet.models[0].pts} onchange={(e) => setNum(e, (s, v) => (s.models[0].pts = v))} /></label>
          <label class="cell"><span>Max models</span><input type="number" inputmode="numeric" value={sheet.models[0].max} onchange={(e) => setNum(e, (s, v) => (s.models[0].max = Math.max(1, v)))} /></label>
        </div>
        <div class="stats">
          {#each STAT_KEYS as k (k)}
            <label class="cell"><span>{LABEL[k]}</span><input type="number" inputmode="numeric" value={sheet.models[0][k]} onchange={(e) => setNum(e, (s, v) => (s.models[0][k] = v))} /></label>
          {/each}
        </div>
      </div>
    {/if}

    <h2>Models</h2>
    {#each unit.groups as g, i (i)}
      {@const r = range(sheet, g.profile)}
      {@const variants = variantsOf(sheet, g.profile)}
      {@const outside = r && (counts[g.profile] < r.min || counts[g.profile] > r.max)}
      <section class="group" aria-label="{g.count} × {g.profile}">
        {#if variants.length > 1}
          <select
            class="field profile"
            aria-label="Profile"
            value={g.profile}
            onchange={(e) => update(changeProfile(unit, i, (e.target as HTMLSelectElement).value, sheet))}
          >
            {#each variants as v (v.name)}<option value={v.name}>{v.name} ({v.pts} pts)</option>{/each}
          </select>
        {:else}
          <h3 class="profile-name">{g.profile}</h3>
        {/if}
        <Stepper label="Models" value={g.count} tone={outside ? 'warn' : 'plain'} onchange={(n) => update(setGroupCount(unit, i, n))} />
        {#if outside && r}
          <p class="warn">The datasheet allows {r.min === r.max ? r.min : `${r.min}–${r.max}`} {g.profile}.</p>
        {/if}
        {#if g.count > 1}
          <button type="button" class="btn btn-quiet split" onclick={() => update(splitGroup(unit, i, 1))}>
            Split off 1 model for different wargear
          </button>
        {/if}
        <LoadoutEditor {unit} idx={i} {sheet} onchange={update} />
      </section>
    {/each}
    <button type="button" class="btn" onclick={() => (addingModel = true)}><Icon name="plus" size={18} />Add model</button>

    {#if sheet.upgrades.length}
      <h2>Upgrades</h2>
      <ul class="upgrades">
        {#each sheet.upgrades as up (up.id)}
          <li>
            <div class="up-head">
              <strong>{up.name}</strong>
              <span class="up-cost"
                >{upgradeCost(sheet, up)} pts / {up.per}{upgradeCost(sheet, up) !== up.cost
                  ? ` (${up.cost} + ${upgradeCost(sheet, up) - up.cost} option)`
                  : ''}</span
              >
            </div>
            {#if up.text}<p class="up-text">{up.text}</p>{/if}
            {#if up.per === 'model'}
              <Stepper label="Models with it" value={upgradeCount(up.id)} max={totalModels} onchange={(n) => update(setUpgrade(unit, up.id, n))} />
            {:else}
              <button
                type="button"
                class="btn toggle"
                class:on={upgradeCount(up.id) > 0}
                aria-pressed={upgradeCount(up.id) > 0}
                onclick={() => update(setUpgrade(unit, up.id, upgradeCount(up.id) > 0 ? 0 : 1))}
              >
                {upgradeCount(up.id) > 0 ? 'Taken' : 'Take upgrade'}
              </button>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}

    {#if transportSheets.length || transports.length}
      <h2>Dedicated transport</h2>
      {#if transports.length}
        <ul class="rows inset">
          {#each transports as t (t.uid)}
            <li><a href={href('muster', armyId, 'unit', t.uid)}>{unitName(t)}<span class="row-meta">{unitPoints(t, codex).total} pts</span></a></li>
          {/each}
        </ul>
      {/if}
      {#if !transports.length && sheet.dedicatedTransportMaxModels !== undefined && modelTotal > sheet.dedicatedTransportMaxModels}
        <p class="note">Only a unit of {sheet.dedicatedTransportMaxModels} may take a Dedicated Transport.</p>
      {/if}
      <!-- A unit may take only 1 Dedicated Transport: the choices go once it has one. -->
      <div class="transport-add">
        {#each transports.length || (sheet.dedicatedTransportMaxModels !== undefined && modelTotal > sheet.dedicatedTransportMaxModels) ? [] : transportSheets as ts (ts.id)}
          <button type="button" class="btn" onclick={() => saveArmy(attachTransport(army, unit.uid, ts))}>
            <Icon name="plus" size={18} />Add {ts.name}
          </button>
        {/each}
      </div>
    {/if}

    <details class="gm-changes">
      <summary>GM changes <span>stats, weapons and points</span></summary>
      <OverridesEditor {unit} {sheet} onchange={update} />
    </details>
  </div>

  <Sheet open={addingModel} title="Add model" onclose={() => (addingModel = false)}>
    <ul class="choices">
      {#each sheet.models as m (m.name)}
        <li>
          <button
            type="button"
            onclick={() => {
              update(addGroup(unit, sheet, m.name));
              addingModel = false;
            }}><span>{m.name}</span><span class="row-meta">{m.pts} pts</span></button
          >
        </li>
      {/each}
    </ul>
  </Sheet>

  <Sheet open={confirmDelete} title="Remove unit" onclose={() => (confirmDelete = false)}>
    <p class="confirm">
      Remove {unitName(unit)} from {army.name}?{#if transports.length} Its dedicated transport is removed too.{/if}
    </p>
    <div class="confirm-actions">
      <button
        type="button"
        class="btn btn-primary"
        onclick={() => {
          saveArmy(removeUnit(army, unit.uid));
          confirmDelete = false;
          go(army.id);
        }}>Remove unit</button
      >
      <button type="button" class="btn btn-quiet" onclick={() => (confirmDelete = false)}>Keep it</button>
    </div>
  </Sheet>
{:else}
  <p class="page">This unit is not in the army. <a href={href('muster', armyId)}>Back to the army</a></p>
{/if}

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
    align-items: baseline;
    justify-content: space-between;
  }
  .unit-pts {
    color: var(--bone-muted);
  }
  .unit-pts strong {
    color: var(--gold);
    font-size: 2.5rem;
    font-weight: 800;
    line-height: 1;
  }
  .army-pts {
    color: var(--bone-muted);
    font-size: var(--text-sm);
  }
  .army-pts strong {
    color: var(--bone);
    font-size: var(--text-lg);
  }
  .lines {
    margin: 0;
    padding: 0;
    list-style: none;
    color: var(--bone-muted);
    font-size: var(--text-sm);
  }
  .lines li {
    display: flex;
    justify-content: space-between;
    padding: 2px 0;
  }
  .gmline {
    color: var(--gold);
  }
  .note {
    color: var(--bone-muted);
    font-size: var(--text-sm);
  }
  .field-label span {
    display: block;
    margin-bottom: var(--space-1);
    color: var(--bone-muted);
    font-size: var(--text-sm);
    font-weight: 700;
  }
  h2 {
    margin-top: var(--space-4);
    font-family: var(--font-display);
    font-size: var(--text-xl);
    font-weight: 700;
  }
  .group {
    display: grid;
    gap: var(--space-2);
    padding: var(--space-3);
    border: 1px solid var(--iron-line);
    border-radius: var(--radius);
    background: var(--iron-2);
  }
  .profile-name {
    font-size: var(--text-md);
    font-weight: 800;
  }
  .profile {
    font-weight: 700;
  }
  .warn {
    color: var(--crimson-text);
    font-size: var(--text-sm);
  }
  .split {
    justify-self: start;
    padding-left: 0;
    color: var(--gold);
  }
  .upgrades {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .upgrades li {
    display: grid;
    gap: var(--space-2);
    padding: var(--space-3);
    border: 1px solid var(--iron-line);
    border-radius: var(--radius);
    background: var(--iron-2);
  }
  .up-head {
    display: flex;
    justify-content: space-between;
    gap: var(--space-3);
  }
  .up-cost {
    color: var(--gold);
    font-size: var(--text-sm);
    font-weight: 700;
    white-space: nowrap;
  }
  .up-text {
    color: var(--bone-muted);
    font-family: var(--font-prose);
    font-size: var(--text-sm);
    line-height: 1.5;
  }
  .toggle.on {
    border-color: var(--gold);
    color: var(--gold);
  }
  .inset {
    margin: 0 calc(-1 * var(--space-4));
  }
  .transport-add {
    display: grid;
    gap: var(--space-2);
  }
  .gm-changes {
    margin-top: var(--space-4);
    padding: var(--space-3);
    border: 1px solid var(--gold-dim);
    border-radius: var(--radius);
  }
  .gm-changes summary {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    min-height: var(--tap);
    color: var(--gold);
    font-weight: 800;
    cursor: pointer;
  }
  .gm-changes summary span {
    color: var(--bone-faint);
    font-size: var(--text-sm);
    font-weight: 500;
  }
  .gm-changes[open] summary {
    margin-bottom: var(--space-3);
  }
  .custom {
    display: grid;
    gap: var(--space-3);
  }
  .roles {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .chip {
    min-height: var(--tap);
    padding: 0 var(--space-3);
    border: 1px solid var(--iron-line);
    border-radius: var(--radius);
    background: var(--iron-2);
    color: var(--bone);
    font-weight: 700;
  }
  .chip.on {
    border-color: var(--gold);
    color: var(--gold);
  }
  .grid3 {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: var(--space-2);
  }
  .stats {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: var(--space-1);
  }
  .cell {
    display: grid;
    gap: 2px;
  }
  .cell span {
    color: var(--bone-muted);
    font-size: var(--text-xs);
    font-weight: 800;
    letter-spacing: 0.04em;
    text-align: center;
    text-transform: uppercase;
  }
  .cell input {
    width: 100%;
    min-width: 0;
    height: var(--tap);
    border: 1px solid var(--iron-line);
    border-radius: var(--radius);
    background: var(--iron-0);
    color: var(--bone);
    font-weight: 700;
    text-align: center;
    appearance: textfield;
  }
  .choices {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .choices button {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
    min-height: 48px;
    padding: 0;
    border: 0;
    border-bottom: 1px solid var(--iron-line);
    background: none;
    color: var(--bone);
    text-align: left;
  }
  .confirm {
    margin-bottom: var(--space-4);
  }
  .confirm-actions {
    display: grid;
    gap: var(--space-2);
  }
</style>
