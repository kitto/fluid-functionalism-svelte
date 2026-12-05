<!-- Ported from mickadesign/fluid-functionalism app/docs/skill/timeline.tsx @ 6c7bfa59 (Step) -->
<script lang="ts">
	/** One step: its resting dot (touch only), then a title and description
	 *  that rest at 70% and come up to full strength while the step is active.
	 *  Steps touch (no gap) so the highlight never drops out. */
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { fontWeights } from '#lib/font-weight.js';
	import { useRegisterFluidHoverItem } from '#lib/hooks/use-fluid-hover.svelte.js';

	let {
		index,
		title,
		active,
		registerItem,
		children,
	}: {
		index: number;
		title: string;
		active: boolean;
		registerItem: (index: number, element: HTMLElement | null) => void;
		children: Snippet;
	} = $props();

	/** Same geometry as the timeline's gliding dot. */
	const DOT = 6;
	const DOT_TOP = 13 - DOT / 2;
	const DOT_LEFT = 4 - DOT / 2;

	let ref = $state<HTMLLIElement | null>(null);
	useRegisterFluidHoverItem(
		() => registerItem,
		() => index,
		() => ref,
	);
</script>

<li bind:this={ref} class="relative pb-4 pl-6 last:pb-0">
	<!-- Resting dots only where there is no hover (touch): with a mouse,
	     the one gliding dot is the only dot. Opaque, with a ring in the
	     page color, so each dot cleanly interrupts the line. -->
	<span
		aria-hidden="true"
		class="absolute rounded-full bg-[color-mix(in_oklab,var(--muted-foreground)_50%,var(--background))] shadow-[0_0_0_3px_var(--background)] [@media(hover:hover)]:hidden"
		style:left="{DOT_LEFT}px"
		style:top="{DOT_TOP}px"
		style:width="{DOT}px"
		style:height="{DOT}px"
	></span>
	<span
		class={cn(
			'text-site-body transition-colors duration-80',
			// Touch never hovers, so its titles stay at full strength.
			active ? 'text-foreground' : 'text-muted-foreground [@media(hover:none)]:text-foreground',
		)}
		style:font-variation-settings={fontWeights.semibold}
	>
		{title}
	</span>
	<p
		class={cn(
			'mt-0.5 text-site-body leading-4.5 transition-colors duration-80',
			active ? 'text-muted-foreground' : 'text-muted-foreground',
		)}
	>
		{@render children()}
	</p>
</li>
