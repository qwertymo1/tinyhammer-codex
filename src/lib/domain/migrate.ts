import type { Codex, Datasheet, Item, Stats, Weapon } from '../data/types';
import beforeLog from './before-log.json';
import { STAT_KEYS } from '../data/types';
import { resolveWeapon } from '../data/weapons';
import { changeProfile, defaultLoadout, doubledPick, originOf, profileCounts, setStatOverride, setUpgrade, type Army, type ArmyUnit, type ModelGroup } from './army';
import { isPairedList, optionPremium } from './options';
import { withReviews, type Review, type ReviewAction } from './review';

/**
 * Brings saved armies up to the current datasheets. Every unit carries the sheet it was last saved
 * against, so the two can be compared: what has one right answer is changed, and what clashes with
 * the player's own choices becomes a question on the unit (see review.ts) and stays as built.
 * Only picks that an option used to allow are questioned; the app never enforces options.
 */

const same = (a: unknown, b: unknown): boolean => {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const x = a as Record<string, unknown>;
  const y = b as Record<string, unknown>;
  return [...new Set([...Object.keys(x), ...Object.keys(y)])].every((k) => same(x[k], y[k]));
};

/** Lower case, no punctuation, no plural s: datasheets write "Sergeant Pistols list" for "Sergeants Pistols". */
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .map((w) => (w.length > 3 ? w.replace(/s$/, '') : w))
    .join(' ');

const mentions = (text: string, name: string) => ` ${text} `.includes(` ${name} `);

/** One key for every spelling of an item, so a renamed weapon still counts as the same one. */
function keyOf(name: string, weapons: Weapon[]): string {
  const r = resolveWeapon(name, weapons);
  return r ? `${r.weapon.id}|${r.twinLinked ? 'tl' : r.twin ? 'twin' : r.quad ? 'quad' : ''}` : norm(name);
}

/**
 * The premiums at which the sheet offers `item` to a model: as an extra, or in exchange for `from`.
 * Empty when no option line offers it. Read from the option wording, like the wargear picker. A line
 * about another model type ("The Sergeant may ...") does not count, and an extra from a sponsons list
 * is a pair, so a single gun is never matched to one.
 */
function offers(sheet: Datasheet, profile: string, item: string, from: string | undefined, weapons: Weapon[], paired = false): number[] {
  const key = keyOf(item, weapons);
  const listNames = Object.keys(sheet.lists).sort((a, b) => b.length - a.length);
  const out = new Set<number>();
  for (const o of sheet.options) {
    if (o.appliesTo?.length && !o.appliesTo.includes(profile)) continue;
    const swap = /\bexchanges?\b(.*?)\b(?:with|for)\b(.*)$/is.exec(o.text);
    if (!!swap !== (from !== undefined)) continue;
    const subject = norm(o.text.split(/\b(?:exchanges?|take)\b/i)[0]);
    if (!mentions(subject, norm(profile)) && sheet.models.some((m) => mentions(subject, norm(m.name)))) continue;
    if (swap && !mentions(norm(swap[1]), norm(from!))) continue;
    let target = norm(swap ? swap[2] : (/\btake\b(.*)$/is.exec(o.text)?.[1] ?? ''));
    let hit = false;
    if (mentions(target, 'list')) {
      for (const l of listNames) {
        if (!mentions(target, norm(l))) continue;
        target = ` ${target} `.replace(` ${norm(l)} `, ' ').trim();
        if (!swap && isPairedList(l) !== paired) continue;
        hit ||= sheet.lists[l].some((n) => n.split(' & ').some((p) => keyOf(p, weapons) === key));
      }
    }
    if (hit || mentions(target, norm(item))) out.add(optionPremium(o.costNote) ?? 0);
  }
  return [...out];
}

/** Whether any list pick of `item` for `from` is marked x2. */
const isX2 = (sheet: Datasheet, profile: string, from: string, item: string) =>
  Object.keys(sheet.lists).some((l) => sheet.lists[l].includes(item) && doubledPick(sheet, profile, from, l));

