<!-- Ported from mickadesign/fluid-functionalism lib/docs/icons/sections.tsx @ d26eb157 (CornersTile) -->
<script lang="ts" module>
	import { shapeMap, type ShapeVariant } from '#lib/shape-context/index.js';

	// ── The same icon in all three corner styles ─────────────────

	const CORNER_STYLES: { style: ShapeVariant; label: string }[] = [
		{ style: 'sharp', label: 'Sharp' },
		{ style: 'rounded', label: 'Rounded' },
		{ style: 'pill', label: 'Pill' },
	];
	/** A column's own corner radius: like its icon, its grid, hover and
	 *  selection surfaces keep their style's corners whatever the page's Radius. */
	const cornerOf = (style: ShapeVariant) => shapeMap[style].containerRadius;
	// Icons with corners worth comparing, from the section's own vector icons.
	const CORNER_EXAMPLES = ['folder', 'calendar', 'image', 'credit-card'];
</script>

<script lang="ts">
	/** Film scene 5 as a tile: one icon three times on its keyline grid, in
	 *  Sharp, Rounded and Pill, moving through a few examples. Each column
	 *  sets its own corner style, so the page's setting doesn't apply here. */
	import { motion, presence } from '#lib/motion/index.js';
	import { spring } from '#lib/springs.js';
	import { ShapeProvider, useShapeContext } from '#lib/shape-context/index.js';
	import { useFluidHover } from '#lib/hooks/use-fluid-hover.svelte.js';
	import KeylineGrid from './keyline-grid.svelte';
	import SwapIcon from './swap-icon.svelte';
	import { GUIDE_RADIUS, HOVER_TRANSITION, useAllIcons, useTileRadius } from './sections.svelte.js';

	const icons = useAllIcons();
	const radius = useTileRadius();
	const shapeCtx = useShapeContext();
	const tabs: (HTMLButtonElement | null)[] = [];
	let list = $state<HTMLDivElement | null>(null);
	// Fluid hover: one highlight glides from style to style under the pointer.
	const hover = useFluidHover(
		() => list,
		() => ({ axis: 'x' }),
	);
	const hovered = $derived(hover.activeIndex);
	const selectedIndex = $derived(CORNER_STYLES.findIndex((c) => c.style === shapeCtx.shape));
	const selectedRect = $derived(hover.itemRects[selectedIndex]);
	const hoverRect = $derived(
		hovered !== null && hovered !== selectedIndex ? hover.itemRects[hovered] : null,
	);
	const hoverRadius = $derived(hovered !== null ? cornerOf(CORNER_STYLES[hovered].style) : 0);
	let i = $state(0);
	$effect(() => {
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const id = setInterval(() => (i = (i + 1) % CORNER_EXAMPLES.length), 2400);
		return () => clearInterval(id);
	});
	const slot = $derived(CORNER_EXAMPLES[i]);
	// Tabs: ← → (and Home, End) move the selection and its focus, so one Tab
	// stop sets the Radius.
	const onKeyDown = (e: KeyboardEvent, at: number) => {
		const last = CORNER_STYLES.length - 1;
		const to =
			e.key === 'ArrowRight'
				? at === last
					? 0
					: at + 1
				: e.key === 'ArrowLeft'
					? at === 0
						? last
						: at - 1
					: e.key === 'Home'
						? 0
						: e.key === 'End'
							? last
							: null;
		if (to === null) return;
		e.preventDefault();
		shapeCtx.setShape(CORNER_STYLES[to].style);
		tabs[to]?.focus();
	};
	const register = (at: number) => (el: HTMLButtonElement) => {
		tabs[at] = el;
		hover.registerItem(at, el);
		return () => {
			if (tabs[at] === el) tabs[at] = null;
			hover.registerItem(at, null, el);
		};
	};
</script>

<div
	style:border-radius={radius.tile}
	class="@container relative overflow-hidden bg-[#141414] p-4 md:col-span-2 @2xl:p-6"
>
	<!-- The three styles are the site's Radius: picking one sets it for the
	     whole page, and the page's Radius shows here as the selection. -->
	<!-- Svelte: upstream's tablist takes no tab stop of its own; its selected tab is the one. -->
	<!-- svelte-ignore a11y_interactive_supports_focus -->
	<div
		bind:this={list}
		role="tablist"
		aria-label="Radius"
		class="relative grid grid-cols-3 gap-2 @2xl:gap-4"
		onmousemove={hover.handlers.onmousemove}
		onmouseenter={hover.handlers.onmouseenter}
		onmouseleave={hover.handlers.onmouseleave}
	>
		<!-- The selected style's surface, gliding to the next one. -->
		{#if selectedRect}
			<span
				aria-hidden="true"
				class="pointer-events-none absolute bg-white/[0.08]"
				{@attach motion(() => ({
					initial: false,
					animate: {
						left: selectedRect.left,
						top: selectedRect.top,
						width: selectedRect.width,
						height: selectedRect.height,
						borderRadius: cornerOf(shapeCtx.shape),
					},
					transition: spring.moderate,
				}))}
			></span>
		{/if}
		{#if hoverRect}
			<span
				aria-hidden="true"
				class="pointer-events-none absolute bg-white/[0.04]"
				{@attach motion(() => ({
					initial: { ...hoverRect, borderRadius: hoverRadius, opacity: 0 },
					animate: { ...hoverRect, borderRadius: hoverRadius, opacity: 1 },
					transition: HOVER_TRANSITION,
				}))}
				out:presence={{ exit: { opacity: 0, transition: spring.fast.exit } }}
			></span>
		{/if}
		{#each CORNER_STYLES as { style, label }, at (style)}
			{@const selected = shapeCtx.shape === style}
			<!-- On a wide tile the drawing sits in the middle of its tab: as
			     much room above it as the label takes below (gap, line, padding). -->
			<button
				{@attach register(at)}
				type="button"
				role="tab"
				aria-selected={selected}
				tabindex={selected ? 0 : -1}
				onclick={() => shapeCtx.setShape(style)}
				onkeydown={(e) => onKeyDown(e, at)}
				class="relative flex cursor-pointer flex-col items-center gap-4 pb-4 outline-none @2xl:pt-[50px] focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]"
				style:border-radius="{cornerOf(style)}px"
			>
				<span class="relative aspect-square w-full max-w-[240px]">
					<KeylineGrid
						guide={GUIDE_RADIUS[style]}
						frame={cornerOf(style)}
						class="absolute inset-0 size-full"
					/>
					<ShapeProvider defaultShape={style}>
						<!-- InputCopy's icon swap, the old icon out before the new one
						     in, on the moderate spring. At this size the scale stays
						     slight and a blur carries the change. The columns go left
						     to right, 20ms apart: the delay is on the exit alone,
						     since each enter already waits for its own exit. -->
						<SwapIcon
							current={slot}
							class="absolute inset-0"
							style="color: #fff"
							transition={spring.moderate}
							exitTransition={{ ...spring.moderate, delay: at * 0.02 }}
						>
							{#snippet children(shown)}
								{@const Icon = icons[shown]}
								{#if Icon}<Icon size={240} strokeWidth={1.5} class="size-full" />{/if}
							{/snippet}
						</SwapIcon>
					</ShapeProvider>
				</span>
				<span
					class="relative font-mono text-[12px] transition-colors duration-80"
					style:color={selected ? '#fff' : 'rgb(255 255 255 / 0.6)'}
				>
					{label}
				</span>
			</button>
		{/each}
	</div>
</div>
