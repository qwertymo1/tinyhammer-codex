/**
 * Expected values for the browser tests, worked out from the live data files with the app's own
 * domain code, so a points or stat edit in data/ moves the tests with it instead of failing CI.
 */
import { readDataDir } from '../src/lib/data/readFiles';
import { buildCodex } from '../src/lib/data/validate';
import { newUnit } from '../src/lib/domain/army';
import { baseStats, modelProfiles } from '../src/lib/domain/battle';
import { unitPoints, weaponCost } from '../src/lib/domain/points';
import { woundTarget } from '../src/lib/domain/rules';
import { target } from '../src/lib/ui/format';

const codex = buildCodex(readDataDir());
const tactical = newUnit(codex.units['tactical-astartes']);
const profiles = modelProfiles(tactical);
const firstProfile = tactical.groups[0].profile;

export const TACTICAL_PTS = String(unitPoints(tactical, codex).total);
export const TACTICAL_WITH_PLASMA = String(
  unitPoints(tactical, codex).total + weaponCost('Plasma Gun', codex)! - weaponCost('Boltgun', codex)!,
);
export const TACTICAL_MODELS = profiles.length;
/** Leader phase order with Priority 7: highest Ld among the unit's models + 7. */
export const TACTICAL_LEADER_ORDER_P7 = String(Math.max(...profiles.map((p) => baseStats(tactical, p, codex).ld)) + 7);
/** Shooting roll needed by the first model after one Broken marker. */
export const TACTICAL_SR_BROKEN_1 = `SR ${target(baseStats(tactical, firstProfile, codex).sr + 1)}`;
const s5t4 = woundTarget(codex.woundChart, 5, 4);
export const WOUND_S5_T4 = s5t4 === null ? '–' : `${s5t4}+`;

const captain = newUnit(codex.units['astartes-captain']);
export const CAPTAIN_PTS = String(unitPoints(captain, codex).total);
/** Captain swapping the Boltgun for a Power Sword through the x2 Captain Weapons option. */
export const CAPTAIN_X2_SWORD = String(
  unitPoints(captain, codex).total + 2 * weaponCost('Power Sword', codex)! - weaponCost('Boltgun', codex)!,
);
