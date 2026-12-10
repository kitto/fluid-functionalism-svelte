// Ported from mickadesign/fluid-functionalism lib/docs/filters-preference.tsx @ d26eb157
// Svelte: the provider is filters-preference-provider.svelte; this file keeps the context and
// the hook.
import { getContext, onMount, setContext } from 'svelte';

export interface FiltersPreferenceContextValue {
	/** The reader's saved choice, or null: never chosen, or not readable yet. */
	hidden: () => boolean | null;
	/** The saved choice, read in the browser now: for a table's onMount. */
	saved: () => boolean | null;
	save: (hidden: boolean) => void;
}

const FiltersPreferenceContext = Symbol('FiltersPreferenceContext');

export function setFiltersPreferenceContext(value: FiltersPreferenceContextValue) {
	setContext(FiltersPreferenceContext, value);
}

interface FiltersRow {
	readonly filtersHidden: boolean;
	setFiltersHidden: (hidden: boolean) => void;
}

/** The two useDataTable options that keep the filters row as the reader
 *  left it: spread them into the hook. `start` is the table's own start,
 *  used until the reader has chosen. Outside the provider (tests, the OG
 *  stage) it is `start`, and nothing is saved. */
// Svelte: the site is prerendered, so a table on the page the visit lands on starts at `start`
// like the server's markup, and takes the saved choice once mounted, through `table`, the
// table these options go to (read only then). A table mounted later starts with the choice.
export function useFiltersPreference(start = false, table?: () => FiltersRow) {
	const ctx = getContext<FiltersPreferenceContextValue | undefined>(FiltersPreferenceContext);
	const onFiltersHiddenChange = (hidden: boolean) => ctx?.save(hidden);
	onMount(() => {
		const saved = ctx?.saved() ?? null;
		const row = table?.();
		if (row && saved !== null && saved !== row.filtersHidden) row.setFiltersHidden(saved);
	});
	return { filtersHidden: ctx?.hidden() ?? start, onFiltersHiddenChange };
}
