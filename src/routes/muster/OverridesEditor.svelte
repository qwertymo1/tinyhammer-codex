<script lang="ts">
  import { STAT_KEYS, type Datasheet, type Stats, type WeaponProfile } from '../../lib/data/types';
  import { resolveWeapon } from '../../lib/data/weapons';
  import { setStatOverride, setWeaponOverride, type ArmyUnit } from '../../lib/domain/army';
  import { unitPoints } from '../../lib/domain/points';
  import { codex } from './edit.svelte';

  /** GM changes: stats, weapon profiles and points. Changed values are gold with a reset. */
  let { unit, sheet, onchange }: { unit: ArmyUnit; sheet: Datasheet; onchange: (u: ArmyUnit) => void } = $props();

  const LABEL: Record<keyof Stats, string> = {
    m: 'M', adv: 'Adv', sr: 'SR', cr: 'CR', sv: 'Sv', a: 'A', s: 'S', t: 'T', w: 'W', ld: 'Ld', cmd: 'Cmd', int: 'Int',
  };
  type WField = 'range' | 'attacks' | 'hit' | 'ap' | 's' | 'd';
  const WFIELDS: { key: WField; label: string; num: boolean }[] = [
    { key: 'range', label: 'Range', num: false },
    { key: 'attacks', label: 'A', num: false },
    { key: 'hit', label: 'Hit', num: true },
    { key: 'ap', label: 'AP', num: true },
    { key: 's', label: 'S', num: false },
    { key: 'd', label: 'D', num: false },
  ];

  const profiles = $derived([...new Set(unit.groups.map((g) => g.profile))]);
  const base = (profile: string) => sheet.models.find((m) => m.name === profile);

  /** Weapon profiles carried by the unit, keyed the way weaponOverrides expects. */
  const weaponRows = $derived.by(() => {
    const names = [...new Set(unit.groups.flatMap((g) => g.loadout.map((i) => i.name)))];
    const rows: { key: string; label: string; profile: WeaponProfile }[] = [];
    const seen = new Set<string>();
    for (const n of names) {
      const w = resolveWeapon(n, codex.weapons)?.weapon;
      // Two loadout names can be one weapon ("Heavy Bolter", "Twin-Linked Heavy Bolter"): one row each.
      if (!w || seen.has(w.name)) continue;
      seen.add(w.name);
      w.profiles.forEach((p, i) =>
        rows.push({ key: i === 0 ? w.name : `${w.name}/${p.name}`, label: i === 0 ? w.name : `${w.name}: ${p.name}`, profile: p }),
      );
    }
    return rows;
  });

  function stat(profile: string, key: keyof Stats, raw: string) {
    const b = base(profile)?.[key];
    const v = raw.trim() === '' ? null : Number(raw);
    if (v !== null && !Number.isFinite(v)) return;
    onchange(setStatOverride(unit, profile, key, v === null || v === b ? null : v));
  }

  function weapon(key: string, field: WField, raw: string, num: boolean, orig: WeaponProfile) {
    const t = raw.trim();
    if (t === '') return onchange(setWeaponOverride(unit, key, field, null));
    const v = num ? Number(t) : t;
    if (num && !Number.isFinite(v)) return;
    onchange(setWeaponOverride(unit, key, field, v === orig[field] ? null : (v as never)));
  }

  const computed = $derived(unitPoints(unit, codex).computed);
</script>

<div class="gm">
  <section>
    <h3>Points</h3>
    <div class="pts-row">
      <label class="cell" class:changed={unit.pointsOverride !== null}>
        <span>Unit points</span>
        <input
          type="number"
          inputmode="numeric"
          value={unit.pointsOverride ?? computed}
          onchange={(e) => {
            const v = Number((e.target as HTMLInputElement).value);
            onchange({ ...unit, pointsOverride: Number.isFinite(v) && v !== computed ? v : null });
          }}
        />
      </label>
      {#if unit.pointsOverride !== null}
        <button type="button" class="btn btn-quiet" onclick={() => onchange({ ...unit, pointsOverride: null })}>
          Reset to {computed}
        </button>
      {/if}
    </div>
  </section>

  {#each profiles as p (p)}
    {@const b = base(p)}
    {#if b}
      <section>
        <h3>{p}</h3>
        <div class="stats">
          {#each STAT_KEYS as k (k)}
            {@const ov = unit.statOverrides[p]?.[k]}
            <label class="cell" class:changed={ov !== undefined}>
              <span>{LABEL[k]}</span>
              <input type="number" inputmode="numeric" value={ov ?? b[k]} onchange={(e) => stat(p, k, (e.target as HTMLInputElement).value)} />
            </label>
          {/each}
        </div>
        {#if unit.statOverrides[p]}
          <button type="button" class="btn btn-quiet reset" onclick={() => onchange({ ...unit, statOverrides: Object.fromEntries(Object.entries(unit.statOverrides).filter(([k]) => k !== p)) })}>
            Reset {p} to the codex
          </button>
        {/if}
      </section>
    {/if}
  {/each}

  {#each weaponRows as r (r.key)}
    <section>
      <h3>{r.label}</h3>
      <div class="weapon">
        {#each WFIELDS as f (f.key)}
          {@const ov = unit.weaponOverrides[r.key]?.[f.key]}
          <label class="cell" class:changed={ov !== undefined}>
            <span>{f.label}</span>
            <input
              type={f.num ? 'number' : 'text'}
              inputmode={f.num ? 'numeric' : 'text'}
              value={ov ?? r.profile[f.key]}
              onchange={(e) => weapon(r.key, f.key, (e.target as HTMLInputElement).value, f.num, r.profile)}
            />
          </label>
        {/each}
      </div>
      {#if unit.weaponOverrides[r.key]}
        <button type="button" class="btn btn-quiet reset" onclick={() => onchange({ ...unit, weaponOverrides: Object.fromEntries(Object.entries(unit.weaponOverrides).filter(([k]) => k !== r.key)) })}>
          Reset {r.label} to the codex
        </button>
      {/if}
    </section>
  {/each}
</div>

<style>
  .gm {
    display: grid;
    gap: var(--space-4);
  }
  h3 {
    margin-bottom: var(--space-2);
    font-size: var(--text-sm);
    font-weight: 800;
  }
  .stats {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: var(--space-1);
  }
  .weapon {
    display: grid;
    grid-template-columns: 1.4fr 1fr 1fr 1fr 1fr 1fr;
    gap: var(--space-1);
  }
  .pts-row {
    display: flex;
    align-items: end;
    gap: var(--space-2);
  }
  .pts-row .cell {
    width: 8rem;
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
    padding: 0 2px;
    border: 1px solid var(--iron-line);
    border-radius: var(--radius);
    background: var(--iron-0);
    color: var(--bone);
    font-weight: 700;
    text-align: center;
    -moz-appearance: textfield;
    appearance: textfield;
  }
  .cell input::-webkit-inner-spin-button,
  .cell input::-webkit-outer-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }
  .cell input:focus {
    outline: none;
    border-color: var(--bone-muted);
  }
  .changed span {
    color: var(--gold);
  }
  .changed input {
    border-color: var(--gold);
    color: var(--gold);
  }
  .reset {
    margin-top: var(--space-1);
    padding-left: 0;
    color: var(--gold);
  }
</style>
