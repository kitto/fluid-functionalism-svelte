// Svelte-only, no upstream file: DayPicker.tsx rebuilds its props object (`{ ...props, today }`,
// the time zone conversions) on every render. Spreading Svelte props reads every one of them, so
// anything derived from the copy would follow every prop. This view reads each prop from the
// caller's props on access, unless `overrides()` replaces it.

/** `base()`, with the keys `overrides()` returns replaced by its values. */
export function withOverrides<T extends object>(
  base: () => T,
  overrides: () => Record<string, unknown>,
): T {
  const own = (key: string | symbol) =>
    Object.prototype.hasOwnProperty.call(overrides(), key);
  return new Proxy({} as T, {
    get(_, key) {
      if (own(key)) return overrides()[key as string];
      return Reflect.get(base(), key);
    },
    has(_, key) {
      return own(key) || Reflect.has(base(), key);
    },
    ownKeys() {
      return [
        ...new Set([...Reflect.ownKeys(base()), ...Reflect.ownKeys(overrides())]),
      ];
    },
    getOwnPropertyDescriptor(_, key) {
      if (!own(key) && !Reflect.has(base(), key)) return undefined;
      return {
        configurable: true,
        enumerable: true,
        writable: false,
        value: own(key) ? overrides()[key as string] : Reflect.get(base(), key),
      };
    },
  });
}