const setPremium = (i: Item, premium: number) => {
  if (premium) i.premium = premium;
  else delete i.premium;
};

const plusPts = (n: number) => (n ? ` (+${n} pts option)` : '');

interface Ctx {
  old: Datasheet;
  sheet: Datasheet;
  weapons: Weapon[];
  notes: Set<string>;
  reviews: Review[];
}

function migrateGroup(g: ModelGroup, oldProfile: string, c: Ctx): ModelGroup {
  // A profile the old sheet did not have was just picked from the new one: nothing to compare.
  if (!c.old.models.some((m) => m.name === oldProfile)) return g;
  const { old, sheet, weapons, notes } = c;
  const key = (n: string) => keyOf(n, weapons);
  const profile = g.profile;
  const before = defaultLoadout(old, oldProfile);
  const now = defaultLoadout(sheet, profile);
  let load: Item[] = structuredClone(g.loadout);
  const plain = (name: string) => load.find((i) => !i.replaces && !i.premium && key(i.name) === key(name));
  const wasOffered = (i: Item) => offers(old, oldProfile, i.name, i.replaces, weapons, i.paired);
  const isOffered = (i: Item) => offers(sheet, profile, i.name, i.replaces, weapons, i.paired);
  const has = (list: Item[], name: string) => list.some((i) => key(i.name) === key(name));

  // Standard gear. One item gone and one new is a replacement: the slot carries over.
  const gone = before.filter((i) => !has(now, i.name));
  const added = now.filter((i) => !has(before, i.name));
  if (gone.length === 1 && added.length === 1 && gone[0].count === added[0].count) {
    const [from, to] = [gone[0].name, added[0].name];
    const held = plain(from);
    if (held) held.name = to;
    for (const i of load) if (i.replaces && key(i.replaces) === key(from)) i.replaces = to;
    notes.add(`${from} is now ${to}`);
  } else {
    for (const i of gone) {
      const held = plain(i.name);
      if (!held) continue;
      load = load.filter((x) => x !== held);
      notes.add(`${i.name} removed`);
    }
    for (const i of added) {
      // The slot is already filled by a swap.
      if (load.some((x) => x.replaces && key(x.replaces) === key(i.name))) continue;
      // Already carried as plain standard gear: any other gun is an extra, judged below.
      if (plain(i.name) && !wasOffered(plain(i.name)!).includes(0)) continue;
      // Bought through a line that no longer exists, and fits here: it was this slot all along.
      const bought = load.find(
        (x) =>
          !x.replaces &&
          x.count === i.count &&
          !has(before, x.name) &&
          wasOffered(x).length > 0 &&
          !isOffered(x).length &&
          (key(x.name) === key(i.name) || offers(sheet, profile, x.name, i.name, weapons).length > 0),
      );
      if (!bought) {
        load.push({ name: i.name, count: i.count });
        notes.add(`${i.name} added`);
        continue;
      }
      if (key(bought.name) === key(i.name)) {
        if (bought.premium) notes.add(`${i.name} now comes as standard`);
        delete bought.premium;
      } else {
        setPremium(bought, offers(sheet, profile, bought.name, i.name, weapons)[0]);
        bought.replaces = i.name;
        notes.add(`${bought.name} now takes the place of the standard ${i.name}`);
      }
      delete bought.paired;
    }
  }
  for (const i of now) {
    const was = before.find((b) => key(b.name) === key(i.name));
    const held = plain(i.name);
    if (!was || !held || was.count === i.count) continue;
    held.count += i.count - was.count;
    if (held.count <= 0) load = load.filter((x) => x !== held);
    notes.add(`${i.name}: ${was.count} → ${i.count}`);
  }

  // The player's own picks.
  for (const i of load) {
    if (!i.replaces && !i.premium && has(now, i.name)) continue;
    const originGone = !!i.replaces && !has(now, i.replaces) && has(before, i.replaces);
    const then = wasOffered(i);
    const today = isOffered(i);
    if (originGone || (then.length && !today.length)) {
      const extra = i.replaces ? offers(sheet, profile, i.name, undefined, weapons) : [];
      const slots = i.replaces ? [] : now.filter((n) => plain(n.name)?.count === i.count && offers(sheet, profile, i.name, n.name, weapons).length);
      const choices: Review['choices'] = [];
      if (i.replaces && !originGone) {
        choices.push({ label: `Put the ${i.replaces} back`, action: { do: 'restore' } });
        if (extra.length)
          choices.push({
            label: `${i.replaces} back, ${i.name} as an extra${plusPts(extra[0])}`,
            action: { do: 'extra', ...(extra[0] ? { premium: extra[0] } : {}) },
          });
      } else {
        for (const s of slots) {
          const p = offers(sheet, profile, i.name, s.name, weapons)[0];
          choices.push({ label: `Swap it for the ${s.name}${plusPts(p)}`, action: { do: 'swapFor', from: s.name, ...(p ? { premium: p } : {}) } });
        }
        choices.push({ label: `Remove the ${i.name}`, action: { do: 'remove' } });
      }
      choices.push({ label: `Keep the ${i.name} (GM allows it)`, action: { do: 'keep' } });
      c.reviews.push({
        id: `item:${profile}:${i.name}:${i.replaces ?? ''}`,
        kind: 'item',
        profile,
        item: i.name,
        ...(i.replaces ? { replaces: i.replaces } : {}),
        text: originGone
          ? `${profile}: the ${i.name} took the place of the ${i.replaces}, which is no longer standard gear.`
          : i.replaces
            ? `${profile}: swapping the ${i.replaces} for the ${i.name} is no longer an option.`
            : `${profile}: the ${i.name} is no longer an option.`,
        choices,
      });
      continue;
    }
    // Reprice only picks that were paid for the way the old sheet said.
    const paid = i.premium ?? 0;
    if (today.length && !today.includes(paid) && then.includes(paid)) {
      if (today.length === 1) {
        notes.add(`${i.name} option: +${paid} → +${today[0]} pts`);
        setPremium(i, today[0]);
      } else {
        c.reviews.push({
          id: `item:${profile}:${i.name}:${i.replaces ?? ''}`,
          kind: 'item',
          profile,
          item: i.name,
          ...(i.replaces ? { replaces: i.replaces } : {}),
          text: `${profile}: the option for the ${i.name} was +${paid} pts and is now offered at more than one price.`,
          choices: today.map((p) => ({ label: `Pay +${p} pts`, action: { do: 'premium', premium: p } })),
        });
      }
    }
    if (i.replaces) {
      const was = isX2(old, oldProfile, i.replaces, i.name);
      const is = isX2(sheet, profile, i.replaces, i.name);
      if (was !== is && was === !!i.doubled) {
        if (is) i.doubled = i.count;
        else delete i.doubled;
        notes.add(`${i.name} ${is ? 'now costs double (x2)' : 'no longer costs double (x2)'}`);
      }
    }
  }
  return { ...g, loadout: load };
}

