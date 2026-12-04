<!-- Ported from mickadesign/fluid-functionalism registry/default/calendar.tsx @ 6c7bfa59 (NavGroup) -->
<script lang="ts">
	import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import { TooltipGroup } from '#lib/components/ui/tooltip/index.js';
	import { useFluidHover } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { cn } from '#lib/utils.js';
	import { isDisabledDay } from './calendar.js';
	import NavButton from './nav-button.svelte';
	import NavSlot from './nav-slot.svelte';

	let { buttons }: { buttons: ('previous' | 'next')[] } = $props();
	let ref = $state<HTMLDivElement | null>(null);
	const hover = useFluidHover(
		() => ref,
		() => ({ axis: 'x', isItemDisabled: isDisabledDay, gapClick: false }),
	);
	const shape = useShape();
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	bind:this={ref}
	data-slot="calendar-nav"
	class="relative flex items-center"
	{...hover.handlers}
	onfocusin={(e) => {
		const idx = buttons.indexOf(
			(e.target as HTMLElement).getAttribute('data-calendar-nav') as 'previous' | 'next',
		);
		if (idx >= 0 && (e.target as HTMLElement).matches(':focus-visible')) hover.setActiveIndex(idx);
	}}
	onfocusout={(e) => {
		if (!e.currentTarget.contains(e.relatedTarget as Node)) hover.setActiveIndex(null);
	}}
>
	<FluidHoverHighlight {hover} class={cn('z-0', shape.button)} />
	<!-- One bubble for the pair: it glides between the arrows. -->
	<TooltipGroup>
		{#each buttons as b, i (b)}
			<NavSlot index={i} registerItem={hover.registerItem}>
				<NavButton direction={b} />
			</NavSlot>
		{/each}
	</TooltipGroup>
</div>
