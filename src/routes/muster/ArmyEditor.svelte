<script lang="ts">
  import type { Role } from '../../lib/data/types';
  import { duplicateArmy, profileCounts, type ArmyUnit } from '../../lib/domain/army';
  import { effectiveRole, ROLE_NAMES } from '../../lib/domain/forceOrg';
  import { armyPoints, unitPoints } from '../../lib/domain/points';
  import { href } from '../../lib/router';
  import { exportArmy } from '../../lib/storage/share';
  import { deleteArmy, saveArmy, settings } from '../../lib/storage/stores.svelte';
  import Badge from '../../lib/ui/Badge.svelte';
  import Header from '../../lib/ui/Header.svelte';
  import Icon from '../../lib/ui/Icon.svelte';
  import Sheet from '../../lib/ui/Sheet.svelte';
  import { codex, findArmy, go, sheetOf, unitName } from './edit.svelte';
  import ForceOrgPanel from './ForceOrgPanel.svelte';

  let { armyId }: { armyId: string } = $props();
  const army = $derived(findArmy(armyId));
  const ROLES: Role[] = ['HQ', 'CMD', 'BTL', 'SPC', 'ADV'];

  $effect(() => {
    if (army && settings.value.lastArmyId !== army.id) settings.value = { ...settings.value, lastArmyId: army.id };
  });

  const owners = $derived((army?.units ?? []).filter((u) => !u.dedicatedTo));
  const byRole = (r: Role) => owners.filter((u) => army && effectiveRole(sheetOf(u).sheet, army) === r);
  const transportsOf = (uid: string) => (army?.units ?? []).filter((u) => u.dedicatedTo === uid);
  const hasGmChange = (u: ArmyUnit) =>
    u.pointsOverride !== null || Object.keys(u.statOverrides).length > 0 || Object.keys(u.weaponOverrides).length > 0;
  const summary = (u: ArmyUnit) =>
    Object.entries(profileCounts(u))
      .map(([p, n]) => `${n} ${p}`)
      .join(', ');

  let menu = $state(false);
  let confirmDelete = $state(false);
  let sharing = $state(false);
  let copied = $state(false);
  const code = $derived(army && sharing ? exportArmy(army) : '');

  function rename(e: Event) {
    const name = (e.target as HTMLInputElement).value.trim();
    if (army && name && name !== army.name) saveArmy({ ...army, name });
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      copied = true;
    } catch {
      copied = false;
    }
  }
</script>

