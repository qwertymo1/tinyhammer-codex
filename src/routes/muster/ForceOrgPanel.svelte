<script lang="ts">
  import type { Role } from '../../lib/data/types';
  import type { Army } from '../../lib/domain/army';
  import { checkForceOrg, effectiveRole, ROLE_NAMES } from '../../lib/domain/forceOrg';
  import { saveArmy } from '../../lib/storage/stores.svelte';
  import Icon from '../../lib/ui/Icon.svelte';
  import Sheet from '../../lib/ui/Sheet.svelte';
  import { codex, sheetOf } from './edit.svelte';

  /** Force organization check (warnings only) and Chapter Tactics choice. */
  let { army }: { army: Army } = $props();

  const ROLES: Role[] = ['HQ', 'CMD', 'BTL', 'SPC', 'ADV'];
  const warnings = $derived(checkForceOrg(army, codex));
  const counts = $derived.by(() => {
    const n: Record<Role, number> = { HQ: 0, CMD: 0, BTL: 0, SPC: 0, ADV: 0 };
    for (const u of army.units) if (!u.dedicatedTo) n[effectiveRole(sheetOf(u).sheet, army)]++;
    return n;
  });
  const tacticsChoices = Object.values(codex.units)
    .filter((u) => u.role === 'SPC' || u.role === 'ADV')
    .sort((a, b) => a.name.localeCompare(b.name));
  const tacticsNames = $derived(army.chapterTactics.map((id) => codex.units[id]?.name ?? id));
  let choosing = $state(false);

  function toggleTactic(id: string) {
    const has = army.chapterTactics.includes(id);
    saveArmy({ ...army, chapterTactics: has ? army.chapterTactics.filter((x) => x !== id) : [...army.chapterTactics, id] });
  }
</script>

<section class="panel" class:bad={warnings.length > 0} aria-label="Force organization">
  <dl class="counts">
    {#each ROLES as r (r)}
      <div title={ROLE_NAMES[r]}><dt><abbr title={ROLE_NAMES[r]}>{r}</abbr></dt><dd>{counts[r]}</dd></div>
    {/each}
  </dl>
  {#if warnings.length}
    <ul class="warnings">
      {#each warnings as w, i (i)}
        <li><Icon name="alert" size={16} />{w.message}</li>
      {/each}
    </ul>
  {:else if army.units.length}
    <p class="ok">Force organization is legal.</p>
  {/if}
  <button type="button" class="tactics" onclick={() => (choosing = true)}>
    <span>Chapter Tactics</span>
    <span class="chosen">{tacticsNames.length ? tacticsNames.join(', ') : 'None'}</span>
  </button>
</section>

<Sheet open={choosing} title="Chapter Tactics" onclose={() => (choosing = false)}>
  <p class="help">
    Choose up to 3 datasheets: Special becomes Battleline, Advanced becomes Special. Land Raiders cannot be chosen.
  </p>
  <ul class="choices">
    {#each tacticsChoices as u (u.id)}
      <li>
        <label>
          <input type="checkbox" checked={army.chapterTactics.includes(u.id)} onchange={() => toggleTactic(u.id)} />
          <span>{u.name}</span>
          <span class="role">{ROLE_NAMES[u.role]}</span>
        </label>
      </li>
    {/each}
  </ul>
</Sheet>

<style>
  .panel {
    display: grid;
    gap: var(--space-3);
    margin: 0 var(--space-4);
    padding: var(--space-3);
    border: 1px solid var(--iron-line);
    border-radius: var(--radius);
    background: var(--iron-2);
  }
  .panel.bad {
    border-color: var(--crimson);
  }
  .counts {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    margin: 0;
    text-align: center;
  }
  abbr {
    text-decoration: none;
  }
  dt {
    color: var(--bone-muted);
    font-size: var(--text-xs);
    font-weight: 800;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  dd {
    margin: 0;
    font-size: var(--text-lg);
    font-weight: 800;
  }
  .warnings {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .warnings li {
    display: flex;
    gap: var(--space-2);
    color: var(--crimson-text);
    font-size: var(--text-sm);
    line-height: 1.4;
  }
  .warnings :global(svg) {
    flex: none;
    margin-top: 2px;
  }
  .ok {
    color: var(--good);
    font-size: var(--text-sm);
    font-weight: 700;
  }
  .tactics {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    min-height: var(--tap);
    padding: 0;
    border: 0;
    border-top: 1px solid var(--iron-line);
    background: none;
    color: var(--bone);
    font-size: var(--text-sm);
    font-weight: 700;
    text-align: left;
  }
  .chosen {
    overflow: hidden;
    color: var(--gold);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .help {
    margin-bottom: var(--space-3);
    color: var(--bone-muted);
    font-size: var(--text-sm);
  }
  .choices {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .choices label {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: 48px;
    border-bottom: 1px solid var(--iron-line);
  }
  .choices input {
    width: 22px;
    height: 22px;
    accent-color: var(--gold);
  }
  .choices span:nth-child(2) {
    flex: 1;
  }
  .role {
    color: var(--bone-muted);
    font-size: var(--text-sm);
  }
</style>
