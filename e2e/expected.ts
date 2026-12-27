/**
 * Expected values for the browser tests, worked out from the live data files with the app's own
 * domain code, so a points or stat edit in data/ moves the tests with it instead of failing CI.
 */
import { readDataDir } from '../src/lib/data/readFiles';
import { buildCodex } from '../src/lib/data/validate';
import { newArmy, newUnit } from '../src/lib/domain/army';
import { attackLines } from '../src/lib/domain/attacks';
import { baseStats, modelProfiles, newGame, setPriority, turnOrder } from '../src/lib/domain/battle';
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
export const TACTICAL_W = baseStats(tactical, firstProfile, codex).w;
const gameOf = (u: typeof tactical) => newGame({ ...newArmy('T'), units: [u] }, codex, null);
const rolled = setPriority(gameOf(tactical), tactical.uid, 7);
const order = turnOrder(tactical, rolled.units[tactical.uid], codex)!;
export const TACTICAL_ORDER_P7 = `Move ${order.move} · Shoot ${order.shoot} · Fight ${order.charge}`;
export const TACTICAL_BOLTGUN_HIT = attackLines(tactical, rolled.units[tactical.uid], codex, 4).ranged.find((l) => l.name === 'Boltgun')!.hit!;
const contemptor = newUnit(codex.units['contemptor-dreadnought']);
const fist = (t: number) =>
  `${attackLines(contemptor, gameOf(contemptor).units[contemptor.uid], codex, t).melee.find((l) => l.name === 'Dreadnought Power Fist')!.wound}+`;
export const CONTEMPTOR_FIST_T4 = fist(4);
export const CONTEMPTOR_FIST_T9 = fist(9);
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
