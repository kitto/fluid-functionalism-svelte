// Ported from mickadesign/fluid-functionalism lib/base-context.tsx @ 6c7bfa59
// Svelte: only the Base UI flavor is ported, so "radix" is a value the type knows and no
// page offers. The provider is base-provider.svelte; install URLs stay in DocPage.
import { getContext, setContext } from 'svelte';

export type Base = 'radix' | 'base';

interface BaseContextValue {
	base: Base;
	setBase: (b: Base) => void;
}

const BaseContext = Symbol('BaseContext');

export function setBaseContext(value: BaseContextValue) {
	setContext(BaseContext, value);
}

/** Returns the currently-selected primitive flavour and a setter. A live view. */
export function useBase(): BaseContextValue {
	const ctx = getContext<BaseContextValue | undefined>(BaseContext);
	if (!ctx) {
		// Svelte: outside the provider, the one flavor this site has.
		return { base: 'base', setBase: () => {} };
	}
	return ctx;
}
