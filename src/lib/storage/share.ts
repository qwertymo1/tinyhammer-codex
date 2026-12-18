import { uuid, type Army } from '../domain/army';
import { ArmySchema } from './schemas';

const PREFIX = 'THC1:';
const INVALID = 'That code is not a valid army.';

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(code: string): string {
  const b64 = code.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

/** A copy-paste code for sharing an army. */
export function exportArmy(army: Army): string {
  return PREFIX + toBase64Url(JSON.stringify(army));
}

/** Reads a share code or raw army JSON. The imported army gets new ids so it never overwrites an existing one. */
export function importArmy(text: string): { ok: true; army: Army } | { ok: false; error: string } {
  let raw: unknown;
  try {
    const t = text.trim();
    raw = JSON.parse(t.startsWith(PREFIX) ? fromBase64Url(t.slice(PREFIX.length)) : t);
  } catch {
    return { ok: false, error: INVALID };
  }
  const parsed = ArmySchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: INVALID };
  const army = parsed.data as Army;
  const remap = new Map(army.units.map((u) => [u.uid, uuid()]));
  return {
    ok: true,
    army: {
      ...army,
      id: uuid(),
      updatedAt: Date.now(),
      units: army.units.map((u) => ({
        ...u,
        uid: remap.get(u.uid)!,
        dedicatedTo: u.dedicatedTo ? (remap.get(u.dedicatedTo) ?? null) : null,
      })),
    },
  };
}
