// Svelte-only, no upstream file (see DIVERGENCES.md).
//
// Upstream's hooks return plain objects that React rebuilds on every render. A Svelte component's
// script runs once, so a hook here returns a live view instead: each property read goes through
// `get`, and a template or `$derived` that reads one re-runs when the value behind it changes.
// Call sites keep upstream's shape: `const shape = useShape(); shape.item`.
export function live<T extends object>(get: () => T): T {
	return new Proxy({} as T, {
		get: (_, key) => Reflect.get(get(), key),
		has: (_, key) => Reflect.has(get(), key),
		ownKeys: () => Reflect.ownKeys(get()),
		getOwnPropertyDescriptor: (_, key) => {
			const descriptor = Reflect.getOwnPropertyDescriptor(get(), key);
			return descriptor && { ...descriptor, configurable: true };
		},
	});
}
