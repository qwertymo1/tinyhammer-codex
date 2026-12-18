import { loadCodex } from '../../lib/data/codex';
import type { Datasheet } from '../../lib/data/types';
import { replaceUnit, resolveSheet, type Army, type ArmyUnit } from '../../lib/domain/army';
import { href } from '../../lib/router';
import { armies, saveArmy } from '../../lib/storage/stores.svelte';

export const codex = loadCodex();

export const isCustom = (u: ArmyUnit) => u.sheetId.startsWith('custom:');

/** The unit's sheet; `missing` only for codex units that have since been removed (never custom units). */
export function sheetOf(u: ArmyUnit): { sheet: Datasheet; missing: boolean } {
  const r = resolveSheet(u, codex);
  return { sheet: r.sheet, missing: r.missing && !isCustom(u) };
}

export const unitName = (u: ArmyUnit) => u.label || sheetOf(u).sheet.name;

/** Saves an edited unit back into its army. */
export function saveUnit(army: Army, unit: ArmyUnit): void {
  saveArmy(replaceUnit(army, unit, codex));
}

export const go = (...parts: string[]) => {
  location.hash = href('muster', ...parts);
};

/**
 * The army as a plain object (not a reactive proxy), so domain functions can structuredClone it.
 * Reading it inside $derived still tracks changes to the store.
 */
export function findArmy(id: string): Army | undefined {
  const a = armies.value.find((x) => x.id === id);
  return a ? ($state.snapshot(a) as Army) : undefined;
}
