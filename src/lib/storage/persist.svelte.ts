export const STORAGE_ERROR = 'Storage unavailable: changes will be lost when the app closes.';

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

/** Reading window.localStorage itself throws when the browser blocks site data. */
export function safeStorage(): StorageLike | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

/** What a parser makes of stored data: the usable value, plus any parts it had to drop. Null = unreadable. */
export type Parsed<T> = { value: T; rejected?: unknown[]; note?: string } | null;

const UNREADABLE = 'Saved data could not be read and was set aside.';

/** A reactive value saved to localStorage on every assignment. Assign new objects; do not mutate in place. */
export interface Persisted<T> {
  value: T;
  readonly error: string | null;
  /** Set when some saved data could not be read and was moved to `<key>.corrupt`. */
  readonly notice: string | null;
}

/** Appends unreadable items to `<key>.corrupt` with a timestamp, never overwriting earlier ones. */
function setAside(storage: StorageLike, key: string, items: unknown[]): void {
  const k = `${key}.corrupt`;
  try {
    let list: unknown[] = [];
    const prev = storage.getItem(k);
    if (prev !== null) {
      try {
        const p = JSON.parse(prev);
        list = Array.isArray(p) ? p : [{ at: null, item: prev }];
      } catch {
        list = [{ at: null, item: prev }];
      }
    }
    const at = new Date().toISOString();
    storage.setItem(k, JSON.stringify([...list, ...items.map((item) => ({ at, item }))]));
  } catch {
    /* nothing more we can do */
  }
}

export function persisted<T>(
  key: string,
  initial: T,
  parse: (raw: unknown) => Parsed<T>,
  storage: StorageLike | undefined = safeStorage(),
): Persisted<T> {
  let error = $state<string | null>(storage ? null : STORAGE_ERROR);
  let notice = $state<string | null>(null);
  // Raw, not deep state: values are replaced on every save, and plain objects can be
  // passed straight to domain functions (structuredClone throws on state proxies).
  let value = $state.raw<T>(initial);

  if (storage) {
    try {
      const text = storage.getItem(key);
      if (text !== null) {
        let raw: unknown = text;
        let parsed: Parsed<T> = null;
        try {
          raw = JSON.parse(text);
          parsed = parse(raw);
        } catch {
          parsed = null;
        }
        if (parsed === null) {
          setAside(storage, key, [raw]);
          notice = UNREADABLE;
        } else {
          value = parsed.value;
          if (parsed.rejected?.length) {
            setAside(storage, key, parsed.rejected);
            notice = parsed.note ?? UNREADABLE;
            storage.setItem(key, JSON.stringify(parsed.value));
          }
        }
      }
    } catch {
      error = STORAGE_ERROR;
    }
  }

  return {
    get value() {
      return value;
    },
    set value(v: T) {
      value = v;
      if (!storage) return;
      try {
        storage.setItem(key, JSON.stringify($state.snapshot(v)));
        error = null;
      } catch {
        error = STORAGE_ERROR;
      }
    },
    get error() {
      return error;
    },
    get notice() {
      return notice;
    },
  };
}
