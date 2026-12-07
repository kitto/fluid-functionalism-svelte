<!-- Fixture for tests/use-fluid-hover-click.test.ts: upstream's `List`. -->
<script lang="ts">
	import { untrack } from 'svelte';
	import {
		useFluidHover,
		type UseFluidHoverOptions,
		type UseFluidHoverReturn,
	} from '#lib/hooks/use-fluid-hover.svelte.js';
	import Row from './Row.svelte';
	import BoxedRow from './BoxedRow.svelte';

	let {
		expose,
		rows,
		keys,
		pin,
		boxed,
		disabled,
		gapClick,
		nearest = true,
		portal,
	}: {
		expose: (api: UseFluidHoverReturn) => void;
		rows: Array<() => void>;
		/** Row keys; a changed key remounts that row under the same index. */
		keys?: string[];
		/** Re-highlights this index whenever the rows change, in the same flush
		 *  the rows register in: what a filtering list does to keep Enter armed. */
		pin?: number;
		boxed?: boolean;
		disabled?: (el: HTMLElement) => boolean;
		gapClick?: UseFluidHoverOptions['gapClick'];
		/** Gap clicks route only with `nearest`; the harness opts in unless told. */
		nearest?: boolean;
		/** A child rendered through a portal, like a row's own dropdown. */
		portal?: boolean;
	} = $props();

	let ref = $state<HTMLDivElement | null>(null);
	const api = useFluidHover(
		() => ref,
		() => ({ isItemDisabled: disabled, gapClick, nearest }),
	);
	$effect.pre(() => expose(api));
	const rowsKey = $derived(keys?.join('|') ?? String(rows.length));
	$effect(() => {
		void rowsKey;
		const index = pin;
		if (index !== undefined) untrack(() => api.setActiveIndex(index));
	});
	const RowKind = $derived(boxed ? BoxedRow : Row);

	const PORTAL_ORIGIN = Symbol.for('fluid-functionalism.portal-origin');

	/** The portal: the node moves to document.body, outside the list, and remembers that it was
	 *  rendered in it, as PopupShield does. */
	function toBody(node: HTMLElement) {
		(node as HTMLElement & Record<symbol, unknown>)[PORTAL_ORIGIN] = node.parentElement;
		document.body.appendChild(node);
		return () => node.remove();
	}
</script>

<div bind:this={ref} data-testid="list" role="none" {...api.handlers}>
	<input data-testid="search" placeholder="Search" />
	{#each rows as onClick, i (keys?.[i] ?? i)}
		<RowKind index={i} registerItem={api.registerItem} {onClick} />
	{/each}
	<span data-testid="gap">gap</span>
	{#if portal}
		<!-- data-slot: the hook finds a PopupShield by it. -->
		<span data-testid="portal" data-slot="popup-shield" {@attach toBody}>layer</span>
	{/if}
</div>
