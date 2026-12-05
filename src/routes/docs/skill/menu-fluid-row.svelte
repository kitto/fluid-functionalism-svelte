<!-- Ported from mickadesign/fluid-functionalism app/docs/skill/menu-example.tsx @ 033f95e7 (FluidRow, Count) -->
<script lang="ts">
	// Svelte: AnimatePresence is `{#if}` with an outro that undraws the path, as MenuItem does.
	import { animate } from 'motion';
	import { fontWeights } from '#lib/font-weight.js';
	import { motion } from '#lib/motion/index.js';
	import { useRegisterFluidHoverItem } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { rowBase } from './menu.js';

	let {
		index,
		registerItem,
		selected,
		onSelect,
		label,
		count,
	}: {
		index: number;
		registerItem: (index: number, element: HTMLElement | null) => void;
		selected: boolean;
		onSelect: (i: number) => void;
		label: string;
		count: number;
	} = $props();

	let ref = $state<HTMLButtonElement | null>(null);
	useRegisterFluidHoverItem(
		() => registerItem,
		() => index,
		() => ref,
	);

	// The check's exit: the path erases on 0.04s while the svg stays.
	function undraw(node: Element) {
		const path = node.querySelector('path');
		if (path) animate(path, { pathLength: 0 }, { duration: 0.04, ease: 'easeIn' });
		return { duration: 40 };
	}
</script>

<button bind:this={ref} type="button" onclick={() => onSelect(index)} class={rowBase}>
	<!-- Ghost span: the invisible semibold copy holds the width, so the
	     count never moves when the label gets heavier. -->
	<span class="inline-grid">
		<span
			class="col-start-1 row-start-1 transition-[color,font-variation-settings] duration-80"
			style:font-variation-settings={selected ? fontWeights.semibold : fontWeights.normal}
		>
			{label}
		</span>
		<span
			aria-hidden="true"
			class="invisible col-start-1 row-start-1"
			style:font-variation-settings={fontWeights.semibold}
		>
			{label}
		</span>
	</span>
	<span class="text-site-caption tabular-nums text-muted-foreground">{count}</span>
	<!-- Motion check, as in MenuItem: the path draws in on 0.08s and erases
	     on 0.04s inside a fixed slot, so the row never changes width. -->
	<span class="ml-auto flex size-4 shrink-0 items-center justify-center">
		{#if selected}
			<svg
				width={16}
				height={16}
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width={2}
				stroke-linecap="round"
				stroke-linejoin="round"
				class="text-foreground"
				out:undraw
			>
				<path
					d="M4 12L9 17L20 6"
					{@attach motion(() => ({
						initial: { pathLength: 0 },
						animate: { pathLength: 1, transition: { duration: 0.08, ease: 'easeOut' } },
					}))}
				/>
			</svg>
		{/if}
	</span>
</button>
