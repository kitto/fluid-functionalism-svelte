<!-- Ported from mickadesign/fluid-functionalism lib/docs/filters-preference.tsx @ 033f95e7 (FiltersPreferenceProvider) -->
<script lang="ts">
	/**
	 * Docs-site-only: the reader's choice to show or hide a table's filter
	 * chips, kept in the `ff_filters` cookie (the root layout reads it back) and
	 * shared by every table on the site. A table reads it as it mounts; pressing
	 * one table's button does not move the others on the page.
	 */
	// Svelte: the site is prerendered, so there is no request cookie to start from
	// (`defaultHidden` is upstream's). The cookie is read in the browser, but only once the
	// page has hydrated, so the tables the server drew start the way it drew them.
	import { onMount, untrack, type Snippet } from 'svelte';
	import { filtersHiddenCookie, readCookie, readFiltersHidden } from './site-settings.js';
	import { setFiltersPreferenceContext } from './filters-preference.svelte.js';

	let { defaultHidden, children }: { defaultHidden: boolean | null; children: Snippet } = $props();

	let hidden = untrack(() => defaultHidden);
	let hydrated = false;
	const read = () => {
		hidden ??= readFiltersHidden(readCookie);
		return hidden;
	};
	onMount(() => {
		hydrated = true;
	});

	setFiltersPreferenceContext({
		hidden: () => (hydrated ? read() : hidden),
		// Children mount before this provider does, so a table on the landing page asks here.
		saved: read,
		save: (next: boolean) => {
			hidden = next;
			document.cookie = filtersHiddenCookie(next);
		},
	});
</script>

{@render children()}