export interface UnitMigration {
  unit: ArmyUnit;
  /** What was changed, in words. Questions are on `unit.review`. */
  notes: string[];
}

/** One unit, brought up to its current datasheet. Returns the same object when there is nothing to do. */
export function migrateUnit(unit: ArmyUnit, codex: Codex): UnitMigration {
  const sheet = codex.units[unit.sheetId];
  const old = unit.sheetSnapshot;
  if (!sheet || same(sheet, old)) return { unit, notes: [] };

  const in_ = (s: Datasheet, name: string) => s.models.some((m) => m.name === name);
  const goneModels = old.models.filter((m) => !in_(sheet, m.name));
  const newModels = sheet.models.filter((m) => !in_(old, m.name));
  const renamed = goneModels.length === 1 && newModels.length === 1 ? { from: goneModels[0].name, to: newModels[0].name } : undefined;
  const c: Ctx = { old, sheet, weapons: codex.weapons, notes: new Set(), reviews: [] };

  let next: ArmyUnit = structuredClone(unit);
  if (renamed) {
    for (const g of next.groups) if (g.profile === renamed.from) g.profile = renamed.to;
    if (next.statOverrides[renamed.from]) {
      next.statOverrides[renamed.to] = next.statOverrides[renamed.from];
      delete next.statOverrides[renamed.from];
    }
    if (next.groups.some((g) => g.profile === renamed.to)) c.notes.add(`${renamed.from} is now ${renamed.to}`);
  }
  const lost = [...new Set(next.groups.map((g) => g.profile).filter((p) => !in_(sheet, p)))];
  if (lost.length) {
    // The saved sheet stays in use (resolveSheet) until the player picks what these models become.
    const others = next.groups.some((g) => !lost.includes(g.profile));
    const reviews = lost.map((p): Review => ({
      id: `profile:${p}`,
      kind: 'profile',
      profile: p,
      text: `${p} is no longer on the ${sheet.name} datasheet.`,
      choices: [
        ...sheet.models.map((m) => ({ label: `Make them ${m.name}, with its standard gear`, action: { do: 'profile' as const, to: m.name } })),
        ...(others ? [{ label: `Remove the ${p}`, action: { do: 'remove' as const } }] : []),
      ],
    }));
    const asked = new Set((unit.review ?? []).map((r) => r.id));
    if (reviews.every((r) => asked.has(r.id))) return { unit, notes: [] };
    return { unit: withReviews(unit, merge(unit.review, reviews)), notes: [] };
  }

  next.groups = next.groups.map((g) => migrateGroup(g, renamed && g.profile === renamed.to ? renamed.from : g.profile, c));

  for (const [p, n] of Object.entries(profileCounts(next))) {
    const now = sheet.models.find((m) => m.name === p)!;
    const was = old.models.find((m) => m.name === (renamed?.to === p ? renamed.from : p));
    if (!was || n < was.min || n > was.max || (n >= now.min && n <= now.max)) continue;
    const target = n < now.min ? now.min : now.max;
    c.reviews.push({
      id: `count:${p}`,
      kind: 'count',
      profile: p,
      min: now.min,
      max: now.max,
      text: `The datasheet now allows ${now.min === now.max ? now.min : `${now.min}–${now.max}`} ${p}; this unit has ${n}.`,
      choices: [
        ...(target > 0 ? [{ label: `Make it ${target}`, action: { do: 'count' as const, n: target } }] : []),
        { label: `Keep ${n}`, action: { do: 'keep' } },
      ],
    });
  }

  for (const u of unit.upgrades) {
    if (sheet.upgrades.some((x) => x.id === u.upgradeId)) continue;
    const was = old.upgrades.find((x) => x.id === u.upgradeId);
    if (!was) continue;
    const now = sheet.upgrades.find((x) => norm(x.name) === norm(was.name));
    if (now) {
      next = setUpgrade(setUpgrade(next, u.upgradeId, 0), now.id, u.count);
      continue;
    }
    c.reviews.push({
      id: `upgrade:${u.upgradeId}`,
      kind: 'upgrade',
      upgradeId: u.upgradeId,
      text: `The ${was.name} upgrade is no longer on the datasheet, so it costs nothing and does nothing.`,
      choices: [{ label: `Remove ${was.name}`, action: { do: 'remove' } }],
    });
  }

  for (const [p, o] of Object.entries(next.statOverrides)) {
    const now = sheet.models.find((m) => m.name === p);
    const was = old.models.find((m) => m.name === (renamed?.to === p ? renamed.from : p));
    if (!now || !was) continue;
    for (const k of STAT_KEYS) {
      if (o[k] === undefined || was[k] === now[k]) continue;
      if (o[k] === now[k]) {
        next = setStatOverride(next, p, k, null);
        c.notes.add(`${STAT_LABEL[k]} ${now[k]} is now the codex value`);
        continue;
      }
      c.reviews.push({
        id: `stat:${p}:${k}`,
        kind: 'stat',
        profile: p,
        stat: k,
        text: `${p}: ${STAT_LABEL[k]} is set to ${o[k]} by a GM change, but the codex value went from ${was[k]} to ${now[k]}.`,
        choices: [
          { label: `Use the codex: ${now[k]}`, action: { do: 'codex' } },
          { label: `Keep the GM change: ${o[k]}`, action: { do: 'keep' } },
        ],
      });
    }
  }

  if (next.pointsOverride !== null) {
    const moved = sheet.models.find((m) => {
      const was = old.models.find((x) => x.name === (renamed?.to === m.name ? renamed.from : m.name));
      return was && was.pts !== m.pts && next.groups.some((g) => g.profile === m.name);
    });
    if (moved) {
      c.reviews.push({
        id: 'points',
        kind: 'points',
        text: `This unit's points are set to ${next.pointsOverride} by hand, but the datasheet price changed.`,
        choices: [
          { label: 'Use the new datasheet price', action: { do: 'codex' } },
          { label: `Keep ${next.pointsOverride}`, action: { do: 'keep' } },
        ],
      });
    }
  }

  next.sheetSnapshot = structuredClone(sheet);
  // A question about a slot that an update has since made legal again is dropped with its reason.
  const earlier = (unit.review ?? []).filter((r) => r.kind !== 'item' || !nowOffered(r, sheet, codex.weapons));
  return { unit: withReviews(next, merge(earlier, c.reviews)), notes: [...c.notes] };
}

