<!-- Ported from mickadesign/fluid-functionalism registry/default/color-picker.tsx @ 033f95e7 (SwatchStrip) -->
<script lang="ts">
	import { cn } from '#lib/utils.js';
	import { useShape } from '#lib/shape-context/index.js';
	import { useFluidHover } from '#lib/hooks/use-fluid-hover.svelte.js';
	import { Tooltip, TooltipGroup } from '#lib/components/ui/tooltip/index.js';
	import { FluidHoverHighlight } from '#lib/components/ui/fluid-hover-highlight/index.js';
	import SwatchCell from './swatch-cell.svelte';
	import {
		parseColor,
		resolveCssColor,
		rgbToHexStr,
		useIsClient,
		type ColorSwatchItem,
	} from './color-picker.svelte.js';

	let {
		swatches,
		current,
		onPick,
	}: {
		swatches: ColorSwatchItem[];
		current: string;
		onPick: (color: string) => void;
	} = $props();

	const shape = useShape();
	const items = $derived(
		swatches.map((sw) => (typeof sw === 'string' ? { color: sw, label: undefined } : sw)),
	);

	// Selection compares normalized lowercase hex (alpha included), so "#FFF",
	// "#ffffff" and "rgb(255, 255, 255)" all mark the same swatch.
	const normalizedCurrent = $derived.by(() => {
		const p = parseColor(current);
		return p ? rgbToHexStr(p.r, p.g, p.b, p.a).toLowerCase() : '';
	});

	// Named CSS colors ("red", "tomato") need the browser to normalize before
	// the selected-state comparison can match. Resolved on the client only, so
	// SSR (and the hydrating render) never touch the DOM.
	const isClient = useIsClient();
	const resolvedSwatches = $derived.by(() => {
		const resolved: Record<string, string> = {};
		if (!isClient()) return resolved;
		for (const { color } of items) {
			if (!parseColor(color)) {
				const p = resolveCssColor(color);
				if (p) resolved[color] = rgbToHexStr(p.r, p.g, p.b, p.a).toLowerCase();
			}
		}
		return resolved;
	});

	// One fluid hover across the grid: the background follows the pointer
	// from swatch to swatch, row and column alike, and goes out over the
	// unfilled end of the last row.
	let containerRef = $state<HTMLDivElement | null>(null);
	const hover = useFluidHover(
		() => containerRef,
		() => ({ axis: 'xy' }),
	);

	// Each swatch's normalized color, and so the selected one's index. Until a
	// named swatch is resolved, its raw name never equals a hex, so it renders
	// unselected while hydrating.
	const normalized = $derived(
		items.map(({ color }) => {
			const parsed = parseColor(color);
			return parsed
				? rgbToHexStr(parsed.r, parsed.g, parsed.b, parsed.a).toLowerCase()
				: (resolvedSwatches[color] ?? color.toLowerCase());
		}),
	);
	const selectedIndex = $derived(normalized.indexOf(normalizedCurrent));
	// Hovering the selected swatch: its band answers the press itself, so the
	// fill under it stays at rest.
	const litSelected = $derived(hover.activeIndex !== null && hover.activeIndex === selectedIndex);

	// Held from the press until the button comes up anywhere, as the Calendar
	// does: the fill steps to the pressed token and shrinks 1px a side.
	let pressed = $state(false);
	$effect(() => {
		if (!pressed) return;
		const release = () => (pressed = false);
		window.addEventListener('mouseup', release);
		return () => window.removeEventListener('mouseup', release);
	});
</script>

<!-- -m-1: the cells' 4px of room sits outside the strip's edges, so the
     swatches line up with the fields above. One TooltipGroup: once a name
     shows, one bubble glides from swatch to swatch with the next name
     instead of closing and reopening (and, a group, it's never hoverable,
     so crossing a name never holds off the swatches in its path). -->
<TooltipGroup delayDuration={300}>
	<div
		bind:this={containerRef}
		class="relative -m-1 flex flex-wrap"
		{...hover.handlers}
		onmousedown={(e) => {
			if (e.button === 0) pressed = true;
		}}
		onmouseup={() => (pressed = false)}
	>
		<!-- The hover fill, pressed like a ghost Button (the Calendar's day
		     recipe): a surface 3px in with a same-color 1px spread at rest,
		     so its edge sits 2px in, where the selected band's does; the
		     spread collapses on press, shrinking it 1px a side as it steps
		     to the active token. -->
		<!-- The band's radius 2px in, less the 1px spread. -->
		<FluidHoverHighlight
			{hover}
			class={cn(
				'bg-transparent before:pointer-events-none before:absolute before:inset-[3px] before:bg-[var(--swatch-press)] before:transition-[box-shadow,background-color] before:[transition-duration:180ms,80ms] before:[transition-timing-function:cubic-bezier(0.23,1,0.32,1),ease]',
				shape.container,
				{
					pill: 'before:rounded-full',
					rounded: 'before:rounded-[9px]',
					sharp: 'before:rounded-none',
				}[shape.variant],
				pressed && !litSelected
					? '[--swatch-press:var(--active)] before:shadow-[0_0_0_0px_var(--swatch-press)] before:[transition-duration:80ms,80ms]'
					: '[--swatch-press:var(--hover)] before:shadow-[0_0_0_1px_var(--swatch-press)]',
			)}
		/>
		<!-- Index in the key: the same color may appear twice in a list. -->
		{#each items as { color, label }, i (`${color}-${i}`)}
			{#if label}
				<!-- sideOffset 2: the name sits just past the cell, 6px off the
				     swatch. -->
				<Tooltip content={label} sideOffset={2}>
					{#snippet children(props)}
						<SwatchCell
							{...props}
							{color}
							{label}
							index={i}
							selected={i === selectedIndex}
							lit={hover.activeIndex === i}
							{pressed}
							registerItem={hover.registerItem}
							{onPick}
						/>
					{/snippet}
				</Tooltip>
			{:else}
				<SwatchCell
					{color}
					{label}
					index={i}
					selected={i === selectedIndex}
					lit={hover.activeIndex === i}
					{pressed}
					registerItem={hover.registerItem}
					{onPick}
				/>
			{/if}
		{/each}
	</div>
</TooltipGroup>
