<!-- Ported from mickadesign/fluid-functionalism registry/base/tooltip.tsx @ d26eb157 (TooltipProvider) -->
<script lang="ts">
	import { Tooltip as TooltipPrimitive } from '@mattpilott/base-ui-svelte/tooltip';
	import {
		DEFAULT_DELAY,
		setTooltipGroupContext,
		type TooltipProviderProps,
	} from './tooltip.svelte.js';

	/** Groups descendant Tooltips so that once one opens, moving to an adjacent
	 *  trigger shows its tooltip instantly instead of re-waiting the full delay.
	 *  Wrap once at the app (or section) level; bare Tooltips still work without
	 *  it via a per-instance fallback. */
	let {
		children,
		delayDuration = DEFAULT_DELAY,
		skipDelayDuration = 300,
	}: TooltipProviderProps = $props();

	setTooltipGroupContext(true);
</script>

<TooltipPrimitive.Provider delay={delayDuration} timeout={skipDelayDuration}>
	{@render children()}
</TooltipPrimitive.Provider>