const nowOffered = (r: Review, sheet: Datasheet, weapons: Weapon[]) =>
  !!r.profile && !!r.item && offers(sheet, r.profile, r.item, r.replaces, weapons).length > 0; // sponson pairs stay asked

const merge = (a: Review[] = [], b: Review[]): Review[] => [...a.filter((x) => !b.some((y) => y.id === x.id)), ...b];

export const STAT_LABEL: Record<keyof Stats, string> = {
  m: 'M', adv: 'Adv', sr: 'SR', cr: 'CR', sv: 'Sv', a: 'A', s: 'S', t: 'T', w: 'W', ld: 'Ld', cmd: 'Cmd', int: 'Int',
};

/** The unit after the player settles one question. */
export function applyReview(unit: ArmyUnit, review: Review, action: ReviewAction, codex: Codex): ArmyUnit {
  const rest = (unit.review ?? []).filter((r) => r.id !== review.id);
  let next: ArmyUnit = structuredClone(unit);
  const mine = next.groups.filter((g) => g.profile === review.profile);
  const eachItem = (fn: (i: Item, g: ModelGroup) => void) => {
    for (const g of mine) for (const i of [...g.loadout]) if (i.name === review.item && i.replaces === review.replaces) fn(i, g);
  };
  const back = (i: Item) => {
    i.name = originOf(i);
    delete i.replaces;
    delete i.premium;
    delete i.doubled;
    delete i.paired;
  };
  switch (action.do) {
    case 'keep':
      break;
    case 'remove':
      if (review.kind === 'upgrade') next = setUpgrade(next, review.upgradeId!, 0);
      else if (review.kind === 'profile') next.groups = next.groups.filter((g) => g.profile !== review.profile);
      else eachItem((i, g) => (g.loadout = g.loadout.filter((x) => x !== i)));
      break;
    case 'restore':
      eachItem(back);
      break;
    case 'extra':
      eachItem((i, g) => {
        const extra: Item = { name: i.name, count: i.count, ...(action.premium ? { premium: action.premium } : {}) };
        back(i);
        g.loadout.push(extra);
      });
      break;
    case 'swapFor':
      eachItem((i, g) => {
        g.loadout = g.loadout.filter((x) => x === i || x.replaces || x.premium || x.name !== action.from);
        i.replaces = action.from;
        delete i.paired;
        setPremium(i, action.premium ?? 0);
      });
      break;
    case 'premium':
      eachItem((i) => setPremium(i, action.premium));
      break;
    case 'profile': {
      const sheet = codex.units[unit.sheetId];
      if (sheet) next.groups.forEach((g, i) => g.profile === review.profile && (next = changeProfile(next, i, action.to, sheet)));
      break;
    }
    case 'count': {
      let delta = action.n - mine.reduce((s, g) => s + g.count, 0);
      for (const g of mine) {
        const step = Math.max(delta, 1 - g.count);
        g.count += step;
        delta -= step;
      }
      break;
    }
    case 'codex':
      if (review.kind === 'points') next.pointsOverride = null;
      else next = setStatOverride(next, review.profile!, review.stat!, null);
      break;
    case 'detach':
      next.dedicatedTo = null;
      break;
  }
  next = withReviews({ ...next, review: rest }, rest);
  // Once lost models have a new type, the rest of the unit can be compared with the new sheet.
  return review.kind === 'profile' ? migrateUnit(next, codex).unit : next;
}

