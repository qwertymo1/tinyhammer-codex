import type { Datasheet, Upgrade } from '../data/types';

/** A datasheet option line with a points premium ("15/ea"): what it offers and what it adds. */
export interface PricedOption {
  text: string;
  /** "exchange ... with" lines swap an item; the rest add one. */
  mode: 'add' | 'swap';
  /** For a swap: the item the line replaces. */
  from?: string;
  /** Points added to each item taken through the line, on top of the item's own cost (GM). */
  premium: number;
  items: string[];
  /** Items from a sponsons list: each pick is a paired set, and the premium is charged once per pair (Armory, GM). */
  paired?: boolean;
}

/** Sponson lists are always bought as a paired set (Armory). */
export const isPairedList = (list: string): boolean => /\bsponsons\b/i.test(list);

const PREMIUM = /^\s*\+?(\d+)\s*(?:\/\s*ea)?\s*$/i;

/** The premium a cost note sets ("15/ea" and "5" both add that much per item), or null (x2, unreadable). */
export function optionPremium(costNote: string | undefined): number | null {
  const m = PREMIUM.exec(costNote ?? '');
  return m ? Number(m[1]) : null;
}

/**
 * The option lines with a numeric cost note that apply to `profile`, read into their choices:
 * named items after the colon (or after "with" / "take" when there is none), and every entry of
 * a list a line names ("1 option from the Heavy Weapons list", "1 matched pair from the ... list"). Items the unit buys as upgrades
 * are left out (their own price applies), and a line that leaves nothing to pick is dropped.
 * Entries of a sponsons list come back as a separate choice set marked paired.
 * Conditions in the text ("If this model ...", "take 1 of the following") stay guidance.
 */
export function pricedOptions(sheet: Datasheet, profile: string): PricedOption[] {
  const upgrades = new Set(sheet.upgrades.map((u) => u.name.toLowerCase()));
  const out: PricedOption[] = [];
  for (const o of sheet.options) {
    if (o.appliesTo?.length && !o.appliesTo.includes(profile)) continue;
    const premium = optionPremium(o.costNote);
    if (premium === null) continue;
    const swap = /\bexchange\b/i.test(o.text);
    const from = swap ? /\bexchange\b.*?\b1\s+(.+?)\s+with\b/i.exec(o.text)?.[1] : undefined;
    const tail = o.text.includes(':')
      ? o.text.slice(o.text.lastIndexOf(':') + 1)
      : (o.text.split(swap ? /\bwith\b/i : /\btake\b/i).pop() ?? '');
    const items: string[] = [];
    const pairs: string[] = [];
    for (const part of tail.split(/[;,]/)) {
      const p = part.trim().replace(/\.$/, '').replace(/^1\s+/, '');
      const ref = /(?:option|matched pair) from (?:either )?the (.+?) list/i.exec(p);
      if (ref)
        for (const list of ref[1].split(/\s+or\s+(?:the\s+)?/i).map((l) => l.trim()))
          (isPairedList(list) ? pairs : items).push(...(sheet.lists[list] ?? []));
      else if (p && !upgrades.has(p.toLowerCase())) items.push(p);
    }
    const base = { text: o.text, mode: swap ? ('swap' as const) : ('add' as const), ...(from ? { from } : {}), premium };
    if (items.length) out.push({ ...base, items: [...new Set(items)] });
    if (pairs.length) out.push({ ...base, items: [...new Set(pairs)], paired: true });
  }
  return out;
}

/**
 * An upgrade's price: its own cost plus the premium of a priced option line that names it (GM: the
 * Sicaran's "Extra Armor; ... Light Vehicle Sponsons" line, 15, makes its 20 point Extra Armor cost 35).
 */
export function upgradeCost(sheet: Datasheet, up: Upgrade): number {
  const name = up.name.toLowerCase();
  for (const o of sheet.options) {
    const premium = optionPremium(o.costNote);
    if (premium === null) continue;
    const named = o.text
      .slice(o.text.lastIndexOf(':') + 1)
      .split(/[;,]/)
      .some((part) => part.trim().replace(/\.$/, '').replace(/^1\s+/, '').toLowerCase() === name);
    if (named) return up.cost + premium;
  }
  return up.cost;
}
