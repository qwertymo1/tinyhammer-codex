import { loadCodex, loadUpdates } from '../data/codex';
import type { UpdateEntry } from '../data/types';
import type { Army } from '../domain/army';
import { migrateArmy } from '../domain/migrate';
import { BEFORE_LOG, unseenUpdates } from '../domain/updates';
import { persisted } from './persist.svelte';
import { armies, games, settings } from './stores.svelte';

/** What an update changed on one saved unit, kept until the player acknowledges it. */
export interface UnitReport {
  armyId: string;
  uid: string;
  notes: string[];
}

interface UpdateState {
  /** Id of the newest update acknowledged on this phone. */
  seen: string;
  report: UnitReport[];
  /** The one-time check of units edited before armies updated themselves has run. */
  rechecked?: boolean;
}

const parse = (raw: unknown) => {
  const r = raw as Partial<UpdateState> | null;
  if (!r || typeof r !== 'object' || typeof r.seen !== 'string') return null;
  return { value: { seen: r.seen, report: Array.isArray(r.report) ? r.report : [], rechecked: r.rechecked === true } as UpdateState };
};

const state = persisted<UpdateState | null>('thc.updates', null, parse);
const all = loadUpdates();
const newest = all[0]?.id ?? '';

/** Brings every saved army up to the current datasheets; a failure leaves that army as it was. */
export function refreshArmies(recheck = false): UnitReport[] {
  const report: UnitReport[] = [];
  let changed = false;
  const next = armies.value.map((a): Army => {
    try {
      const r = migrateArmy(a, loadCodex(a.faction), recheck);
      if (r.army !== a) changed = true;
      report.push(...r.report.map((u) => ({ armyId: a.id, ...u })));
      return r.army;
    } catch (e) {
      console.error('Could not update an army', e);
      return a;
    }
  });
  if (changed) armies.value = next;
  return report;
}

/** Runs once as the app opens, before anything renders. */
export function startUpdates(): void {
  if (!state.value) {
    // Without storage the answer could not be remembered, so do not ask on every open.
    const used =
      !state.error &&
      (armies.value.length > 0 || games.value.length > 0 || settings.value.lastArmyId !== null || !!navigator.serviceWorker?.controller);
    state.value = { seen: used ? BEFORE_LOG : newest, report: [] };
  }
  const first = !state.value.rechecked;
  const report = refreshArmies(first);
  if (first || report.length) state.value = { ...state.value, report: [...state.value.report, ...report], rechecked: true };
}

export const updates = {
  all,
  /** Updates still to acknowledge, newest first; the app stays behind the What changed screen until then. */
  get unseen(): UpdateEntry[] {
    return state.value ? unseenUpdates(all, state.value.seen) : [];
  },
  get report(): UnitReport[] {
    return state.value?.report ?? [];
  },
  acknowledge(): void {
    state.value = { seen: newest, report: [], rechecked: true };
  },
};