{#snippet actions()}
  <button type="button" class="btn btn-quiet" aria-label="Army options" onclick={() => (menu = true)}>
    <Icon name="more" />
  </button>
{/snippet}

<Header title={army?.name ?? 'Army not found'} back={href('muster')} actions={army ? actions : undefined} />

{#if army}
  <div class="total">
    <p><strong data-testid="army-total">{armyPoints(army, codex)}</strong> pts</p>
    <!-- Dedicated transports are units of their own for force size (they list under their unit). -->
    <p class="sub">{army.units.length} {army.units.length === 1 ? 'unit' : 'units'}</p>
  </div>

  <ForceOrgPanel {army} />

  {#each ROLES as r (r)}
    {@const units = byRole(r)}
    {#if units.length}
      <h2 class="section-title">{ROLE_NAMES[r]}</h2>
      <ul class="rows">
        {#each units as u (u.uid)}
          {@const { missing } = sheetOf(u)}
          <li>
            <a href={href('muster', army.id, 'unit', u.uid)}>
              <span class="unit">
                <span class="name">{unitName(u)}</span>
                <span class="sub">{summary(u)}</span>
                {#if missing || hasGmChange(u) || u.review?.length}
                  <span class="badges">
                    {#if u.review?.length}<Badge kind="warn" text="Needs a decision" />{/if}
                    {#if missing}<Badge kind="warn" text="No longer in the codex" />{/if}
                    {#if hasGmChange(u)}<Badge kind="gm" />{/if}
                  </span>
                {/if}
              </span>
              <span class="pts">{unitPoints(u, codex).total}</span>
            </a>
          </li>
          {#each transportsOf(u.uid) as t (t.uid)}
            <li class="transport">
              <a href={href('muster', army.id, 'unit', t.uid)}>
                <span class="unit">
                  <span class="name">{unitName(t)}</span>
                  <span class="sub">Dedicated transport · {ROLE_NAMES[effectiveRole(sheetOf(t).sheet, army)]}</span>
                  {#if t.review?.length}<span class="badges"><Badge kind="warn" text="Needs a decision" /></span>{/if}
                </span>
                <span class="pts">{unitPoints(t, codex).total}</span>
              </a>
            </li>
          {/each}
        {/each}
      </ul>
    {/if}
  {/each}

  {#if !army.units.length}
    <p class="empty">No units yet. Add your first unit to start the army.</p>
  {/if}

  <div class="add">
    <a class="btn btn-primary" href={href('muster', army.id, 'add')}><Icon name="plus" size={20} />Add unit</a>
  </div>

  <Sheet open={menu} title="Army" onclose={() => ((menu = false), (confirmDelete = false), (sharing = false))}>
    <label class="label" for="army-name">Name</label>
    <input id="army-name" class="field" value={army.name} onchange={rename} />

    <div class="menu">
      <button type="button" class="btn" onclick={() => ((sharing = !sharing), (copied = false))}>
        <Icon name="share" size={20} />Share code
      </button>
      {#if sharing}
        <textarea class="field code" readonly rows="4" value={code} aria-label="Army share code"></textarea>
        <button type="button" class="btn" onclick={copy}>{copied ? 'Copied' : 'Copy code'}</button>
      {/if}
      <button
        type="button"
        class="btn"
        onclick={() => {
          const copyArmy = duplicateArmy(army);
          saveArmy(copyArmy);
          menu = false;
          go(copyArmy.id);
        }}>Duplicate army</button
      >
      {#if confirmDelete}
        <p class="confirm">Delete “{army.name}”? This cannot be undone.</p>
        <button
          type="button"
          class="btn btn-primary"
          onclick={() => {
            deleteArmy(army.id);
            menu = false;
            go();
          }}>Delete army</button
        >
        <button type="button" class="btn btn-quiet" onclick={() => (confirmDelete = false)}>Keep it</button>
      {:else}
        <button type="button" class="btn btn-danger" onclick={() => (confirmDelete = true)}>
          <Icon name="trash" size={20} />Delete army…
        </button>
      {/if}
    </div>
  </Sheet>
{:else}
  <p class="empty">This army is not on this phone. <a href={href('muster')}>All armies</a></p>
{/if}

<style>
  .total {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    padding: var(--space-4);
  }
  .total p:first-child {
    color: var(--bone-muted);
    font-size: var(--text-lg);
  }
  .total strong {
    color: var(--gold);
    font-family: var(--font-ui);
    font-size: 2.75rem;
    font-weight: 800;
    line-height: 1;
  }
  .sub {
    color: var(--bone-muted);
    font-size: var(--text-sm);
  }
  h2.section-title {
    margin: 0;
  }
  .unit {
    display: grid;
    gap: 2px;
    min-width: 0;
    padding: var(--space-1) 0;
  }
  .name {
    font-weight: 700;
  }
  .badges {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
    margin-top: 2px;
  }
  .pts {
    color: var(--gold);
    font-weight: 800;
  }
  .transport a {
    padding-left: var(--space-6) !important;
    background: var(--iron-0) !important;
  }
  .empty {
    padding: var(--space-5) var(--space-4) 0;
    color: var(--bone-muted);
  }
  .add {
    position: sticky;
    bottom: calc(var(--tabbar-h) + var(--safe-bottom) + var(--space-3));
    display: grid;
    padding: var(--space-5) var(--space-4) 0;
  }
  .add .btn {
    box-shadow: var(--shadow-plate);
  }
  .label {
    display: block;
    margin-bottom: var(--space-2);
    color: var(--bone-muted);
    font-size: var(--text-sm);
  }
  .menu {
    display: grid;
    gap: var(--space-2);
    margin-top: var(--space-4);
  }
  .code {
    padding: var(--space-3);
    font-family: ui-monospace, monospace;
    font-size: var(--text-xs);
    word-break: break-all;
  }
  .confirm {
    padding: var(--space-2) 0;
    color: var(--crimson-text);
    font-weight: 700;
  }
</style>
