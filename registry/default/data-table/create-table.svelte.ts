// Ported from mickadesign/fluid-functionalism registry/default/data-table.tsx @ d26eb157 (in place of useReactTable)
// Svelte-only: the adapter in place of `useReactTable` from
// `@tanstack/react-table` (see DIVERGENCES.md). TanStack Table's core is framework-free; this keeps
// its state in a `$state` so every `table.getState()` (and each row model built from it) is read
// reactively, and reads the options through a getter so a new `data` array reaches the table.
import {
	createTable,
	functionalUpdate,
	type RowData,
	type Table,
	type TableOptions,
	type TableOptionsResolved,
	type TableState,
	type Updater,
} from '@tanstack/table-core';
import { untrack } from 'svelte';

/**
 * `useReactTable`, as a rune: `options` is read in a `$derived`, so pass a getter whose result
 * changes only when an option does (keep `columns` in a constant, or it rebuilds every column).
 * The table object is the same for its whole life, like TanStack's own; reading `getState()` or a
 * row model inside a template or `$derived` re-runs it when the state changes. State is written
 * synchronously: a read right after a setter sees the new value, as in React's own handlers once
 * `table.setState` has run.
 */
export function createSvelteTable<TData extends RowData>(
	options: () => TableOptions<TData>,
): Table<TData> {
	const current = $derived.by(options);
	const table = createTable<TData>({
		state: {},
		onStateChange: () => {},
		renderFallbackValue: null,
		...untrack(() => current),
	} as TableOptionsResolved<TData>);
	// The features' default options (each state's own `on…Change` updater among them), built the
	// way createTable builds them, so the live options below can fall back to them. createTable
	// only hands them to `mergeOptions` from `setOptions`, which this adapter never calls.
	const defaults: Partial<TableOptionsResolved<TData>> = Object.assign(
		{},
		...table._features.map((feature) => feature.getDefaultOptions?.(table)),
	);

	let state = $state.raw<TableState>(table.initialState);
	const view = $derived(current.state ? { ...state, ...current.state } : state);
	const onStateChange = (updater: Updater<TableState>) => {
		state = functionalUpdate(updater, state);
		untrack(() => current).onStateChange?.(updater);
	};
	const read = (key: PropertyKey) => {
		if (key === 'state') return view;
		if (key === 'onStateChange') return onStateChange;
		const own = current as unknown as Record<PropertyKey, unknown>;
		if (key in own) return own[key];
		if (key === 'renderFallbackValue') return null;
		return (defaults as Record<PropertyKey, unknown>)[key];
	};
	table.options = new Proxy({} as TableOptionsResolved<TData>, {
		get: (_, key) => read(key),
		has: (_, key) =>
			key === 'state' || key === 'onStateChange' || key in current || key in defaults,
		ownKeys: () => [
			...new Set([
				...Reflect.ownKeys(defaults),
				...Reflect.ownKeys(current),
				'state',
				'onStateChange',
			]),
		],
		getOwnPropertyDescriptor: (_, key) => ({
			value: read(key),
			enumerable: true,
			configurable: true,
			writable: true,
		}),
	});
	// The options live behind the getter: replacing them here would cut the table off from it.
	table.setOptions = () => {
		throw new Error('createSvelteTable: pass options through the getter instead of setOptions.');
	};
	return table;
}