/** Gear and options of the datasheets that changed before the update log existed, newest first. */
const BEFORE = beforeLog as unknown as Record<string, Pick<Datasheet, 'equipment' | 'options' | 'lists'>>[];

/**
 * A one-time check for units edited after a rules change but before armies updated themselves: their
 * saved sheet is already current, so nothing shows what they missed. They are compared with the old
 * gear and options instead. Stats and points stay out of it: GM changes made since are deliberate.
 */
export function recheckUnit(unit: ArmyUnit, codex: Codex): UnitMigration {
  const sheet = codex.units[unit.sheetId];
  if (!sheet) return { unit, notes: [] };
  let next = unit;
  const notes: string[] = [];
  for (const sheets of BEFORE) {
    const old = sheets[unit.sheetId];
    // A saved sheet that is still behind is handled by migrateUnit.
    if (!old || !same(next.sheetSnapshot, sheet)) continue;
    const r = migrateUnit({ ...next, sheetSnapshot: { ...sheet, ...old } }, codex);
    if (same(r.unit.groups, next.groups) && same(r.unit.review, next.review)) continue;
    next = r.unit;
    notes.push(...r.notes);
  }
  return { unit: next, notes };
}

export interface ArmyMigration {
  army: Army;
  report: { uid: string; notes: string[] }[];
}

