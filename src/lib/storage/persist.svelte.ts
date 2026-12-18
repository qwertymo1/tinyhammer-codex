export const STORAGE_ERROR = 'Storage unavailable: changes will be lost when the app closes.';

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

/** A reactive value saved to localStorage on every assignment. Assign new objects; do not mutate in place. */
export interface Persisted<T> {
  value: T;
  readonly error: string | null;
}

export function persisted<T>(
  key: string,
  initial: T,
  parse: (raw: unknown) => T | null,
  storage: StorageLike | undefined = globalThis.localStorage,
): Persisted<T> {
  let error = $state<string | null>(storage ? null : STORAGE_ERROR);
  let value = $state<T>(initial);

  if (storage) {
    try {
      const text = storage.getItem(key);
      if (text !== null) {
        let parsed: T | null = null;
        try {
          parsed = parse(JSON.parse(text));
        } catch {
          parsed = null;
        }
        if (parsed === null) {
          try {
            storage.setItem(`${key}.corrupt`, text);
          } catch {
            /* nothing more we can do */
          }
        } else {
          value = parsed;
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
  };
}
