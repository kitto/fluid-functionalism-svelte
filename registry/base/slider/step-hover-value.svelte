<!-- Ported from mickadesign/fluid-functionalism registry/base/slider.tsx @ 033f95e7 (StepHoverValue, internal) -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { Tooltip, TooltipGroup } from '#lib/components/ui/tooltip/index.js';
	import type { HoverStep } from './slider.js';

	interface StepHoverValueProps {
		open: boolean;
		/** The step under the pointer; null once the pointer has left. */
		step: HoverStep | null;
		/** How far inside that element's top and bottom edges the bubble stops
		 *  (negative: outside them). */
		inset: number;
		formatValue: (v: number) => string;
	}

	// The hover value over a track whose steps are far enough apart to jump
	// between. Each step is a Tooltip anchored at its position, all in one
	// TooltipGroup, so a single bubble glides from step to step and changes width
	// and label instead of jumping. Only the step under the pointer and the one
	// it just left are mounted: the second hands its bubble to the first.
	let { open, step, inset, formatValue }: StepHoverValueProps = $props();

	let shown = $state.raw<{ current: HoverStep | null; previous: HoverStep | null }>({
		current: null,
		previous: null,
	});
	// The last step stays after the pointer leaves, for the bubble's exit.
	// Svelte: upstream sets this while rendering; a pre-effect does it before the DOM updates.
	$effect.pre(() => {
		const next = step;
		const was = untrack(() => shown);
		if (next && (next.value !== was.current?.value || next.x !== was.current.x)) {
			shown = {
				current: next,
				previous: next.value === was.current?.value ? was.previous : was.current,
			};
		}
	});
	const mounted = $derived(
		[shown.previous, shown.current].filter((s): s is HoverStep => s !== null),
	);
</script>

<TooltipGroup>
	{#each mounted as s (s.value)}
		<Tooltip
			content={formatValue(s.value)}
			forceOpen={open && s === shown.current}
			sideOffset={0}
			class="tabular-nums whitespace-nowrap"
		>
			{#snippet children(props)}
				<!-- As tall as the track: with no room above, the bubble flips
				     to below the track, not onto it. -->
				<span
					{...props}
					aria-hidden="true"
					class="pointer-events-none absolute w-0"
					style:left="{s.x}px"
					style:top="{inset}px"
					style:bottom="{inset}px"
				></span>
			{/snippet}
		</Tooltip>
	{/each}
</TooltipGroup>