/** Every unit of an army, brought up to date; `recheck` adds the one-time check. `updatedAt` is left alone: the player did not edit it. */
export function migrateArmy(army: Army, codex: Codex, recheck = false): ArmyMigration {
  const report: ArmyMigration['report'] = [];
  let changed = false;
  const units = army.units.map((u) => {
    const r = migrateUnit(u, codex);
    if (recheck) {
      const again = recheckUnit(r.unit, codex);
      r.unit = again.unit;
      r.notes = [...new Set([...r.notes, ...again.notes])];
    }
    let unit = r.unit;
    const owner = u.dedicatedTo ? army.units.find((x) => x.uid === u.dedicatedTo) : undefined;
    const now = owner && codex.units[owner.sheetId];
    if (owner && now && owner.sheetSnapshot.dedicatedTransports?.includes(u.sheetId) && !now.dedicatedTransports?.includes(u.sheetId)) {
      const name = owner.label || now.name;
      unit = withReviews(
        unit,
        merge(unit.review, [
          {
            id: 'transport',
            kind: 'transport',
            text: `${name} can no longer take this as a Dedicated Transport.`,
            choices: [
              { label: 'Make it a unit of its own', action: { do: 'detach' } },
              { label: 'Keep it as the transport (GM allows it)', action: { do: 'keep' } },
            ],
          },
        ]),
      );
    }
    if (unit !== u) changed = true;
    if (r.notes.length) report.push({ uid: u.uid, notes: r.notes });
    return unit;
  });
  return changed ? { army: { ...army, units }, report } : { army, report };
}
