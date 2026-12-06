<!-- Ported from mickadesign/fluid-functionalism registry/base/tooltip.tsx @ 033f95e7 (TooltipGroup) -->
<script lang="ts">
	import TooltipProvider from './tooltip-provider.svelte';
	import {
		DEFAULT_DELAY,
		createGroupStore,
		setTooltipGroupStore,
		type TooltipGroupProps,
	} from './tooltip.svelte.js';

	/** One fluid tooltip for a row of triggers: the first opens after the delay,
	 *  then the bubble glides from trigger to trigger, changing width and label,
	 *  instead of closing and reopening. Wrap the row; the Tooltips inside are
	 *  written as usual. The bubble keeps one side for the whole group: a glide
	 *  from above a trigger to below the next would cross the buttons. */
	let {
		children,
		delayDuration = DEFAULT_DELAY,
		skipDelayDuration = 300,
	}: TooltipGroupProps = $props();

	const store = createGroupStore();
	setTooltipGroupStore(store);
	// A side taken because a bubble had no room holds until the room changes.
	$effect(() => {
		const reset = () => store.setSide(null);
		window.addEventListener('scroll', reset, { capture: true, passive: true });
		window.addEventListener('resize', reset);
		return () => {
			window.removeEventListener('scroll', reset, { capture: true });
			window.removeEventListener('resize', reset);
		};
	});
</script>

<TooltipProvider {delayDuration} {skipDelayDuration}>
	{@render children()}
</TooltipProvider>
